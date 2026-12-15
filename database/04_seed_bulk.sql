/*
  04_seed_bulk.sql
  Generates synthetic demo data in bulk. Everything here is random and fictional.
  Defaults: 250,000 customers, ~350,000 subscriptions, 10,000,000 usage records,
  3 billing cycles (~570,000 invoices), 150,000 support tickets, 60,000 network incidents.

  Sizes can be changed through rows in core.SeedConfig (Customers, UsageRows, Sites, FiberLines,
  Incidents, Tickets, Accounts) before this script runs. Run it once, on an empty database.
  The script uses session temp tables, so run it on a single connection.
*/
SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

/* ---------------------------------------------------------------- */
/* Name pools                                                         */
/* ---------------------------------------------------------------- */
IF OBJECT_ID('tempdb..#FirstNames') IS NOT NULL DROP TABLE #FirstNames;
IF OBJECT_ID('tempdb..#LastNames') IS NOT NULL DROP TABLE #LastNames;
CREATE TABLE #FirstNames (Id INT IDENTITY(1,1) PRIMARY KEY, Name NVARCHAR(40) NOT NULL);
CREATE TABLE #LastNames  (Id INT IDENTITY(1,1) PRIMARY KEY, Name NVARCHAR(40) NOT NULL);

INSERT INTO #FirstNames (Name) VALUES
 (N'محمد'),(N'أحمد'),(N'محمود'),(N'مصطفى'),(N'عمر'),(N'علي'),(N'حسن'),(N'إبراهيم'),(N'خالد'),(N'يوسف'),
 (N'كريم'),(N'طارق'),(N'أيمن'),(N'هاني'),(N'وائل'),(N'سامح'),(N'ياسر'),(N'عماد'),(N'سعيد'),(N'نادر'),
 (N'فاطمة'),(N'مريم'),(N'نور'),(N'سارة'),(N'منى'),(N'هبة'),(N'ريم'),(N'دينا'),(N'ياسمين'),(N'آية'),
 (N'إيمان'),(N'هدى'),(N'سلمى'),(N'رنا'),(N'نهى'),(N'عبير'),(N'أميرة'),(N'شيماء'),(N'مي'),(N'لمياء');

INSERT INTO #LastNames (Name) VALUES
 (N'عبد الله'),(N'السيد'),(N'حسين'),(N'إبراهيم'),(N'عثمان'),(N'مصطفى'),(N'فتحي'),(N'سليمان'),(N'جمال'),(N'عبد الرحمن'),
 (N'الشريف'),(N'منصور'),(N'رمضان'),(N'الدسوقي'),(N'نصر'),(N'بدوي'),(N'سالم'),(N'زكريا'),(N'عيسى'),(N'الجمل'),
 (N'شاهين'),(N'فهمي'),(N'عوض'),(N'ناصف'),(N'غانم'),(N'صبري'),(N'عامر'),(N'طه'),(N'يونس'),(N'مرسي'),
 (N'الحداد'),(N'النجار'),(N'قاسم'),(N'خليل'),(N'البنا'),(N'راضي'),(N'حجازي'),(N'عفيفي'),(N'الصاوي'),(N'كامل');
GO

/* ---------------------------------------------------------------- */
/* Customers                                                          */
/* ---------------------------------------------------------------- */
DECLARE @Customers INT = ISNULL((SELECT TRY_CAST([Value] AS INT) FROM core.SeedConfig WHERE [Key] = 'Customers'), 250000);
DECLARE @FN INT = (SELECT COUNT(*) FROM #FirstNames);
DECLARE @LN INT = (SELECT COUNT(*) FROM #LastNames);

IF OBJECT_ID('tempdb..#CR') IS NOT NULL DROP TABLE #CR;
SELECT TOP (@Customers)
       CAST(ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) AS INT) AS n,
       (CHECKSUM(NEWID()) & 2147483647) AS r1,
       (CHECKSUM(NEWID()) & 2147483647) AS r2,
       (CHECKSUM(NEWID()) & 2147483647) AS r3,
       (CHECKSUM(NEWID()) & 2147483647) AS r4,
       (CHECKSUM(NEWID()) & 2147483647) AS r5,
       (CHECKSUM(NEWID()) & 2147483647) AS r6,
       (CHECKSUM(NEWID()) & 2147483647) AS r7,
       (CHECKSUM(NEWID()) & 2147483647) AS r8
INTO #CR
FROM sys.all_objects a CROSS JOIN sys.all_objects b CROSS JOIN sys.all_objects c;

INSERT INTO crm.Customers (CustomerNo, FullName, Segment, Email, Phone, GovernorateId, Status, CreatedAt)
SELECT 'C' + RIGHT('00000000' + CAST(c.n AS VARCHAR(10)), 8),
       CASE
           WHEN c.r3 % 100 >= 97 THEN N'شركة ' + l.Name + CHOOSE(1 + c.r4 % 6, N' للاتصالات', N' للتجارة', N' للصناعات', N' للخدمات اللوجستية', N' للتقنية', N' للمقاولات')
           WHEN c.r3 % 100 >= 85 THEN N'مؤسسة ' + l.Name + CHOOSE(1 + c.r4 % 3, N' للتوريدات', N' للخدمات', N' التجارية')
           ELSE f.Name + N' ' + l.Name
       END,
       CASE WHEN c.r3 % 100 < 85 THEN 'Residential' WHEN c.r3 % 100 < 97 THEN 'SME' ELSE 'Corporate' END,
       'user' + CAST(c.n AS VARCHAR(10)) + '@example.com',
       '01' + CHOOSE(1 + c.r5 % 4, '0', '1', '2', '5') + RIGHT('00000000' + CAST(c.r6 % 100000000 AS VARCHAR(10)), 8),
       CASE WHEN c.r7 % 100 < 24 THEN 1
            WHEN c.r7 % 100 < 42 THEN 2
            WHEN c.r7 % 100 < 54 THEN 3
            ELSE 4 + (c.r8 % 24) END,
       'Active',
       DATEADD(DAY, -(c.r8 % 2500), SYSUTCDATETIME())
FROM #CR c
JOIN #FirstNames f ON f.Id = 1 + c.r1 % @FN
JOIN #LastNames  l ON l.Id = 1 + c.r2 % @LN;

DROP TABLE #CR;

-- Demo customer used by customer@nexus.demo
UPDATE crm.Customers
SET FullName = N'أحمد حسن', Segment = 'Residential', GovernorateId = 1, Email = N'ahmed.hassan@example.com'
WHERE CustomerId = 1;

UPDATE core.Users SET CustomerId = 1 WHERE Email = N'customer@nexus.demo';
GO

/* ---------------------------------------------------------------- */
/* Network: sites and fiber lines                                     */
/* ---------------------------------------------------------------- */
DECLARE @Sites INT = ISNULL((SELECT TRY_CAST([Value] AS INT) FROM core.SeedConfig WHERE [Key] = 'Sites'), 2000);

IF OBJECT_ID('tempdb..#SR') IS NOT NULL DROP TABLE #SR;
SELECT TOP (@Sites)
       CAST(ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) AS INT) AS n,
       (CHECKSUM(NEWID()) & 2147483647) AS r1,
       (CHECKSUM(NEWID()) & 2147483647) AS r2,
       (CHECKSUM(NEWID()) & 2147483647) AS r3
