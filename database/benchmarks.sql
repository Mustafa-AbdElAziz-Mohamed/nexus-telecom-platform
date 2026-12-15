/*
  benchmarks.sql - run by hand in Azure Data Studio / SSMS / sqlcmd against NexusTelecom.
  Shows what the indexing and partitioning design buys on millions of rows.

  Turn on "Include Actual Execution Plan" and read the Messages tab for the I/O and time numbers.
  docs/benchmarks.md explains how to record the results.
*/
USE NexusTelecom;
GO
SET NOCOUNT ON;
SET STATISTICS IO ON;
SET STATISTICS TIME ON;
GO

/* Size of the data set ------------------------------------------------------------------ */
SELECT 'UsageRecords' AS TableName, COUNT_BIG(*) AS Rows FROM billing.UsageRecords
UNION ALL SELECT 'Customers',     COUNT_BIG(*) FROM crm.Customers
UNION ALL SELECT 'Subscriptions', COUNT_BIG(*) FROM crm.Subscriptions
UNION ALL SELECT 'Invoices',      COUNT_BIG(*) FROM billing.Invoices
UNION ALL SELECT 'InvoiceLines',  COUNT_BIG(*) FROM billing.InvoiceLines
UNION ALL SELECT 'Incidents',     COUNT_BIG(*) FROM network.Incidents
UNION ALL SELECT 'SupportTickets',COUNT_BIG(*) FROM crm.SupportTickets;
GO

/* 1. Columnstore vs rowstore: monthly usage per subscription (what billing does) ---------- */
DECLARE @From DATE = DATEFROMPARTS(YEAR(DATEADD(MONTH, -1, GETDATE())), MONTH(DATEADD(MONTH, -1, GETDATE())), 1);
DECLARE @To   DATE = DATEADD(MONTH, 1, @From);

-- A: clustered columnstore index + partition elimination (the design used by the platform)
SELECT SubscriptionId, SUM(Quantity) AS Total
FROM billing.UsageRecords
WHERE UsageDate >= @From AND UsageDate < @To AND UsageType = 1
GROUP BY SubscriptionId
OPTION (MAXDOP 1);

-- B: the same query forced through the rowstore index (no columnstore, no batch mode)
SELECT SubscriptionId, SUM(Quantity) AS Total
FROM billing.UsageRecords WITH (INDEX(IX_UsageRecords_Subscription_Date))
WHERE UsageDate >= @From AND UsageDate < @To AND UsageType = 1
GROUP BY SubscriptionId
OPTION (MAXDOP 1);
GO

/* 2. Point lookup: usage of one subscription ----------------------------------------------- */
-- Uses IX_UsageRecords_Subscription_Date (seek on SubscriptionId, UsageDate).
SELECT UsageDate, UsageType, Quantity
FROM billing.UsageRecords
WHERE SubscriptionId = 1000
ORDER BY UsageDate;
GO

/* 3. Customer search by name prefix: index seek vs full scan -------------------------------- */
-- A: IX_Customers_Search (seek)
SELECT TOP (20) CustomerId, CustomerNo, FullName FROM crm.Customers WHERE FullName LIKE N'محمد%' ORDER BY CustomerId;
-- B: forced clustered index scan (what you would get without the index)
SELECT TOP (20) CustomerId, CustomerNo, FullName FROM crm.Customers WITH (INDEX(0)) WHERE FullName LIKE N'محمد%' ORDER BY CustomerId;
GO

/* 4. Partition elimination: how many partitions are touched --------------------------------- */
SELECT $PARTITION.pf_UsageMonthly(UsageDate) AS PartitionNumber, COUNT_BIG(*) AS Rows
FROM billing.UsageRecords
GROUP BY $PARTITION.pf_UsageMonthly(UsageDate)
ORDER BY PartitionNumber;
GO

/* 5. Overdue invoices: covering index on (Status, DueDate) ---------------------------------- */
SELECT COUNT(*) AS OverdueInvoices, SUM(Total - PaidAmount) AS OverdueAmount
FROM billing.Invoices
WHERE Status = 'Issued' AND DueDate < CAST(GETDATE() AS DATE);
GO

/* 6. The whole billing cycle, set-based, over one month of usage ---------------------------- */
-- Re-running a billed period is a no-op (already-invoiced subscriptions are skipped), so this measures the rating scan.
DECLARE @Period DATE = DATEFROMPARTS(YEAR(DATEADD(MONTH, -1, GETDATE())), MONTH(DATEADD(MONTH, -1, GETDATE())), 1);
EXEC billing.usp_RunBillingCycle @Period, N'benchmark';
GO

/* 7. Revenue assurance scan over one month (three checks) ----------------------------------- */
DECLARE @P DATE = DATEFROMPARTS(YEAR(DATEADD(MONTH, -1, GETDATE())), MONTH(DATEADD(MONTH, -1, GETDATE())), 1);
SELECT FindingType, COUNT(*) AS Findings, SUM(Difference) AS Amount
FROM billing.fn_RevenueAssuranceFindings(@P)
GROUP BY FindingType;
GO

/* 8. Storage: columnstore compression ------------------------------------------------------- */
SELECT OBJECT_NAME(p.object_id) AS TableName, i.name AS IndexName, i.type_desc,
       SUM(p.rows) AS Rows, SUM(a.used_pages) * 8 / 1024 AS UsedMB
FROM sys.partitions p
JOIN sys.indexes i ON i.object_id = p.object_id AND i.index_id = p.index_id
JOIN sys.allocation_units a ON a.container_id = p.partition_id
WHERE p.object_id = OBJECT_ID('billing.UsageRecords')
GROUP BY p.object_id, i.name, i.type_desc;
GO
