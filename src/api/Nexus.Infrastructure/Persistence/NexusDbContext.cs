using Microsoft.EntityFrameworkCore;
using Nexus.Domain.Entities;

namespace Nexus.Infrastructure.Persistence;

/// <summary>
/// Database-first mapping. The schema is owned by the SQL scripts in /database, not by EF migrations,
/// because it relies on partitioning, columnstore indexes and stored procedures.
/// </summary>
public class NexusDbContext : DbContext
{
    public NexusDbContext(DbContextOptions<NexusDbContext> options) : base(options) { }

    public DbSet<Governorate> Governorates => Set<Governorate>();
    public DbSet<User> Users => Set<User>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Plan> Plans => Set<Plan>();
    public DbSet<Subscription> Subscriptions => Set<Subscription>();
    public DbSet<SupportTicket> SupportTickets => Set<SupportTicket>();
    public DbSet<UsageRecord> UsageRecords => Set<UsageRecord>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<InvoiceLine> InvoiceLines => Set<InvoiceLine>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<BillingRun> BillingRuns => Set<BillingRun>();
    public DbSet<Site> Sites => Set<Site>();
    public DbSet<FiberLine> FiberLines => Set<FiberLine>();
    public DbSet<FieldTeam> FieldTeams => Set<FieldTeam>();
    public DbSet<Incident> Incidents => Set<Incident>();
    public DbSet<Facility> Facilities => Set<Facility>();
    public DbSet<EnterpriseAccount> EnterpriseAccounts => Set<EnterpriseAccount>();
    public DbSet<ServiceCatalogItem> ServiceCatalog => Set<ServiceCatalogItem>();
    public DbSet<ServiceOrder> ServiceOrders => Set<ServiceOrder>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<decimal>().HavePrecision(18, 6);
    }

    protected override void OnModelCreating(ModelBuilder m)
    {
        // core
        m.Entity<Governorate>(e =>
        {
            e.ToTable("Governorates", "core");
            e.HasKey(x => x.GovernorateId);
            e.Property(x => x.GovernorateId).ValueGeneratedNever();
        });
        m.Entity<User>(e =>
        {
            e.ToTable("Users", "core");
            e.HasKey(x => x.UserId);
        });
        m.Entity<AuditLog>(e =>
        {
            e.ToTable("AuditLog", "core");
            e.HasKey(x => x.AuditId);
        });

        // crm
        m.Entity<Customer>(e =>
        {
            e.ToTable("Customers", "crm");
            e.HasKey(x => x.CustomerId);
            e.HasOne(x => x.Governorate).WithMany().HasForeignKey(x => x.GovernorateId);
            e.HasMany(x => x.Subscriptions).WithOne(x => x.Customer).HasForeignKey(x => x.CustomerId);
        });
        m.Entity<Plan>(e =>
        {
            e.ToTable("Plans", "crm");
            e.HasKey(x => x.PlanId);
        });
        m.Entity<Subscription>(e =>
        {
            e.ToTable("Subscriptions", "crm");
            e.HasKey(x => x.SubscriptionId);
            e.Property(x => x.ActivatedAt).HasColumnType("date");
            e.Property(x => x.TerminatedAt).HasColumnType("date");
            e.HasOne(x => x.Plan).WithMany().HasForeignKey(x => x.PlanId);
        });
        m.Entity<SupportTicket>(e =>
        {
            e.ToTable("SupportTickets", "crm");
            e.HasKey(x => x.TicketId);
        });

        // billing
        m.Entity<UsageRecord>(e =>
        {
            e.ToTable("UsageRecords", "billing");
            e.HasNoKey();
            e.Property(x => x.UsageDate).HasColumnType("date");
        });
        m.Entity<Invoice>(e =>
        {
            e.ToTable("Invoices", "billing");
            e.HasKey(x => x.InvoiceId);
            e.Property(x => x.PeriodStart).HasColumnType("date");
            e.Property(x => x.PeriodEnd).HasColumnType("date");
            e.Property(x => x.IssueDate).HasColumnType("date");
            e.Property(x => x.DueDate).HasColumnType("date");
            e.HasOne(x => x.Subscription).WithMany().HasForeignKey(x => x.SubscriptionId);
            e.HasOne(x => x.Customer).WithMany().HasForeignKey(x => x.CustomerId);
            e.HasMany(x => x.Lines).WithOne().HasForeignKey(x => x.InvoiceId);
        });
        m.Entity<InvoiceLine>(e =>
        {
            e.ToTable("InvoiceLines", "billing");
            e.HasKey(x => x.LineId);
        });
        m.Entity<Payment>(e =>
        {
            e.ToTable("Payments", "billing");
            e.HasKey(x => x.PaymentId);
        });
        m.Entity<BillingRun>(e =>
        {
            e.ToTable("BillingRuns", "billing");
            e.HasKey(x => x.RunId);
            e.Property(x => x.PeriodStart).HasColumnType("date");
        });

        // network
        m.Entity<Site>(e =>
        {
            e.ToTable("Sites", "network");
            e.HasKey(x => x.SiteId);
            e.HasOne(x => x.Governorate).WithMany().HasForeignKey(x => x.GovernorateId);
        });
        m.Entity<FiberLine>(e =>
        {
            e.ToTable("FiberLines", "network");
            e.HasKey(x => x.FiberLineId);
        });
        m.Entity<FieldTeam>(e =>
        {
            e.ToTable("FieldTeams", "network");
            e.HasKey(x => x.TeamId);
        });
        m.Entity<Incident>(e =>
        {
            e.ToTable("Incidents", "network");
            e.HasKey(x => x.IncidentId);
            e.HasOne(x => x.Site).WithMany().HasForeignKey(x => x.SiteId);
            e.HasOne(x => x.AssignedTeam).WithMany().HasForeignKey(x => x.AssignedTeamId);
        });

        // enterprise
        m.Entity<Facility>(e =>
        {
            e.ToTable("Facilities", "enterprise");
            e.HasKey(x => x.FacilityId);
        });
        m.Entity<EnterpriseAccount>(e =>
        {
            e.ToTable("EnterpriseAccounts", "enterprise");
            e.HasKey(x => x.AccountId);
            e.Property(x => x.ContractStart).HasColumnType("date");
            e.Property(x => x.ContractEnd).HasColumnType("date");
        });
        m.Entity<ServiceCatalogItem>(e =>
        {
            e.ToTable("ServiceCatalog", "enterprise");
            e.HasKey(x => x.ServiceId);
        });
        m.Entity<ServiceOrder>(e =>
        {
            e.ToTable("ServiceOrders", "enterprise");
            e.HasKey(x => x.OrderId);
            e.HasOne(x => x.Account).WithMany().HasForeignKey(x => x.AccountId);
            e.HasOne(x => x.Service).WithMany().HasForeignKey(x => x.ServiceId);
            e.HasOne(x => x.Facility).WithMany().HasForeignKey(x => x.FacilityId);
        });
    }
}