INTO #SR
FROM sys.all_objects a CROSS JOIN sys.all_objects b;

INSERT INTO network.Sites (Code, Name, SiteType, GovernorateId, Status)
SELECT 'ST' + RIGHT('00000' + CAST(s.n AS VARCHAR(10)), 5),
       g.NameEn + N' ' + t.SiteType + N' ' + CAST(s.n AS NVARCHAR(10)),
       t.SiteType,
       g.GovernorateId,
       CASE WHEN s.r3 % 100 < 94 THEN 'Online' WHEN s.r3 % 100 < 99 THEN 'Degraded' ELSE 'Offline' END
FROM #SR s
CROSS APPLY (SELECT CASE WHEN s.r2 % 100 < 70 THEN 'Cabinet'
                         WHEN s.r2 % 100 < 90 THEN 'Exchange'
                         WHEN s.r2 % 100 < 98 THEN 'CentralOffice'
                         ELSE 'DataCenter' END AS SiteType) t
JOIN core.Governorates g ON g.GovernorateId =
     CASE WHEN s.r1 % 100 < 22 THEN 1 WHEN s.r1 % 100 < 38 THEN 2 WHEN s.r1 % 100 < 50 THEN 3 ELSE 4 + (s.r1 % 24) END;

DROP TABLE #SR;
GO

DECLARE @Lines INT = ISNULL((SELECT TRY_CAST([Value] AS INT) FROM core.SeedConfig WHERE [Key] = 'FiberLines'), 30000);
DECLARE @SiteCnt INT = (SELECT COUNT(*) FROM network.Sites);
DECLARE @SiteMin INT = (SELECT MIN(SiteId) FROM network.Sites);

IF OBJECT_ID('tempdb..#LR') IS NOT NULL DROP TABLE #LR;
SELECT TOP (@Lines)
       CAST(ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) AS INT) AS n,
       (CHECKSUM(NEWID()) & 2147483647) AS r1,
       (CHECKSUM(NEWID()) & 2147483647) AS r2,
       (CHECKSUM(NEWID()) & 2147483647) AS r3,
       (CHECKSUM(NEWID()) & 2147483647) AS r4
INTO #LR
FROM sys.all_objects a CROSS JOIN sys.all_objects b;

INSERT INTO network.FiberLines (SiteId, Code, CapacityGbps, PortsTotal, PortsUsed, Status)
SELECT @SiteMin + (l.r1 % @SiteCnt),
       'FL' + RIGHT('000000' + CAST(l.n AS VARCHAR(10)), 6),
       CHOOSE(1 + l.r2 % 3, 10, 40, 100),
       p.PortsTotal,
       CAST(p.PortsTotal * (0.20 + (l.r3 % 780) / 1000.0) AS INT),
       CASE WHEN l.r4 % 100 < 96 THEN 'Up' WHEN l.r4 % 100 < 99 THEN 'Degraded' ELSE 'Down' END
FROM #LR l
CROSS APPLY (SELECT CHOOSE(1 + l.r2 % 3, 64, 128, 256) AS PortsTotal) p;

DROP TABLE #LR;
GO

