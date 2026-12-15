namespace Nexus.Domain.Entities;

/// <summary>Read-only mapping of the partitioned columnstore table. Only aggregates are queried.</summary>
public class UsageRecord
{
    public long UsageId { get; set; }
    public int SubscriptionId { get; set; }
    public DateTime UsageDate { get; set; }
    public byte UsageType { get; set; }
    public decimal Quantity { get; set; }
}

public class Invoice
{
    public int InvoiceId { get; set; }
    public string InvoiceNo { get; set; } = "";
    public int SubscriptionId { get; set; }
    public int CustomerId { get; set; }
    public DateTime PeriodStart { get; set; }
    public DateTime PeriodEnd { get; set; }
    public DateTime IssueDate { get; set; }
    public DateTime DueDate { get; set; }
    public decimal Subtotal { get; set; }
    public decimal VatAmount { get; set; }
    public decimal Total { get; set; }
    public decimal PaidAmount { get; set; }
    public string Status { get; set; } = "Issued";
    public DateTime? PaidAt { get; set; }

    public Subscription? Subscription { get; set; }
    public Customer? Customer { get; set; }
    public List<InvoiceLine> Lines { get; set; } = new();
}

public class InvoiceLine
{
    public long LineId { get; set; }
    public int InvoiceId { get; set; }
    public string LineType { get; set; } = "";
    public string Description { get; set; } = "";
    public decimal Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal Amount { get; set; }
}

public class Payment
{
    public long PaymentId { get; set; }
    public int CustomerId { get; set; }
    public int? SubscriptionId { get; set; }
    public int? InvoiceId { get; set; }
    public string PaymentType { get; set; } = "";
    public string Method { get; set; } = "";
    public decimal Amount { get; set; }
    public DateTime PaidAt { get; set; }
}

public class BillingRun
{
    public int RunId { get; set; }
    public DateTime PeriodStart { get; set; }
    public DateTime StartedAt { get; set; }
    public DateTime? FinishedAt { get; set; }
    public int InvoicesCreated { get; set; }
    public decimal TotalAmount { get; set; }
    public string RunBy { get; set; } = "";
}
