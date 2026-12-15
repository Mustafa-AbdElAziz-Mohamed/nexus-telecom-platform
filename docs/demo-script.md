# Five-minute demo

Aim: show that one person built a working system across billing, network and enterprise services, and that it is fast on millions of rows.
Use English or Arabic; the language button is top right. Keep the executive dashboard open as the home base.

## 0:00 - The idea (30 seconds)
"Operators run billing, the network and enterprise services in separate tools. I built one platform that connects them, on synthetic data, to show how it could work."

## 0:30 - Executive dashboard (60 seconds) - `admin@nexus.demo`
* Point at the three sections: **revenue growth**, **cost reduction**, **customer and enterprise experience**.
* Read the numbers on screen: billed vs collected, overdue amount, active incidents, SLA compliance, data-center utilization.
* "These are live queries over millions of rows."

## 1:30 - Revenue assurance (60 seconds) - Billing -> Revenue assurance
* Run the scan. "It compares what usage justifies with what was billed."
* Show the three kinds of findings and the total recoverable amount.
* Open a finding, then the customer. "This is money that was earned and never invoiced."

## 2:30 - Network operations (60 seconds) - `noc@nexus.demo`
* Overview: SLA breached, at risk, mean time to repair.
* Incidents -> **New incident** -> pick a site -> auto-assign. "It picks a team by skill, region and current load."
* Open an at-risk incident and show the SLA clock.

## 3:30 - Enterprise capacity (45 seconds) - `enterprise@nexus.demo`
* Capacity overview: one facility is near its limit.
* New service order for that facility, quantity high enough to exceed it. "The check runs before the order is placed, and provisioning is refused if it does not fit."

## 4:15 - Customer view (30 seconds) - `customer@nexus.demo`
* Usage against quota, estimated bill, unpaid invoices. Pay one. Switch to Arabic to show RTL.

## 4:45 - Close (15 seconds)
"Everything is on GitHub with tests and a CI pipeline that starts a real SQL Server and checks every module. I would like to learn where the real systems are and adapt it."

## Questions you may get
* *Is this real data?* No. Everything is generated. No operator data was used.
* *How would it connect to our systems?* See "Where real systems would plug in" in `docs/architecture.md`.
* *Why SQL Server procedures for billing?* Set-based work close to the data scales with usage volume; the same rules are mirrored and tested in C#.