/* ---------------------------------------------------------------- */
/* Subscriptions (one per customer + about 35% have a second one)    */
/* ---------------------------------------------------------------- */
IF OBJECT_ID('tempdb..#PlanSlots') IS NOT NULL DROP TABLE #PlanSlots;
SELECT PlanId, ServiceType,
       ROW_NUMBER() OVER (PARTITION BY ServiceType ORDER BY PlanId) - 1 AS Slot,
       COUNT(*) OVER (PARTITION BY ServiceType) AS SlotCount
INTO #PlanSlots
FROM crm.Plans
WHERE IsActive = 1;

IF OBJECT_ID('tempdb..#SubRand') IS NOT NULL DROP TABLE #SubRand;
SELECT cu.CustomerId, cu.GovernorateId, k.k AS Seq,
       (CHECKSUM(NEWID()) & 2147483647) AS r1,
       (CHECKSUM(NEWID()) & 2147483647) AS r2,
       (CHECKSUM(NEWID()) & 2147483647) AS r3,
       (CHECKSUM(NEWID()) & 2147483647) AS r4,
       (CHECKSUM(NEWID()) & 2147483647) AS r5,
       (CHECKSUM(NEWID()) & 2147483647) AS r6
INTO #SubRand
FROM crm.Customers cu
CROSS JOIN (VALUES (1), (2)) k (k)
WHERE k.k = 1 OR (cu.CustomerId % 100) < 35;

IF OBJECT_ID('tempdb..#SubRand2') IS NOT NULL DROP TABLE #SubRand2;
SELECT s.*,
       CASE WHEN s.r1 % 100 < 55 THEN 'Fiber'
            WHEN s.r1 % 100 < 80 THEN 'DSL'
            WHEN s.r1 % 100 < 90 THEN 'Voice'
            ELSE 'Mobile' END AS ServiceType
INTO #SubRand2
FROM #SubRand s;

DECLARE @LineMin INT = (SELECT MIN(FiberLineId) FROM network.FiberLines);
DECLARE @LineCnt INT = (SELECT COUNT(*) FROM network.FiberLines);
DECLARE @Today DATE = CAST(SYSUTCDATETIME() AS DATE);

INSERT INTO crm.Subscriptions (CustomerId, PlanId, ServiceNumber, ServiceType, Status, ActivatedAt, TerminatedAt, GovernorateId, FiberLineId, WalletBalance)
SELECT s.CustomerId,
       ps.PlanId,
       CASE s.ServiceType WHEN 'Fiber' THEN 'FTTH' WHEN 'DSL' THEN 'DSL' WHEN 'Voice' THEN 'LL' ELSE 'MOB' END
         + RIGHT('0000000000' + CAST(s.CustomerId AS VARCHAR(10)), 9) + CAST(s.Seq AS VARCHAR(1)),
       s.ServiceType,
       st.Status,
       DATEADD(DAY, -(40 + s.r3 % 2000), @Today),
       CASE WHEN st.Status = 'Terminated' THEN DATEADD(DAY, -(10 + s.r4 % 150), @Today) END,
       s.GovernorateId,
       CASE WHEN s.ServiceType = 'Fiber' THEN @LineMin + (s.r5 % @LineCnt) END,
       CASE WHEN p.PaymentType = 'Prepaid' THEN CAST((s.r6 % 30000) AS DECIMAL(12, 2)) / 100 ELSE 0 END
FROM #SubRand2 s
JOIN #PlanSlots ps ON ps.ServiceType = s.ServiceType AND ps.Slot = s.r2 % ps.SlotCount
JOIN crm.Plans p ON p.PlanId = ps.PlanId
CROSS APPLY (SELECT CASE WHEN s.r4 % 100 < 93 THEN 'Active' WHEN s.r4 % 100 < 97 THEN 'Suspended' ELSE 'Terminated' END AS Status) st;

DROP TABLE #SubRand;
DROP TABLE #SubRand2;
DROP TABLE #PlanSlots;

-- Demo subscription: customer 1 gets an active postpaid Fiber 200 line.
UPDATE s
SET PlanId = (SELECT PlanId FROM crm.Plans WHERE Code = 'FTTH-200'),
    ServiceType = 'Fiber', Status = 'Active', TerminatedAt = NULL,
    ActivatedAt = DATEADD(DAY, -900, @Today), WalletBalance = 0
FROM crm.Subscriptions s
WHERE s.CustomerId = 1
  AND s.SubscriptionId = (SELECT MIN(SubscriptionId) FROM crm.Subscriptions WHERE CustomerId = 1);

-- Customer status follows the status of its subscriptions.
;WITH agg AS
(
    SELECT CustomerId,
           SUM(CASE WHEN Status = 'Active' THEN 1 ELSE 0 END) AS ActiveCount,
           SUM(CASE WHEN Status = 'Suspended' THEN 1 ELSE 0 END) AS SuspendedCount
    FROM crm.Subscriptions
    GROUP BY CustomerId
)
UPDATE cu
SET Status = CASE WHEN a.ActiveCount > 0 THEN 'Active' WHEN a.SuspendedCount > 0 THEN 'Suspended' ELSE 'Closed' END
FROM crm.Customers cu
JOIN agg a ON a.CustomerId = cu.CustomerId;
GO

