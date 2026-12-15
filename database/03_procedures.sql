/*
  03_procedures.sql
  Set-based billing and revenue-assurance logic.
    billing.usp_RunBillingCycle          rates one month of usage and issues postpaid invoices
    billing.fn_RevenueAssuranceFindings  finds revenue leakage for a billing period
  The rating rules here are mirrored by Nexus.Domain.Billing.RatingEngine (unit tested in C#).
*/
SET NOCOUNT ON;
GO

CREATE OR ALTER PROCEDURE billing.usp_RunBillingCycle
    @PeriodStart DATE,
    @RunBy       NVARCHAR(100) = N'system'
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF DAY(@PeriodStart) <> 1
        THROW 50001, 'PeriodStart must be the first day of a month.', 1;

    DECLARE @NextPeriod DATE = DATEADD(MONTH, 1, @PeriodStart);
    DECLARE @PeriodEnd  DATE = DATEADD(DAY, -1, @NextPeriod);

    IF @NextPeriod > CAST(SYSUTCDATETIME() AS DATE)
        THROW 50002, 'The billing period is not closed yet.', 1;

    DECLARE @RunId INT;
    DECLARE @Created INT = 0;
    DECLARE @Total DECIMAL(16, 2) = 0;
    DECLARE @VatRate DECIMAL(5, 4) = 0.14;

    BEGIN TRANSACTION;

    INSERT INTO billing.BillingRuns (PeriodStart, StartedAt, RunBy)
    VALUES (@PeriodStart, SYSUTCDATETIME(), @RunBy);
    SET @RunId = SCOPE_IDENTITY();

    CREATE TABLE #Calc
    (
        SubscriptionId INT            NOT NULL PRIMARY KEY,
        CustomerId     INT            NOT NULL,
        MonthlyFee     DECIMAL(12, 2) NOT NULL,
        RateMb         DECIMAL(12, 6) NOT NULL,
        RateMin        DECIMAL(12, 4) NOT NULL,
        DataMb         DECIMAL(18, 3) NOT NULL,
        VoiceMin       DECIMAL(18, 3) NOT NULL,
        DataOverMb     DECIMAL(18, 3) NOT NULL,
        VoiceOverMin   DECIMAL(18, 3) NOT NULL,
        DataAmt        DECIMAL(12, 2) NOT NULL DEFAULT 0,
        VoiceAmt       DECIMAL(12, 2) NOT NULL DEFAULT 0,
        Subtotal       DECIMAL(12, 2) NOT NULL DEFAULT 0,
        Vat            DECIMAL(12, 2) NOT NULL DEFAULT 0,
        Total          DECIMAL(12, 2) NOT NULL DEFAULT 0
    );

    ;WITH u AS
    (
        SELECT SubscriptionId,
               SUM(CASE WHEN UsageType = 1 THEN Quantity ELSE 0 END) AS DataMb,
               SUM(CASE WHEN UsageType = 2 THEN Quantity ELSE 0 END) AS VoiceMin
        FROM billing.UsageRecords
        WHERE UsageDate >= @PeriodStart AND UsageDate < @NextPeriod
        GROUP BY SubscriptionId
    )
    INSERT INTO #Calc (SubscriptionId, CustomerId, MonthlyFee, RateMb, RateMin, DataMb, VoiceMin, DataOverMb, VoiceOverMin)
    SELECT s.SubscriptionId,
           s.CustomerId,
           p.MonthlyFee,
           p.OverageRatePerMb,
           p.OverageRatePerMinute,
           ISNULL(u.DataMb, 0),
           ISNULL(u.VoiceMin, 0),
           CASE WHEN ISNULL(u.DataMb, 0) > p.QuotaMb THEN ISNULL(u.DataMb, 0) - p.QuotaMb ELSE 0 END,
           CASE WHEN ISNULL(u.VoiceMin, 0) > p.IncludedMinutes THEN ISNULL(u.VoiceMin, 0) - p.IncludedMinutes ELSE 0 END
    FROM crm.Subscriptions s
    JOIN crm.Plans p ON p.PlanId = s.PlanId
    LEFT JOIN u ON u.SubscriptionId = s.SubscriptionId
    WHERE p.PaymentType = 'Postpaid'
      AND s.ActivatedAt < @NextPeriod
      AND (s.TerminatedAt IS NULL OR s.TerminatedAt >= @PeriodStart)
      AND NOT EXISTS (SELECT 1 FROM billing.Invoices i
                      WHERE i.SubscriptionId = s.SubscriptionId AND i.PeriodStart = @PeriodStart);

    UPDATE #Calc
    SET DataAmt  = ROUND(DataOverMb * RateMb, 2),
        VoiceAmt = ROUND(VoiceOverMin * RateMin, 2);

    UPDATE #Calc
    SET Subtotal = MonthlyFee + DataAmt + VoiceAmt;

    UPDATE #Calc
    SET Vat = ROUND(Subtotal * @VatRate, 2);

    UPDATE #Calc
    SET Total = Subtotal + Vat;

    INSERT INTO billing.Invoices (InvoiceNo, SubscriptionId, CustomerId, PeriodStart, PeriodEnd, IssueDate, DueDate, Subtotal, VatAmount, Total)
    SELECT 'INV-' + CONVERT(CHAR(6), @PeriodStart, 112) + '-' + RIGHT('00000000' + CAST(c.SubscriptionId AS VARCHAR(10)), 8),
           c.SubscriptionId, c.CustomerId, @PeriodStart, @PeriodEnd, @NextPeriod, DATEADD(DAY, 15, @NextPeriod),
           c.Subtotal, c.Vat, c.Total
    FROM #Calc c;

    SET @Created = @@ROWCOUNT;

    INSERT INTO billing.InvoiceLines (InvoiceId, LineType, Description, Quantity, UnitPrice, Amount)
    SELECT i.InvoiceId, 'MonthlyFee', N'Monthly plan fee', 1, c.MonthlyFee, c.MonthlyFee
    FROM #Calc c
    JOIN billing.Invoices i ON i.SubscriptionId = c.SubscriptionId AND i.PeriodStart = @PeriodStart;

    INSERT INTO billing.InvoiceLines (InvoiceId, LineType, Description, Quantity, UnitPrice, Amount)
    SELECT i.InvoiceId, 'DataOverage', N'Data usage above the plan quota (MB)', c.DataOverMb, c.RateMb, c.DataAmt
    FROM #Calc c
    JOIN billing.Invoices i ON i.SubscriptionId = c.SubscriptionId AND i.PeriodStart = @PeriodStart
    WHERE c.DataAmt > 0;

    INSERT INTO billing.InvoiceLines (InvoiceId, LineType, Description, Quantity, UnitPrice, Amount)
    SELECT i.InvoiceId, 'VoiceOverage', N'Voice minutes above the plan allowance', c.VoiceOverMin, c.RateMin, c.VoiceAmt
    FROM #Calc c
    JOIN billing.Invoices i ON i.SubscriptionId = c.SubscriptionId AND i.PeriodStart = @PeriodStart
    WHERE c.VoiceAmt > 0;

    SELECT @Total = ISNULL(SUM(Total), 0) FROM #Calc;

    UPDATE billing.BillingRuns
    SET FinishedAt = SYSUTCDATETIME(), InvoicesCreated = @Created, TotalAmount = @Total
    WHERE RunId = @RunId;

    COMMIT TRANSACTION;

    DROP TABLE #Calc;

    SELECT @RunId AS RunId, @Created AS InvoicesCreated, @Total AS TotalAmount;
