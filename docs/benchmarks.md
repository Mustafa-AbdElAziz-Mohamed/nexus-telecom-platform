# Benchmarks

The numbers depend on your machine, so this project does not ship made-up figures. It ships the queries and a way to capture your own.

## How to measure

1. Start the platform with the default data size (10 million usage records).
2. Open `database/benchmarks.sql` in Azure Data Studio, SSMS or `sqlcmd` against the `NexusTelecom` database.
3. Enable **Actual Execution Plan**. Read *logical reads* and *elapsed time* from the Messages tab.
4. Fill in the table below with your own results and keep it in your pitch notes.

| # | Question | Design | Without the design | Your result |
|---|---|---|---|---|
| 1 | Monthly usage per subscription (what billing does) | Columnstore + partition elimination | Same query through the rowstore index | _fill in_ |
| 2 | Usage of one subscription | Rowstore index `(SubscriptionId, UsageDate)` | Scan | _fill in_ |
| 3 | Customer search by name prefix | `IX_Customers_Search` seek | Clustered index scan (`INDEX(0)` hint) | _fill in_ |
| 4 | Overdue invoices | `IX_Invoices_Status_Due` | Scan | _fill in_ |
| 5 | One full billing cycle over a month of usage | `usp_RunBillingCycle` | n/a | _fill in_ |
| 6 | Revenue-assurance scan over a month | `fn_RevenueAssuranceFindings` | n/a | _fill in_ |
| 7 | Storage used by 10M usage rows | Columnstore | Rowstore size for comparison | _fill in_ |

## What to look for

* Query 1A should show **batch mode** operators and read only the partition of the requested month; 1B reads far more pages.
* Query 3A is an index **seek**; 3B is a scan of the whole table.
* The billing procedure is one set-based run, not a loop per customer, which is why it stays fast as usage grows.

## A sentence you can safely say

"Usage is stored in a monthly-partitioned columnstore table, and I measured the billing and revenue-assurance queries on 10 million rows. These are my numbers on my laptop."
Then show your table. Do not quote figures you have not measured yourself.