/* ---------------------------------------------------------------- */
/* Usage records (columnstore, loaded in 1M-row chunks)               */
/* ---------------------------------------------------------------- */
DECLARE @UsageRows BIGINT = ISNULL((SELECT TRY_CAST([Value] AS BIGINT) FROM core.SeedConfig WHERE [Key] = 'UsageRows'), 10000000);
DECLARE @Chunk INT = 1000000;
DECLARE @Done BIGINT = 0;
DECLARE @Take INT;
DECLARE @SubMin INT = (SELECT MIN(SubscriptionId) FROM crm.Subscriptions);
DECLARE @SubCnt INT = (SELECT COUNT(*) FROM crm.Subscriptions);
DECLARE @Now DATE = CAST(SYSUTCDATETIME() AS DATE);
DECLARE @WindowStart DATE = DATEFROMPARTS(YEAR(DATEADD(MONTH, -5, @Now)), MONTH(DATEADD(MONTH, -5, @Now)), 1);
DECLARE @Days INT = DATEDIFF(DAY, @WindowStart, @Now);

WHILE @Done < @UsageRows
BEGIN
    SET @Take = CASE WHEN @UsageRows - @Done > @Chunk THEN @Chunk ELSE CAST(@UsageRows - @Done AS INT) END;

    IF OBJECT_ID('tempdb..#U') IS NOT NULL DROP TABLE #U;
    SELECT TOP (@Take)
           (CHECKSUM(NEWID()) & 2147483647) AS r1,
           (CHECKSUM(NEWID()) & 2147483647) AS r2,
           (CHECKSUM(NEWID()) & 2147483647) AS r3,
           (CHECKSUM(NEWID()) & 2147483647) AS r4,
           (CHECKSUM(NEWID()) & 2147483647) AS r5
    INTO #U
    FROM sys.all_objects a CROSS JOIN sys.all_objects b CROSS JOIN sys.all_objects c;

    INSERT INTO billing.UsageRecords WITH (TABLOCK) (SubscriptionId, UsageDate, UsageType, Quantity)
    SELECT s.SubscriptionId,
           DATEADD(DAY, u.r2 % @Days, @WindowStart),
           t.UsageType,
           CASE
               WHEN t.UsageType = 2 AND s.ServiceType = 'Voice'  THEN CAST((u.r4 % 60) + 1 AS DECIMAL(18, 3))
               WHEN t.UsageType = 2                              THEN CAST((u.r4 % 25) + 1 AS DECIMAL(18, 3))
               WHEN s.ServiceType = 'Fiber'                      THEN CAST(((u.r4 % 1000) + 1) * CASE WHEN u.r5 % 100 < 8 THEN 120 ELSE 25 END AS DECIMAL(18, 3))
               WHEN s.ServiceType = 'DSL'                        THEN CAST(((u.r4 % 1000) + 1) * CASE WHEN u.r5 % 100 < 8 THEN 84 ELSE 17 END AS DECIMAL(18, 3))
               ELSE CAST(((u.r4 % 1000) + 1) * CASE WHEN u.r5 % 100 < 8 THEN 10 ELSE 2 END AS DECIMAL(18, 3))
           END
    FROM #U u
    JOIN crm.Subscriptions s ON s.SubscriptionId = @SubMin + (u.r1 % @SubCnt)
    CROSS APPLY (SELECT CASE WHEN s.ServiceType IN ('Fiber', 'DSL') THEN CAST(1 AS TINYINT)
                             WHEN s.ServiceType = 'Voice' THEN CAST(2 AS TINYINT)
                             ELSE CAST(1 + (u.r3 % 2) AS TINYINT) END AS UsageType) t;

    DROP TABLE #U;
    SET @Done += @Take;
END

-- The demo customer always has a few heavy-usage months so the portal shows an overage line.
INSERT INTO billing.UsageRecords (SubscriptionId, UsageDate, UsageType, Quantity)
SELECT s.SubscriptionId, DATEADD(DAY, d.d, m.MonthStart), 1, 60000
FROM crm.Subscriptions s
CROSS JOIN (VALUES (2), (9), (16), (23)) d (d)
CROSS JOIN (SELECT DATEADD(MONTH, -x, DATEFROMPARTS(YEAR(@Now), MONTH(@Now), 1)) AS MonthStart FROM (VALUES (1), (2), (3), (4)) v (x)) m
WHERE s.SubscriptionId = (SELECT MIN(SubscriptionId) FROM crm.Subscriptions WHERE CustomerId = 1);

-- Usage on terminated subscriptions after their termination date (a revenue-assurance finding).
INSERT INTO billing.UsageRecords (SubscriptionId, UsageDate, UsageType, Quantity)
SELECT TOP (3000) s.SubscriptionId,
       DATEADD(DAY, 1 + (CHECKSUM(NEWID()) & 2147483647) % 5, s.TerminatedAt),
       CASE WHEN s.ServiceType = 'Voice' THEN 2 ELSE 1 END,
       CASE WHEN s.ServiceType = 'Voice' THEN 20 ELSE 3000 END
FROM crm.Subscriptions s
WHERE s.Status = 'Terminated'
  AND s.TerminatedAt >= @WindowStart
  AND s.TerminatedAt <= DATEADD(DAY, -8, @Now)
ORDER BY NEWID();

ALTER INDEX CCI_UsageRecords ON billing.UsageRecords REORGANIZE WITH (COMPRESS_ALL_ROW_GROUPS = ON);
GO

