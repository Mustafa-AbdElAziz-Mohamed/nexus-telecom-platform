using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Data.SqlClient;

namespace Nexus.Api.Hosting;

/// <summary>
/// On start-up: waits for SQL Server, creates the database, applies the SQL scripts from /database
/// and, on an empty database, generates the demo data. Every script is idempotent; the bulk seed runs once.
/// Turn it off with Database:AutoInit=false if you manage the database yourself.
/// </summary>
public sealed class DatabaseBootstrapper : BackgroundService
{
    private static readonly string[] SchemaScripts = { "01_schema.sql", "02_reference_data.sql", "03_procedures.sql" };
    private static readonly Regex BatchSeparator = new(@"^\s*GO\s*$", RegexOptions.Multiline | RegexOptions.IgnoreCase | RegexOptions.Compiled);

    private readonly IConfiguration _config;
    private readonly InitializationState _state;
    private readonly ILogger<DatabaseBootstrapper> _log;

    public DatabaseBootstrapper(IConfiguration config, InitializationState state, ILogger<DatabaseBootstrapper> log)
    {
        _config = config;
        _state = state;
        _log = log;
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        if (!_config.GetValue("Database:AutoInit", true))
        {
            _state.Set("ready");
            return;
        }

        try
        {
            await Task.Yield();
            await WaitForServerAsync(ct);
            await InitializeAsync(allowReset: true, ct);
            _state.Set("ready");
            _log.LogInformation("Database is ready.");
        }
        catch (OperationCanceledException)
        {
            // application is shutting down
        }
        catch (Exception ex)
        {
            _log.LogError(ex, "Database initialization failed.");
            _state.Set("failed", ex.Message);
        }
    }

    private string DatabaseName => new SqlConnectionStringBuilder(_config.GetConnectionString("Nexus")).InitialCatalog;

    private string MasterConnectionString
    {
        get
        {
            var builder = new SqlConnectionStringBuilder(_config.GetConnectionString("Nexus")) { InitialCatalog = "master" };
            return builder.ConnectionString;
        }
    }

    private async Task WaitForServerAsync(CancellationToken ct)
    {
        _state.Set("initializing", "Waiting for SQL Server...");
        const int maxAttempts = 90;

        for (var attempt = 1; ; attempt++)
        {
            try
            {
                await using var conn = new SqlConnection(MasterConnectionString);
                await conn.OpenAsync(ct);
                return;
            }
            catch (SqlException) when (attempt < maxAttempts)
            {
                _log.LogInformation("SQL Server is not ready yet (attempt {Attempt}/{Max}).", attempt, maxAttempts);
                await Task.Delay(TimeSpan.FromSeconds(5), ct);
            }
        }
    }

    private async Task InitializeAsync(bool allowReset, CancellationToken ct)
    {
        var scripts = Path.Combine(AppContext.BaseDirectory, "database");
        var dbName = DatabaseName;

        _state.Set("initializing", "Creating the database...");
        await using (var master = new SqlConnection(MasterConnectionString))
        {
            await master.OpenAsync(ct);
            await RunScriptAsync(master, Path.Combine(scripts, "00_create_database.sql"), dbName, ct);
        }

        await using var conn = new SqlConnection(_config.GetConnectionString("Nexus"));
        await conn.OpenAsync(ct);

        foreach (var script in SchemaScripts)
        {
            _state.Set("initializing", $"Applying {script}...");
            await RunScriptAsync(conn, Path.Combine(scripts, script), dbName, ct);
        }

        var seeded = await ScalarAsync(conn, "SELECT COUNT(*) FROM core.SeedConfig WHERE [Key] = 'SeedCompleted'", ct);
        if (seeded > 0) return;

        var customers = await ScalarAsync(conn, "SELECT COUNT(*) FROM crm.Customers", ct);
        if (customers > 0)
        {
            // A previous seed run was interrupted. Start from a clean database instead of duplicating data.
            if (!allowReset || !_config.GetValue("Database:ResetPartialSeed", true))
                throw new InvalidOperationException("The demo data load was interrupted. Drop the database and start again.");

            _log.LogWarning("A previous demo-data load did not finish. Recreating the database.");
            await conn.CloseAsync();
            await DropDatabaseAsync(dbName, ct);
            await InitializeAsync(allowReset: false, ct);
            return;
        }

        await ApplySeedConfigAsync(conn, ct);

        _state.Set("seeding", "Generating demo data (millions of rows). This takes a few minutes the first time...");
        _log.LogInformation("Generating demo data...");
        await RunScriptAsync(conn, Path.Combine(scripts, "04_seed_bulk.sql"), dbName, ct);
    }

    private async Task ApplySeedConfigAsync(SqlConnection conn, CancellationToken ct)
    {
        foreach (var item in _config.GetSection("Seed").GetChildren())
        {
            if (string.IsNullOrWhiteSpace(item.Value)) continue;

            await using var cmd = new SqlCommand(
                @"IF EXISTS (SELECT 1 FROM core.SeedConfig WHERE [Key] = @k) UPDATE core.SeedConfig SET [Value] = @v WHERE [Key] = @k
                  ELSE INSERT INTO core.SeedConfig ([Key], [Value]) VALUES (@k, @v);", conn);
            cmd.Parameters.AddWithValue("@k", item.Key);
            cmd.Parameters.AddWithValue("@v", item.Value);
            await cmd.ExecuteNonQueryAsync(ct);
        }
    }

    private async Task DropDatabaseAsync(string dbName, CancellationToken ct)
    {
        await using var master = new SqlConnection(MasterConnectionString);
        await master.OpenAsync(ct);

        var safeName = dbName.Replace("]", "]]");
        await using var cmd = new SqlCommand(
            $"IF DB_ID(@name) IS NOT NULL BEGIN ALTER DATABASE [{safeName}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [{safeName}]; END", master)
        { CommandTimeout = 0 };
        cmd.Parameters.AddWithValue("@name", dbName);
        await cmd.ExecuteNonQueryAsync(ct);

        SqlConnection.ClearAllPools();
    }

    private static async Task<int> ScalarAsync(SqlConnection conn, string sql, CancellationToken ct)
    {
        await using var cmd = new SqlCommand(sql, conn);
        return Convert.ToInt32(await cmd.ExecuteScalarAsync(ct));
    }

    private async Task RunScriptAsync(SqlConnection conn, string path, string dbName, CancellationToken ct)
    {
        if (!File.Exists(path)) throw new FileNotFoundException($"SQL script not found: {path}");

        var text = (await File.ReadAllTextAsync(path, Encoding.UTF8, ct)).Replace("{{DB}}", dbName);
        var batches = BatchSeparator.Split(text).Where(b => !string.IsNullOrWhiteSpace(b));

        foreach (var batch in batches)
        {
            await using var cmd = new SqlCommand(batch, conn) { CommandTimeout = 0 };
            await cmd.ExecuteNonQueryAsync(ct);
        }

        _log.LogInformation("Applied {Script}", Path.GetFileName(path));
    }
}
