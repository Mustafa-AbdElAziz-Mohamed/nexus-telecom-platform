# Nexus Telecom Platform: summary

**What it is.** A working prototype that puts billing, network operations and enterprise data-center services in one system, with a customer self-service portal. It runs on synthetic data, in Arabic and English.

**Why I built it.** Billing, network and enterprise teams usually work in separate tools, so problems that cross them are slow to see: revenue that is earned but not billed, outages that quietly run past their SLA, capacity that gets sold twice. I wanted to show, with working software, how one connected system can help.

**What it shows**
- **Revenue.** A month of usage (10 million records in the demo) is rated into invoices in one database run. A revenue-assurance check then compares usage with invoices and lists what was missed.
- **Cost and service quality.** Network incidents are dispatched to the right field team automatically and tracked against SLA clocks, with mean time to repair and SLA compliance on one screen.
- **Enterprise growth.** Data-center services can only be sold if the racks and power exist. The check runs before the order is placed.
- **Customer experience.** Customers see their usage, an estimated bill and their invoices, can pay and top up, and can open a support request, in Arabic or English.

**How it is built.** SQL Server, a .NET API and an Angular web app. The pricing, SLA, dispatch and capacity rules are covered by automated tests, and a pipeline starts a real database and checks every module on each change.

**What it is not.** It does not use any real customer or network data, and it is not connected to live systems. It is a prototype to talk from, not a product.

**What I am offering.** To adapt the ideas to your real systems and data, starting with the area where the biggest gain is.