/* ---------------------------------------------------------------- */
/* Three billing cycles through the real stored procedure             */
/* ---------------------------------------------------------------- */
DECLARE @Now DATE = CAST(SYSUTCDATETIME() AS DATE);
DECLARE @P1 DATE = DATEFROMPARTS(YEAR(DATEADD(MONTH, -3, @Now)), MONTH(DATEADD(MONTH, -3, @Now)), 1);
DECLARE @P2 DATE = DATEADD(MONTH, 1, @P1);
DECLARE @P3 DATE = DATEADD(MONTH, 1, @P2);
EXEC billing.usp_RunBillingCycle @P1, N'seed';
EXEC billing.usp_RunBillingCycle @P2, N'seed';
EXEC billing.usp_RunBillingCycle @P3, N'seed';
GO

/* ---------------------------------------------------------------- */
/* Revenue leakage: a small share of invoices lose their overage      */
/* line (rating failure) and some invoices were never generated.      */
/* ---------------------------------------------------------------- */
IF OBJECT_ID('tempdb..#Leak') IS NOT NULL DROP TABLE #Leak;
SELECT DISTINCT il.InvoiceId
INTO #Leak
FROM billing.InvoiceLines il
WHERE il.LineType = 'DataOverage' AND il.InvoiceId % 11 = 0
  AND NOT EXISTS (SELECT 1 FROM billing.Invoices i WHERE i.InvoiceId = il.InvoiceId AND i.CustomerId = 1);

DELETE il
FROM billing.InvoiceLines il
JOIN #Leak l ON l.InvoiceId = il.InvoiceId
WHERE il.LineType = 'DataOverage';

;WITH sums AS
(
    SELECT il.InvoiceId, SUM(il.Amount) AS Sub
    FROM billing.InvoiceLines il
    JOIN #Leak l ON l.InvoiceId = il.InvoiceId
    GROUP BY il.InvoiceId
)
UPDATE i
SET Subtotal = x.Sub,
    VatAmount = ROUND(x.Sub * 0.14, 2),
    Total = x.Sub + ROUND(x.Sub * 0.14, 2)
FROM billing.Invoices i
JOIN sums x ON x.InvoiceId = i.InvoiceId;

DROP TABLE #Leak;

-- Missed invoices in the most recent closed period.
IF OBJECT_ID('tempdb..#Missed') IS NOT NULL DROP TABLE #Missed;
SELECT i.InvoiceId
INTO #Missed
FROM billing.Invoices i
WHERE i.PeriodStart = (SELECT MAX(PeriodStart) FROM billing.Invoices)
  AND i.InvoiceId % 150 = 1
  AND i.CustomerId <> 1;

DELETE il FROM billing.InvoiceLines il JOIN #Missed m ON m.InvoiceId = il.InvoiceId;
DELETE i FROM billing.Invoices i JOIN #Missed m ON m.InvoiceId = i.InvoiceId;
DROP TABLE #Missed;
GO

/* ---------------------------------------------------------------- */
/* Payments                                                            */
/* ---------------------------------------------------------------- */
DECLARE @LatestPeriod DATE = (SELECT MAX(PeriodStart) FROM billing.Invoices);

UPDATE i
SET Status = 'Paid',
    PaidAmount = i.Total,
    PaidAt = DATEADD(HOUR, 8 + (CHECKSUM(NEWID()) & 2147483647) % 300, CAST(i.IssueDate AS DATETIME2(0)))
FROM billing.Invoices i
WHERE (CHECKSUM(NEWID()) & 2147483647) % 100 < CASE WHEN i.PeriodStart = @LatestPeriod THEN 55 ELSE 88 END
  AND i.CustomerId <> 1;

-- Demo customer: oldest invoice paid, the other two left open.
UPDATE i
SET Status = 'Paid', PaidAmount = i.Total, PaidAt = DATEADD(DAY, 3, CAST(i.IssueDate AS DATETIME2(0)))
FROM billing.Invoices i
WHERE i.CustomerId = 1 AND i.PeriodStart = (SELECT MIN(PeriodStart) FROM billing.Invoices);

UPDATE billing.Invoices SET PaidAt = SYSUTCDATETIME() WHERE PaidAt > SYSUTCDATETIME();

INSERT INTO billing.Payments (CustomerId, SubscriptionId, InvoiceId, PaymentType, Method, Amount, PaidAt)
SELECT i.CustomerId, i.SubscriptionId, i.InvoiceId, 'Invoice',
       CHOOSE(1 + r.m % 4, 'Card', 'Fawry', 'Cash', 'Bank'),
       i.PaidAmount, i.PaidAt
FROM billing.Invoices i
CROSS APPLY (
    SELECT CAST(SUBSTRING(HASHBYTES('SHA1', CONCAT('pay-method:', i.InvoiceId)), 1, 4) AS int) & 2147483647 AS m
) r
WHERE i.Status = 'Paid';

-- Prepaid wallet top-ups.
INSERT INTO billing.Payments (CustomerId, SubscriptionId, InvoiceId, PaymentType, Method, Amount, PaidAt)
SELECT s.CustomerId, s.SubscriptionId, NULL, 'TopUp',
       CHOOSE(1 + r.m % 3, 'Card', 'Fawry', 'Wallet'),
       CHOOSE(1 + r.a % 4, 50, 100, 200, 300),
       DATEADD(MINUTE, -(r.t % (90 * 1440)), SYSUTCDATETIME())