END
GO

/*
  Revenue assurance: three leakage checks for one billing period.
    UnderBilled           invoice overage is lower than what the usage records justify
    UnbilledSubscription  eligible postpaid subscription without an invoice
    UsageAfterTermination usage recorded after the subscription was terminated
*/
CREATE OR ALTER FUNCTION billing.fn_RevenueAssuranceFindings (@PeriodStart DATE)
RETURNS TABLE
AS
RETURN
    WITH u AS
    (
        SELECT SubscriptionId,
               SUM(CASE WHEN UsageType = 1 THEN Quantity ELSE 0 END) AS DataMb,
               SUM(CASE WHEN UsageType = 2 THEN Quantity ELSE 0 END) AS VoiceMin
        FROM billing.UsageRecords
        WHERE UsageDate >= @PeriodStart AND UsageDate < DATEADD(MONTH, 1, @PeriodStart)
        GROUP BY SubscriptionId
    ),
    billed AS
    (
        SELECT il.InvoiceId,
               SUM(CASE WHEN il.LineType IN ('DataOverage', 'VoiceOverage') THEN il.Amount ELSE 0 END) AS Overage
        FROM billing.InvoiceLines il
        JOIN billing.Invoices i ON i.InvoiceId = il.InvoiceId
        WHERE i.PeriodStart = @PeriodStart
        GROUP BY il.InvoiceId
    ),
    underbilled AS
    (
        SELECT i.InvoiceId, i.SubscriptionId, i.CustomerId,
               ROUND(CASE WHEN u.DataMb > p.QuotaMb THEN (u.DataMb - p.QuotaMb) * p.OverageRatePerMb ELSE 0 END, 2)
             + ROUND(CASE WHEN u.VoiceMin > p.IncludedMinutes THEN (u.VoiceMin - p.IncludedMinutes) * p.OverageRatePerMinute ELSE 0 END, 2) AS Expected,
               ISNULL(b.Overage, 0) AS Billed
        FROM billing.Invoices i
        JOIN crm.Subscriptions s ON s.SubscriptionId = i.SubscriptionId
        JOIN crm.Plans p ON p.PlanId = s.PlanId
        JOIN u ON u.SubscriptionId = i.SubscriptionId
        LEFT JOIN billed b ON b.InvoiceId = i.InvoiceId
        WHERE i.PeriodStart = @PeriodStart
    )
    SELECT CAST('UnderBilled' AS VARCHAR(30)) AS FindingType,
           x.SubscriptionId, x.CustomerId, x.InvoiceId,
           CAST(x.Expected AS DECIMAL(14, 2)) AS ExpectedAmount,
           CAST(x.Billed AS DECIMAL(14, 2)) AS BilledAmount,
           CAST(x.Expected - x.Billed AS DECIMAL(14, 2)) AS Difference,
           CAST(N'Usage-based charges are missing from the invoice' AS NVARCHAR(200)) AS Detail
    FROM underbilled x
    WHERE x.Expected - x.Billed > 0.01

    UNION ALL

    SELECT 'UnbilledSubscription', s.SubscriptionId, s.CustomerId, CAST(NULL AS INT),
           CAST(p.MonthlyFee AS DECIMAL(14, 2)), CAST(0 AS DECIMAL(14, 2)), CAST(p.MonthlyFee AS DECIMAL(14, 2)),
           N'Eligible postpaid subscription has no invoice for the period'
    FROM crm.Subscriptions s
    JOIN crm.Plans p ON p.PlanId = s.PlanId
    WHERE p.PaymentType = 'Postpaid'
      AND s.ActivatedAt < DATEADD(MONTH, 1, @PeriodStart)
      AND (s.TerminatedAt IS NULL OR s.TerminatedAt >= @PeriodStart)
      AND NOT EXISTS (SELECT 1 FROM billing.Invoices i
                      WHERE i.SubscriptionId = s.SubscriptionId AND i.PeriodStart = @PeriodStart)

    UNION ALL

    SELECT 'UsageAfterTermination', s.SubscriptionId, s.CustomerId, CAST(NULL AS INT),
           CAST(ROUND(SUM(CASE WHEN ur.UsageType = 1 THEN ur.Quantity * p.OverageRatePerMb
                               ELSE ur.Quantity * p.OverageRatePerMinute END), 2) AS DECIMAL(14, 2)),
           CAST(0 AS DECIMAL(14, 2)),
           CAST(ROUND(SUM(CASE WHEN ur.UsageType = 1 THEN ur.Quantity * p.OverageRatePerMb
                               ELSE ur.Quantity * p.OverageRatePerMinute END), 2) AS DECIMAL(14, 2)),
           N'Usage was recorded after the subscription was terminated'
    FROM crm.Subscriptions s
    JOIN crm.Plans p ON p.PlanId = s.PlanId
    JOIN billing.UsageRecords ur ON ur.SubscriptionId = s.SubscriptionId
    WHERE s.Status = 'Terminated'
      AND s.TerminatedAt IS NOT NULL
      AND ur.UsageDate >= @PeriodStart AND ur.UsageDate < DATEADD(MONTH, 1, @PeriodStart)
      AND ur.UsageDate > s.TerminatedAt
    GROUP BY s.SubscriptionId, s.CustomerId;
GO
