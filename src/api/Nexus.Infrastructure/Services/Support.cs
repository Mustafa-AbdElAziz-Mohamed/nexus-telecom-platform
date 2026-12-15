using System.Data;
using System.Data.Common;
using Microsoft.EntityFrameworkCore;
using Nexus.Application;
using Nexus.Application.Abstractions;
using Nexus.Application.Contracts;
using Nexus.Domain.Entities;
using Nexus.Domain.Logic;
using Nexus.Infrastructure.Persistence;

namespace Nexus.Infrastructure.Services;

internal static class Support
{
    public static readonly string[] PaymentMethods = { "Card", "Fawry", "Wallet", "Cash", "Bank" };

    public static void Audit(this NexusDbContext db, ICurrentUser user, string action, string entity, string? entityId, string? details)
    {
        if (details is { Length: > 500 }) details = details[..500];
        db.AuditLogs.Add(new AuditLog
        {
            UserEmail = user.Email,
            Action = action,
            Entity = entity,
            EntityId = entityId,
            Details = details,
            CreatedAt = DateTime.UtcNow
        });
    }

    public static string NewCode(string prefix, int length = 10)
        => prefix + Guid.NewGuid().ToString("N")[..length].ToUpperInvariant();

    public static InvoiceListItem ToListItem(Invoice i, string customerName, DateTime today) => new(
        i.InvoiceId, i.InvoiceNo, i.CustomerId, customerName, i.SubscriptionId,
        i.PeriodStart, i.IssueDate, i.DueDate, i.Total, i.PaidAmount,
        InvoiceRules.EffectiveStatus(i.Status, i.DueDate, today));

    public static SubscriptionDto ToDto(Subscription s, Plan p) => new(
        s.SubscriptionId, s.ServiceNumber, s.ServiceType, s.Status, s.ActivatedAt, s.TerminatedAt,
        p.PlanId, p.Code, p.NameEn, p.NameAr, p.PaymentType, p.MonthlyFee, s.WalletBalance);

    public static PlanDto ToDto(Plan p) => new(
        p.PlanId, p.Code, p.NameEn, p.NameAr, p.ServiceType, p.PaymentType, p.MonthlyFee, p.QuotaMb,
        p.IncludedMinutes, p.OverageRatePerMb, p.OverageRatePerMinute, p.SpeedMbps, p.IsActive);

    public static RatePlan ToRatePlan(Plan p)
        => new(p.PaymentType, p.MonthlyFee, p.QuotaMb, p.IncludedMinutes, p.OverageRatePerMb, p.OverageRatePerMinute);

    public static DbCommand CreateCommand(this NexusDbContext db, string sql, CommandType type = CommandType.Text)
    {
        var cmd = db.Database.GetDbConnection().CreateCommand();
        cmd.CommandText = sql;
        cmd.CommandType = type;
        cmd.CommandTimeout = 600;
        return cmd;
    }

    public static void AddParameter(this DbCommand cmd, string name, DbType type, object? value)
    {
        var p = cmd.CreateParameter();
        p.ParameterName = name;
        p.DbType = type;
        p.Value = value ?? DBNull.Value;
        cmd.Parameters.Add(p);
    }

    public static async Task EnsureOpenAsync(this NexusDbContext db, CancellationToken ct)
    {
        var conn = db.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
    }
}