FROM crm.Subscriptions s
JOIN crm.Plans p ON p.PlanId = s.PlanId
CROSS APPLY (
    SELECT
        CAST(SUBSTRING(HASHBYTES('SHA1', CONCAT('topup-method:', s.SubscriptionId)), 1, 4) AS int) & 2147483647 AS m,
        CAST(SUBSTRING(HASHBYTES('SHA1', CONCAT('topup-amount:', s.SubscriptionId)), 1, 4) AS int) & 2147483647 AS a,
        CAST(SUBSTRING(HASHBYTES('SHA1', CONCAT('topup-time:',   s.SubscriptionId)), 1, 4) AS int) & 2147483647 AS t
) r
WHERE p.PaymentType = 'Prepaid' AND s.Status <> 'Terminated';
GO

/* ---------------------------------------------------------------- */
/* Support tickets                                                     */
/* ---------------------------------------------------------------- */
DECLARE @Tickets INT = ISNULL((SELECT TRY_CAST([Value] AS INT) FROM core.SeedConfig WHERE [Key] = 'Tickets'), 150000);
DECLARE @CustMin INT = (SELECT MIN(CustomerId) FROM crm.Customers);
DECLARE @CustCnt INT = (SELECT COUNT(*) FROM crm.Customers);

IF OBJECT_ID('tempdb..#TR') IS NOT NULL DROP TABLE #TR;
SELECT TOP (@Tickets)
       (CHECKSUM(NEWID()) & 2147483647) AS r1,
       (CHECKSUM(NEWID()) & 2147483647) AS r2,
       (CHECKSUM(NEWID()) & 2147483647) AS r3,
       (CHECKSUM(NEWID()) & 2147483647) AS r4,
       (CHECKSUM(NEWID()) & 2147483647) AS r5
INTO #TR
FROM sys.all_objects a CROSS JOIN sys.all_objects b CROSS JOIN sys.all_objects c;

INSERT INTO crm.SupportTickets (CustomerId, SubscriptionId, Category, Subject, Description, Status, Priority, CreatedAt, ResolvedAt)
SELECT x.CustomerId, NULL, x.Category,
       CASE x.Category
           WHEN 'Billing' THEN N'Question about my invoice'
           WHEN 'Connectivity' THEN N'Internet connection keeps dropping'
           WHEN 'Speed' THEN N'Speed is lower than my plan'
           WHEN 'Service' THEN N'Request to change my service'
           ELSE N'General inquiry' END,
       NULL,
       st.Status,
       CASE WHEN t.r4 % 100 < 10 THEN 'High' WHEN t.r4 % 100 < 40 THEN 'Normal' ELSE 'Low' END,
       x.CreatedAt,
       CASE WHEN st.Status IN ('Resolved', 'Closed') THEN DATEADD(MINUTE, 30 + t.r5 % 4000, x.CreatedAt) END
FROM #TR t
CROSS APPLY (SELECT @CustMin + (t.r1 % @CustCnt) AS CustomerId,
                    CASE WHEN t.r2 % 100 < 25 THEN 'Billing' WHEN t.r2 % 100 < 60 THEN 'Connectivity'
                         WHEN t.r2 % 100 < 80 THEN 'Speed' WHEN t.r2 % 100 < 92 THEN 'Service' ELSE 'Other' END AS Category,
                    DATEADD(MINUTE, -(t.r3 % (180 * 1440)), SYSUTCDATETIME()) AS CreatedAt) x
CROSS APPLY (SELECT CASE WHEN x.CreatedAt > DATEADD(DAY, -3, SYSUTCDATETIME())
                         THEN CASE WHEN t.r4 % 100 < 45 THEN 'Open' WHEN t.r4 % 100 < 75 THEN 'InProgress' ELSE 'Resolved' END
                         ELSE CASE WHEN t.r4 % 100 < 6 THEN 'Open' WHEN t.r4 % 100 < 10 THEN 'InProgress' WHEN t.r4 % 100 < 40 THEN 'Resolved' ELSE 'Closed' END
                    END AS Status) st;

DROP TABLE #TR;
GO

/* ---------------------------------------------------------------- */
/* Network incidents                                                   */
/* ---------------------------------------------------------------- */
DECLARE @Incidents INT = ISNULL((SELECT TRY_CAST([Value] AS INT) FROM core.SeedConfig WHERE [Key] = 'Incidents'), 60000);
DECLARE @SiteMin INT = (SELECT MIN(SiteId) FROM network.Sites);
DECLARE @SiteCnt INT = (SELECT COUNT(*) FROM network.Sites);
DECLARE @TeamMin INT = (SELECT MIN(TeamId) FROM network.FieldTeams);
DECLARE @TeamCnt INT = (SELECT COUNT(*) FROM network.FieldTeams);
DECLARE @Now DATETIME2(0) = SYSUTCDATETIME();

IF OBJECT_ID('tempdb..#IR') IS NOT NULL DROP TABLE #IR;
SELECT TOP (@Incidents)
       CAST(ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) AS INT) AS n,
       (CHECKSUM(NEWID()) & 2147483647) AS r1,
       (CHECKSUM(NEWID()) & 2147483647) AS r2,
       (CHECKSUM(NEWID()) & 2147483647) AS r3,
       (CHECKSUM(NEWID()) & 2147483647) AS r4,
       (CHECKSUM(NEWID()) & 2147483647) AS r5,
       (CHECKSUM(NEWID()) & 2147483647) AS r6,
       (CHECKSUM(NEWID()) & 2147483647) AS r7,
       (CHECKSUM(NEWID()) & 2147483647) AS r8
INTO #IR
FROM sys.all_objects a CROSS JOIN sys.all_objects b CROSS JOIN sys.all_objects c;

IF OBJECT_ID('tempdb..#I2') IS NOT NULL DROP TABLE #I2;
SELECT i.n,
       @SiteMin + (i.r1 % @SiteCnt) AS SiteId,
       c.Category,
       sv.Severity,
       sla.SlaMinutes,
       DATEADD(MINUTE, -(i.r4 % (180 * 1440)), @Now) AS OpenedAt,
       CAST(CASE WHEN i.r6 % 100 < 9 THEN sla.SlaMinutes * (1.1 + (i.r5 % 1000) / 1000.0)
                 ELSE sla.SlaMinutes * (0.15 + (i.r5 % 1000) / 1000.0 * 0.75) END AS INT) AS ResolveMin,
       i.r7, i.r8
INTO #I2
FROM #IR i
CROSS APPLY (SELECT CASE WHEN i.r2 % 100 < 30 THEN 'FiberCut' WHEN i.r2 % 100 < 45 THEN 'PowerFailure'
                         WHEN i.r2 % 100 < 70 THEN 'EquipmentFault' WHEN i.r2 % 100 < 85 THEN 'Congestion'
                         ELSE 'Maintenance' END AS Category) c
CROSS APPLY (SELECT CASE WHEN i.r3 % 100 < 10 THEN 1 WHEN i.r3 % 100 < 40 THEN 2 ELSE 3 END AS Severity) sv
CROSS APPLY (SELECT CASE sv.Severity WHEN 1 THEN 240 WHEN 2 THEN 480 ELSE 1440 END AS SlaMinutes) sla;

INSERT INTO network.Incidents (IncidentNo, SiteId, FiberLineId, Title, Description, Category, Severity, Status, AssignedTeamId, OpenedAt, AssignedAt, ResolvedAt, SlaMinutes, AffectedCustomers)
SELECT 'INC-S' + RIGHT('0000000' + CAST(x.n AS VARCHAR(10)), 7),
       x.SiteId,
       NULL,
       CASE x.Category WHEN 'FiberCut' THEN N'Fiber cut' WHEN 'PowerFailure' THEN N'Power failure'
                       WHEN 'EquipmentFault' THEN N'Equipment fault' WHEN 'Congestion' THEN N'Link congestion'
                       ELSE N'Planned maintenance' END + N' at ' + s.Name,
       NULL,
       x.Category,
       x.Severity,
       st.Status,
       CASE WHEN st.Status = 'Open' THEN NULL ELSE @TeamMin + (x.r7 % @TeamCnt) END,
       x.OpenedAt,
       CASE WHEN st.Status = 'Open' THEN NULL ELSE DATEADD(MINUTE, 5 + x.r8 % 25, x.OpenedAt) END,
       CASE WHEN st.Status IN ('Resolved', 'Closed') THEN DATEADD(MINUTE, x.ResolveMin, x.OpenedAt) END,
       x.SlaMinutes,
       CASE x.Severity WHEN 1 THEN 500 + x.r8 % 8000 WHEN 2 THEN 50 + x.r8 % 1500 ELSE x.r8 % 120 END
FROM #I2 x
JOIN network.Sites s ON s.SiteId = x.SiteId
CROSS APPLY (SELECT CASE WHEN DATEADD(MINUTE, x.ResolveMin, x.OpenedAt) <= @Now
                         THEN CASE WHEN x.OpenedAt < DATEADD(DAY, -3, @Now) THEN 'Closed' ELSE 'Resolved' END
                         ELSE CASE x.r7 % 3 WHEN 0 THEN 'Open' WHEN 1 THEN 'Assigned' ELSE 'InProgress' END
                    END AS Status) st;

DROP TABLE #IR;
DROP TABLE #I2;
GO

/* ---------------------------------------------------------------- */
/* Enterprise accounts, orders and data-center utilisation            */
/* ---------------------------------------------------------------- */
DECLARE @Accounts INT = ISNULL((SELECT TRY_CAST([Value] AS INT) FROM core.SeedConfig WHERE [Key] = 'Accounts'), 400);
DECLARE @Today DATE = CAST(SYSUTCDATETIME() AS DATE);

INSERT INTO enterprise.EnterpriseAccounts (CustomerId, CompanyName, Industry, AccountManager, ContractStart, ContractEnd)
SELECT TOP (@Accounts)
       c.CustomerId,
       c.FullName,
       CHOOSE(1 + c.CustomerId % 7, N'Banking', N'Healthcare', N'Retail', N'Logistics', N'Manufacturing', N'Education', N'Government'),
       CHOOSE(1 + c.CustomerId % 6, N'Mona Adel', N'Karim Sami', N'Dina Fouad', N'Walid Hosny', N'Reem Salah', N'Tamer Nabil'),
       DATEADD(DAY, -(200 + c.CustomerId % 900), @Today),
       DATEADD(DAY, 30 + c.CustomerId % 700, @Today)
FROM crm.Customers c
WHERE c.Segment = 'Corporate' AND c.CustomerId <> 1
ORDER BY c.CustomerId;

DECLARE @SvcMin INT = (SELECT MIN(ServiceId) FROM enterprise.ServiceCatalog);
DECLARE @SvcCnt INT = (SELECT COUNT(*) FROM enterprise.ServiceCatalog);
DECLARE @FacMin INT = (SELECT MIN(FacilityId) FROM enterprise.Facilities);
DECLARE @FacCnt INT = (SELECT COUNT(*) FROM enterprise.Facilities);

IF OBJECT_ID('tempdb..#OrdRand') IS NOT NULL DROP TABLE #OrdRand;
SELECT a.AccountId, k.k AS Seq,
       (CHECKSUM(NEWID()) & 2147483647) AS r1,
       (CHECKSUM(NEWID()) & 2147483647) AS r2,
       (CHECKSUM(NEWID()) & 2147483647) AS r3,
       (CHECKSUM(NEWID()) & 2147483647) AS r4,
       (CHECKSUM(NEWID()) & 2147483647) AS r5
INTO #OrdRand
FROM enterprise.EnterpriseAccounts a
CROSS JOIN (VALUES (1), (2), (3)) k (k)
WHERE k.k = 1 OR (k.k = 2 AND a.AccountId % 100 < 65) OR (k.k = 3 AND a.AccountId % 100 < 30);

INSERT INTO enterprise.ServiceOrders (AccountId, ServiceId, FacilityId, Quantity, Status, RequestedAt, ProvisionedAt, MonthlyCharge)
SELECT o.AccountId,
       sc.ServiceId,
       @FacMin + (o.r2 % @FacCnt),
       q.Qty,
       st.Status,
       req.RequestedAt,
       CASE WHEN st.Status = 'Provisioned' THEN DATEADD(DAY, 1 + o.r4 % 14, req.RequestedAt) END,
       q.Qty * sc.MonthlyUnitPrice
FROM #OrdRand o
JOIN enterprise.ServiceCatalog sc ON sc.ServiceId = @SvcMin + (o.r1 % @SvcCnt)
CROSS APPLY (SELECT CASE sc.Code
                        WHEN 'COLO-RACK' THEN 1 + o.r3 % 3
                        WHEN 'COLO-HALF' THEN 1 + o.r3 % 4
                        WHEN 'VM-4VCPU' THEN 1 + o.r3 % 40
                        WHEN 'STORAGE-TB' THEN 1 + o.r3 % 80
                        WHEN 'BACKUP-TB' THEN 1 + o.r3 % 120
                        WHEN 'IP-TRANSIT' THEN 1 + o.r3 % 20
                        WHEN 'DDOS-100' THEN 1 + o.r3 % 10
                        ELSE 1 + o.r3 % 4 END AS Qty) q
CROSS APPLY (SELECT DATEADD(DAY, -(20 + o.r4 % 380), SYSUTCDATETIME()) AS RequestedAt) req
CROSS APPLY (SELECT CASE WHEN o.r5 % 100 < 85 THEN 'Provisioned' WHEN o.r5 % 100 < 95 THEN 'Requested' ELSE 'Cancelled' END AS Status) st;

DROP TABLE #OrdRand;

-- Size every facility so that utilisation looks realistic (47% .. 93%).
;WITH used AS
(
    SELECT o.FacilityId,
           SUM(o.Quantity * sc.RacksPerUnit)   AS Racks,
           SUM(o.Quantity * sc.PowerKwPerUnit) AS Kw
    FROM enterprise.ServiceOrders o
    JOIN enterprise.ServiceCatalog sc ON sc.ServiceId = o.ServiceId
    WHERE o.Status = 'Provisioned'
    GROUP BY o.FacilityId
),
targets AS
(
    SELECT FacilityId, Target
    FROM (VALUES (1, 0.62), (2, 0.71), (3, 0.84), (4, 0.47), (5, 0.93)) v (FacilityId, Target)
)
UPDATE f
SET TotalRacks   = CAST(CEILING((CASE WHEN u.Racks < 5 THEN 5 ELSE u.Racks END) / t.Target) AS INT),
    TotalPowerKw = CAST(CEILING((CASE WHEN u.Kw < 25 THEN 25 ELSE u.Kw END) / t.Target) AS DECIMAL(10, 2))
FROM enterprise.Facilities f
JOIN used u ON u.FacilityId = f.FacilityId
JOIN targets t ON t.FacilityId = f.FacilityId;
GO

/* ---------------------------------------------------------------- */
/* Done                                                                */
/* ---------------------------------------------------------------- */
IF OBJECT_ID('tempdb..#FirstNames') IS NOT NULL DROP TABLE #FirstNames;
IF OBJECT_ID('tempdb..#LastNames') IS NOT NULL DROP TABLE #LastNames;

IF NOT EXISTS (SELECT 1 FROM core.SeedConfig WHERE [Key] = 'SeedCompleted')
    INSERT INTO core.SeedConfig ([Key], [Value]) VALUES ('SeedCompleted', CONVERT(VARCHAR(30), SYSUTCDATETIME(), 126));
GO
