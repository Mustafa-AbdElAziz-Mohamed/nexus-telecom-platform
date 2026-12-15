/*
  01_schema.sql
  Tables, constraints and indexes for the Nexus Telecom Platform.
  Schemas: core, crm, billing, network, enterprise.
  Every statement is guarded, so the script can be run more than once.
*/
SET NOCOUNT ON;
GO

IF SCHEMA_ID(N'core') IS NULL EXEC (N'CREATE SCHEMA core');
IF SCHEMA_ID(N'crm') IS NULL EXEC (N'CREATE SCHEMA crm');
IF SCHEMA_ID(N'billing') IS NULL EXEC (N'CREATE SCHEMA billing');
IF SCHEMA_ID(N'network') IS NULL EXEC (N'CREATE SCHEMA network');
IF SCHEMA_ID(N'enterprise') IS NULL EXEC (N'CREATE SCHEMA enterprise');
GO

/* ------------------------------------------------------------------ */
/* Monthly partitioning for usage records (2025-01 .. 2029-12)         */
/* ------------------------------------------------------------------ */
IF NOT EXISTS (SELECT 1 FROM sys.partition_functions WHERE name = N'pf_UsageMonthly')
BEGIN
    DECLARE @sql NVARCHAR(MAX) = N'CREATE PARTITION FUNCTION pf_UsageMonthly (DATE) AS RANGE RIGHT FOR VALUES (';
    DECLARE @d DATE = '2025-01-01';
    WHILE @d <= '2029-12-01'
    BEGIN
        SET @sql += N'''' + CONVERT(NVARCHAR(10), @d, 23) + N'''';
        IF @d < '2029-12-01' SET @sql += N',';
        SET @d = DATEADD(MONTH, 1, @d);
    END
    SET @sql += N');';
    EXEC (@sql);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.partition_schemes WHERE name = N'ps_UsageMonthly')
    CREATE PARTITION SCHEME ps_UsageMonthly AS PARTITION pf_UsageMonthly ALL TO ([PRIMARY]);
GO

/* ------------------------------------------------------------------ */
/* core                                                                */
/* ------------------------------------------------------------------ */
IF OBJECT_ID(N'core.Governorates', N'U') IS NULL
CREATE TABLE core.Governorates
(
    GovernorateId INT          NOT NULL CONSTRAINT PK_Governorates PRIMARY KEY,
    NameEn        NVARCHAR(60) NOT NULL,
    NameAr        NVARCHAR(60) NOT NULL
);
GO

IF OBJECT_ID(N'core.SeedConfig', N'U') IS NULL
CREATE TABLE core.SeedConfig
(
    [Key]   VARCHAR(50)  NOT NULL CONSTRAINT PK_SeedConfig PRIMARY KEY,
    [Value] VARCHAR(100) NOT NULL
);
GO

/* ------------------------------------------------------------------ */
/* crm (customers first, subscriptions after network tables)           */
/* ------------------------------------------------------------------ */
IF OBJECT_ID(N'crm.Customers', N'U') IS NULL
CREATE TABLE crm.Customers
(
    CustomerId    INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Customers PRIMARY KEY,
    CustomerNo    VARCHAR(20)   NOT NULL,
    FullName      NVARCHAR(200) NOT NULL,
    Segment       VARCHAR(15)   NOT NULL,
    Email         NVARCHAR(256) NULL,
    Phone         VARCHAR(20)   NULL,
    GovernorateId INT           NOT NULL,
    Status        VARCHAR(12)   NOT NULL CONSTRAINT DF_Customers_Status DEFAULT 'Active',
    CreatedAt     DATETIME2(0)  NOT NULL CONSTRAINT DF_Customers_CreatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_Customers_CustomerNo UNIQUE (CustomerNo),
    CONSTRAINT CK_Customers_Segment CHECK (Segment IN ('Residential', 'SME', 'Corporate')),
    CONSTRAINT CK_Customers_Status CHECK (Status IN ('Active', 'Suspended', 'Closed')),
    CONSTRAINT FK_Customers_Governorate FOREIGN KEY (GovernorateId) REFERENCES core.Governorates (GovernorateId)
);
GO

IF OBJECT_ID(N'crm.Plans', N'U') IS NULL
CREATE TABLE crm.Plans
(
    PlanId               INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Plans PRIMARY KEY,
    Code                 VARCHAR(30)    NOT NULL,
    NameEn               NVARCHAR(100)  NOT NULL,
    NameAr               NVARCHAR(100)  NOT NULL,
    ServiceType          VARCHAR(10)    NOT NULL,
    PaymentType          VARCHAR(10)    NOT NULL,
    MonthlyFee           DECIMAL(12, 2) NOT NULL,
    QuotaMb              BIGINT         NOT NULL CONSTRAINT DF_Plans_QuotaMb DEFAULT 0,
    IncludedMinutes      INT            NOT NULL CONSTRAINT DF_Plans_Minutes DEFAULT 0,
    OverageRatePerMb     DECIMAL(12, 6) NOT NULL CONSTRAINT DF_Plans_RateMb DEFAULT 0,
    OverageRatePerMinute DECIMAL(12, 4) NOT NULL CONSTRAINT DF_Plans_RateMin DEFAULT 0,
    SpeedMbps            INT            NULL,
    IsActive             BIT            NOT NULL CONSTRAINT DF_Plans_IsActive DEFAULT 1,
    CONSTRAINT UQ_Plans_Code UNIQUE (Code),
    CONSTRAINT CK_Plans_ServiceType CHECK (ServiceType IN ('Fiber', 'DSL', 'Voice', 'Mobile')),
    CONSTRAINT CK_Plans_PaymentType CHECK (PaymentType IN ('Prepaid', 'Postpaid'))
);
GO

/* ------------------------------------------------------------------ */
/* network                                                             */
/* ------------------------------------------------------------------ */
IF OBJECT_ID(N'network.Sites', N'U') IS NULL
CREATE TABLE network.Sites
(
    SiteId        INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Sites PRIMARY KEY,
    Code          VARCHAR(20)   NOT NULL,
    Name          NVARCHAR(120) NOT NULL,
    SiteType      VARCHAR(15)   NOT NULL,
    GovernorateId INT           NOT NULL,
    Status        VARCHAR(10)   NOT NULL CONSTRAINT DF_Sites_Status DEFAULT 'Online',
    CONSTRAINT UQ_Sites_Code UNIQUE (Code),
    CONSTRAINT CK_Sites_Type CHECK (SiteType IN ('CentralOffice', 'Exchange', 'Cabinet', 'DataCenter')),
    CONSTRAINT CK_Sites_Status CHECK (Status IN ('Online', 'Degraded', 'Offline')),
    CONSTRAINT FK_Sites_Governorate FOREIGN KEY (GovernorateId) REFERENCES core.Governorates (GovernorateId)
);
GO

IF OBJECT_ID(N'network.FiberLines', N'U') IS NULL
CREATE TABLE network.FiberLines
(
    FiberLineId  INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_FiberLines PRIMARY KEY,
    SiteId       INT         NOT NULL,
    Code         VARCHAR(24) NOT NULL,
    CapacityGbps INT         NOT NULL,
    PortsTotal   INT         NOT NULL,
    PortsUsed    INT         NOT NULL,
    Status       VARCHAR(10) NOT NULL CONSTRAINT DF_FiberLines_Status DEFAULT 'Up',
    CONSTRAINT UQ_FiberLines_Code UNIQUE (Code),
    CONSTRAINT CK_FiberLines_Status CHECK (Status IN ('Up', 'Degraded', 'Down')),
    CONSTRAINT FK_FiberLines_Site FOREIGN KEY (SiteId) REFERENCES network.Sites (SiteId)
);
GO

IF OBJECT_ID(N'network.FieldTeams', N'U') IS NULL
CREATE TABLE network.FieldTeams
(
    TeamId        INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_FieldTeams PRIMARY KEY,
    Name          NVARCHAR(100) NOT NULL,
    GovernorateId INT           NOT NULL,
    Skill         VARCHAR(10)   NOT NULL,
    IsAvailable   BIT           NOT NULL CONSTRAINT DF_FieldTeams_Available DEFAULT 1,
    CONSTRAINT CK_FieldTeams_Skill CHECK (Skill IN ('Fiber', 'Power', 'Equipment')),
    CONSTRAINT FK_FieldTeams_Governorate FOREIGN KEY (GovernorateId) REFERENCES core.Governorates (GovernorateId)
);
GO

IF OBJECT_ID(N'network.Incidents', N'U') IS NULL
CREATE TABLE network.Incidents
(
    IncidentId        INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Incidents PRIMARY KEY,
    IncidentNo        VARCHAR(24)   NOT NULL,
    SiteId            INT           NOT NULL,
    FiberLineId       INT           NULL,
    Title             NVARCHAR(200) NOT NULL,
    Description       NVARCHAR(2000) NULL,
    Category          VARCHAR(16)   NOT NULL,
    Severity          TINYINT       NOT NULL,
    Status            VARCHAR(12)   NOT NULL,
    AssignedTeamId    INT           NULL,
    OpenedAt          DATETIME2(0)  NOT NULL,
    AssignedAt        DATETIME2(0)  NULL,
    ResolvedAt        DATETIME2(0)  NULL,
    SlaMinutes        INT           NOT NULL,
    AffectedCustomers INT           NOT NULL CONSTRAINT DF_Incidents_Affected DEFAULT 0,
    CONSTRAINT UQ_Incidents_No UNIQUE (IncidentNo),
    CONSTRAINT CK_Incidents_Category CHECK (Category IN ('FiberCut', 'PowerFailure', 'EquipmentFault', 'Congestion', 'Maintenance')),
    CONSTRAINT CK_Incidents_Severity CHECK (Severity BETWEEN 1 AND 3),
    CONSTRAINT CK_Incidents_Status CHECK (Status IN ('Open', 'Assigned', 'InProgress', 'Resolved', 'Closed')),
    CONSTRAINT FK_Incidents_Site FOREIGN KEY (SiteId) REFERENCES network.Sites (SiteId),
    CONSTRAINT FK_Incidents_FiberLine FOREIGN KEY (FiberLineId) REFERENCES network.FiberLines (FiberLineId),
    CONSTRAINT FK_Incidents_Team FOREIGN KEY (AssignedTeamId) REFERENCES network.FieldTeams (TeamId)
);
GO

/* ------------------------------------------------------------------ */
/* crm (continued)                                                     */
/* ------------------------------------------------------------------ */
IF OBJECT_ID(N'crm.Subscriptions', N'U') IS NULL
CREATE TABLE crm.Subscriptions
(
    SubscriptionId INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Subscriptions PRIMARY KEY,
    CustomerId     INT            NOT NULL,
    PlanId         INT            NOT NULL,
    ServiceNumber  VARCHAR(24)    NOT NULL,
    ServiceType    VARCHAR(10)    NOT NULL,
    Status         VARCHAR(12)    NOT NULL,
    ActivatedAt    DATE           NOT NULL,
    TerminatedAt   DATE           NULL,
    GovernorateId  INT            NOT NULL,
    FiberLineId    INT            NULL,
    WalletBalance  DECIMAL(12, 2) NOT NULL CONSTRAINT DF_Subscriptions_Wallet DEFAULT 0,
    CONSTRAINT UQ_Subscriptions_ServiceNumber UNIQUE (ServiceNumber),
    CONSTRAINT CK_Subscriptions_ServiceType CHECK (ServiceType IN ('Fiber', 'DSL', 'Voice', 'Mobile')),
    CONSTRAINT CK_Subscriptions_Status CHECK (Status IN ('Active', 'Suspended', 'Terminated')),
    CONSTRAINT FK_Subscriptions_Customer FOREIGN KEY (CustomerId) REFERENCES crm.Customers (CustomerId),
    CONSTRAINT FK_Subscriptions_Plan FOREIGN KEY (PlanId) REFERENCES crm.Plans (PlanId),
    CONSTRAINT FK_Subscriptions_Governorate FOREIGN KEY (GovernorateId) REFERENCES core.Governorates (GovernorateId),
    CONSTRAINT FK_Subscriptions_FiberLine FOREIGN KEY (FiberLineId) REFERENCES network.FiberLines (FiberLineId)
);
GO

IF OBJECT_ID(N'crm.SupportTickets', N'U') IS NULL
CREATE TABLE crm.SupportTickets
(
    TicketId       INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_SupportTickets PRIMARY KEY,
    CustomerId     INT            NOT NULL,
    SubscriptionId INT            NULL,
    Category       VARCHAR(20)    NOT NULL,
    Subject        NVARCHAR(200)  NOT NULL,
    Description    NVARCHAR(2000) NULL,
    Status         VARCHAR(12)    NOT NULL,
    Priority       VARCHAR(10)    NOT NULL,
    CreatedAt      DATETIME2(0)   NOT NULL,
    ResolvedAt     DATETIME2(0)   NULL,
    IncidentId     INT            NULL,
    CONSTRAINT CK_SupportTickets_Category CHECK (Category IN ('Billing', 'Connectivity', 'Speed', 'Service', 'Other')),
    CONSTRAINT CK_SupportTickets_Status CHECK (Status IN ('Open', 'InProgress', 'Resolved', 'Closed')),
    CONSTRAINT CK_SupportTickets_Priority CHECK (Priority IN ('Low', 'Normal', 'High')),
    CONSTRAINT FK_SupportTickets_Customer FOREIGN KEY (CustomerId) REFERENCES crm.Customers (CustomerId),
    CONSTRAINT FK_SupportTickets_Subscription FOREIGN KEY (SubscriptionId) REFERENCES crm.Subscriptions (SubscriptionId),
    CONSTRAINT FK_SupportTickets_Incident FOREIGN KEY (IncidentId) REFERENCES network.Incidents (IncidentId)
);
GO

/* ------------------------------------------------------------------ */
/* core (users / audit need customers)                                 */
/* ------------------------------------------------------------------ */
IF OBJECT_ID(N'core.Users', N'U') IS NULL
CREATE TABLE core.Users
(
    UserId       INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Users PRIMARY KEY,
    Email        NVARCHAR(256) NOT NULL,
    FullName     NVARCHAR(200) NOT NULL,
    PasswordHash VARCHAR(200)  NOT NULL,
    [Role]       VARCHAR(20)   NOT NULL,
    CustomerId   INT           NULL,
    IsActive     BIT           NOT NULL CONSTRAINT DF_Users_IsActive DEFAULT 1,
    CreatedAt    DATETIME2(0)  NOT NULL CONSTRAINT DF_Users_CreatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_Users_Email UNIQUE (Email),
    CONSTRAINT CK_Users_Role CHECK ([Role] IN ('Admin', 'Billing', 'Noc', 'Enterprise', 'Customer')),
    CONSTRAINT FK_Users_Customer FOREIGN KEY (CustomerId) REFERENCES crm.Customers (CustomerId)
);
GO

IF OBJECT_ID(N'core.AuditLog', N'U') IS NULL
CREATE TABLE core.AuditLog
(
    AuditId   BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_AuditLog PRIMARY KEY,
    UserEmail NVARCHAR(256) NULL,
    Action    VARCHAR(60)   NOT NULL,
    Entity    VARCHAR(60)   NOT NULL,
    EntityId  VARCHAR(40)   NULL,
    Details   NVARCHAR(500) NULL,
    CreatedAt DATETIME2(0)  NOT NULL CONSTRAINT DF_AuditLog_CreatedAt DEFAULT SYSUTCDATETIME()
);
GO

/* ------------------------------------------------------------------ */
/* billing                                                             */
/* ------------------------------------------------------------------ */
IF OBJECT_ID(N'billing.UsageRecords', N'U') IS NULL
BEGIN
    CREATE TABLE billing.UsageRecords
    (
        UsageId        BIGINT IDENTITY(1,1) NOT NULL,
        SubscriptionId INT            NOT NULL,
        UsageDate      DATE           NOT NULL,
        UsageType      TINYINT        NOT NULL,   -- 1 = data (MB), 2 = voice (minutes)
        Quantity       DECIMAL(18, 3) NOT NULL
    ) ON ps_UsageMonthly (UsageDate);

    -- Columnstore: ~10x compression and fast monthly aggregation over millions of rows.
    CREATE CLUSTERED COLUMNSTORE INDEX CCI_UsageRecords ON billing.UsageRecords
        ON ps_UsageMonthly (UsageDate);

    -- Rowstore index for point lookups: "usage of one subscription in one period".
    CREATE NONCLUSTERED INDEX IX_UsageRecords_Subscription_Date
        ON billing.UsageRecords (SubscriptionId, UsageDate)
        INCLUDE (UsageType, Quantity)
        ON ps_UsageMonthly (UsageDate);
END
GO

IF OBJECT_ID(N'billing.Invoices', N'U') IS NULL
CREATE TABLE billing.Invoices
(
    InvoiceId      INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Invoices PRIMARY KEY,
    InvoiceNo      VARCHAR(30)    NOT NULL,
    SubscriptionId INT            NOT NULL,
    CustomerId     INT            NOT NULL,
    PeriodStart    DATE           NOT NULL,
    PeriodEnd      DATE           NOT NULL,
    IssueDate      DATE           NOT NULL,
    DueDate        DATE           NOT NULL,
    Subtotal       DECIMAL(12, 2) NOT NULL,
    VatAmount      DECIMAL(12, 2) NOT NULL,
    Total          DECIMAL(12, 2) NOT NULL,
    PaidAmount     DECIMAL(12, 2) NOT NULL CONSTRAINT DF_Invoices_Paid DEFAULT 0,
    Status         VARCHAR(10)    NOT NULL CONSTRAINT DF_Invoices_Status DEFAULT 'Issued',
    PaidAt         DATETIME2(0)   NULL,
    CONSTRAINT UQ_Invoices_No UNIQUE (InvoiceNo),
    CONSTRAINT UQ_Invoices_Subscription_Period UNIQUE (SubscriptionId, PeriodStart),
    CONSTRAINT CK_Invoices_Status CHECK (Status IN ('Issued', 'Paid')),
    CONSTRAINT FK_Invoices_Subscription FOREIGN KEY (SubscriptionId) REFERENCES crm.Subscriptions (SubscriptionId),
    CONSTRAINT FK_Invoices_Customer FOREIGN KEY (CustomerId) REFERENCES crm.Customers (CustomerId)
);
GO

IF OBJECT_ID(N'billing.InvoiceLines', N'U') IS NULL
CREATE TABLE billing.InvoiceLines
(
    LineId      BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_InvoiceLines PRIMARY KEY,
    InvoiceId   INT            NOT NULL,
    LineType    VARCHAR(20)    NOT NULL,
    Description NVARCHAR(200)  NOT NULL,
    Quantity    DECIMAL(18, 3) NOT NULL,
    UnitPrice   DECIMAL(12, 6) NOT NULL,
    Amount      DECIMAL(12, 2) NOT NULL,
    CONSTRAINT CK_InvoiceLines_Type CHECK (LineType IN ('MonthlyFee', 'DataOverage', 'VoiceOverage')),
    CONSTRAINT FK_InvoiceLines_Invoice FOREIGN KEY (InvoiceId) REFERENCES billing.Invoices (InvoiceId)
);
GO

IF OBJECT_ID(N'billing.Payments', N'U') IS NULL
CREATE TABLE billing.Payments
(
    PaymentId      BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Payments PRIMARY KEY,
    CustomerId     INT            NOT NULL,
    SubscriptionId INT            NULL,
    InvoiceId      INT            NULL,
    PaymentType    VARCHAR(10)    NOT NULL,
    Method         VARCHAR(10)    NOT NULL,
    Amount         DECIMAL(12, 2) NOT NULL,
    PaidAt         DATETIME2(0)   NOT NULL,
    CONSTRAINT CK_Payments_Type CHECK (PaymentType IN ('Invoice', 'TopUp')),
    CONSTRAINT CK_Payments_Method CHECK (Method IN ('Card', 'Fawry', 'Wallet', 'Cash', 'Bank')),
    CONSTRAINT FK_Payments_Customer FOREIGN KEY (CustomerId) REFERENCES crm.Customers (CustomerId),
    CONSTRAINT FK_Payments_Subscription FOREIGN KEY (SubscriptionId) REFERENCES crm.Subscriptions (SubscriptionId),
    CONSTRAINT FK_Payments_Invoice FOREIGN KEY (InvoiceId) REFERENCES billing.Invoices (InvoiceId)
);
GO

IF OBJECT_ID(N'billing.BillingRuns', N'U') IS NULL
CREATE TABLE billing.BillingRuns
(
    RunId           INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_BillingRuns PRIMARY KEY,
    PeriodStart     DATE           NOT NULL,
    StartedAt       DATETIME2(0)   NOT NULL,
    FinishedAt      DATETIME2(0)   NULL,
    InvoicesCreated INT            NOT NULL CONSTRAINT DF_BillingRuns_Count DEFAULT 0,
    TotalAmount     DECIMAL(16, 2) NOT NULL CONSTRAINT DF_BillingRuns_Total DEFAULT 0,
    RunBy           NVARCHAR(100)  NOT NULL
);
GO

/* ------------------------------------------------------------------ */
/* enterprise                                                          */
/* ------------------------------------------------------------------ */
IF OBJECT_ID(N'enterprise.Facilities', N'U') IS NULL
CREATE TABLE enterprise.Facilities
(
    FacilityId    INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Facilities PRIMARY KEY,
    Code          VARCHAR(20)    NOT NULL,
    Name          NVARCHAR(120)  NOT NULL,
    GovernorateId INT            NOT NULL,
    Tier          VARCHAR(8)     NOT NULL,
    TotalRacks    INT            NOT NULL,
    TotalPowerKw  DECIMAL(10, 2) NOT NULL,
    CONSTRAINT UQ_Facilities_Code UNIQUE (Code),
    CONSTRAINT FK_Facilities_Governorate FOREIGN KEY (GovernorateId) REFERENCES core.Governorates (GovernorateId)
);
GO

IF OBJECT_ID(N'enterprise.EnterpriseAccounts', N'U') IS NULL
CREATE TABLE enterprise.EnterpriseAccounts
(
    AccountId      INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_EnterpriseAccounts PRIMARY KEY,
    CustomerId     INT           NOT NULL,
    CompanyName    NVARCHAR(200) NOT NULL,
    Industry       NVARCHAR(60)  NOT NULL,
    AccountManager NVARCHAR(100) NOT NULL,
    ContractStart  DATE          NOT NULL,
    ContractEnd    DATE          NOT NULL,
    CONSTRAINT UQ_EnterpriseAccounts_Customer UNIQUE (CustomerId),
    CONSTRAINT FK_EnterpriseAccounts_Customer FOREIGN KEY (CustomerId) REFERENCES crm.Customers (CustomerId)
);
GO

IF OBJECT_ID(N'enterprise.ServiceCatalog', N'U') IS NULL
CREATE TABLE enterprise.ServiceCatalog
(
    ServiceId        INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_ServiceCatalog PRIMARY KEY,
    Code             VARCHAR(30)    NOT NULL,
    NameEn           NVARCHAR(100)  NOT NULL,
    NameAr           NVARCHAR(100)  NOT NULL,
    Category         VARCHAR(15)    NOT NULL,
    Unit             VARCHAR(20)    NOT NULL,
    MonthlyUnitPrice DECIMAL(12, 2) NOT NULL,
    RacksPerUnit     DECIMAL(8, 4)  NOT NULL,
    PowerKwPerUnit   DECIMAL(8, 4)  NOT NULL,
    IsActive         BIT            NOT NULL CONSTRAINT DF_ServiceCatalog_IsActive DEFAULT 1,
    CONSTRAINT UQ_ServiceCatalog_Code UNIQUE (Code),
    CONSTRAINT CK_ServiceCatalog_Category CHECK (Category IN ('Colocation', 'Compute', 'Storage', 'Connectivity', 'Security'))
);
GO

IF OBJECT_ID(N'enterprise.ServiceOrders', N'U') IS NULL
CREATE TABLE enterprise.ServiceOrders
(
    OrderId       INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_ServiceOrders PRIMARY KEY,
    AccountId     INT            NOT NULL,
    ServiceId     INT            NOT NULL,
    FacilityId    INT            NOT NULL,
    Quantity      INT            NOT NULL,
    Status        VARCHAR(12)    NOT NULL,
    RequestedAt   DATETIME2(0)   NOT NULL,
    ProvisionedAt DATETIME2(0)   NULL,
    MonthlyCharge DECIMAL(14, 2) NOT NULL,
    Notes         NVARCHAR(500)  NULL,
    CONSTRAINT CK_ServiceOrders_Status CHECK (Status IN ('Requested', 'Provisioned', 'Cancelled')),
    CONSTRAINT CK_ServiceOrders_Quantity CHECK (Quantity > 0),
    CONSTRAINT FK_ServiceOrders_Account FOREIGN KEY (AccountId) REFERENCES enterprise.EnterpriseAccounts (AccountId),
    CONSTRAINT FK_ServiceOrders_Service FOREIGN KEY (ServiceId) REFERENCES enterprise.ServiceCatalog (ServiceId),
    CONSTRAINT FK_ServiceOrders_Facility FOREIGN KEY (FacilityId) REFERENCES enterprise.Facilities (FacilityId)
);
GO

/* ------------------------------------------------------------------ */
/* Indexes                                                             */
/* ------------------------------------------------------------------ */
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Customers_Search' AND object_id = OBJECT_ID(N'crm.Customers'))
    CREATE NONCLUSTERED INDEX IX_Customers_Search ON crm.Customers (FullName) INCLUDE (CustomerNo, Segment, Status, GovernorateId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Customers_Gov_Status' AND object_id = OBJECT_ID(N'crm.Customers'))
    CREATE NONCLUSTERED INDEX IX_Customers_Gov_Status ON crm.Customers (GovernorateId, Status) INCLUDE (Segment);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Customers_Phone' AND object_id = OBJECT_ID(N'crm.Customers'))
    CREATE NONCLUSTERED INDEX IX_Customers_Phone ON crm.Customers (Phone);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Subscriptions_Customer' AND object_id = OBJECT_ID(N'crm.Subscriptions'))
    CREATE NONCLUSTERED INDEX IX_Subscriptions_Customer ON crm.Subscriptions (CustomerId) INCLUDE (PlanId, Status, ServiceType);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Subscriptions_Plan_Status' AND object_id = OBJECT_ID(N'crm.Subscriptions'))
    CREATE NONCLUSTERED INDEX IX_Subscriptions_Plan_Status ON crm.Subscriptions (PlanId, Status);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_SupportTickets_Customer' AND object_id = OBJECT_ID(N'crm.SupportTickets'))
    CREATE NONCLUSTERED INDEX IX_SupportTickets_Customer ON crm.SupportTickets (CustomerId, CreatedAt DESC);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_SupportTickets_Status' AND object_id = OBJECT_ID(N'crm.SupportTickets'))
    CREATE NONCLUSTERED INDEX IX_SupportTickets_Status ON crm.SupportTickets (Status, CreatedAt DESC);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Invoices_Customer' AND object_id = OBJECT_ID(N'billing.Invoices'))
    CREATE NONCLUSTERED INDEX IX_Invoices_Customer ON billing.Invoices (CustomerId, PeriodStart DESC) INCLUDE (Total, Status, DueDate);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Invoices_Status_Due' AND object_id = OBJECT_ID(N'billing.Invoices'))
    CREATE NONCLUSTERED INDEX IX_Invoices_Status_Due ON billing.Invoices (Status, DueDate) INCLUDE (Total, PaidAmount);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Invoices_Period' AND object_id = OBJECT_ID(N'billing.Invoices'))
    CREATE NONCLUSTERED INDEX IX_Invoices_Period ON billing.Invoices (PeriodStart) INCLUDE (Total, PaidAmount, Status);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_InvoiceLines_Invoice' AND object_id = OBJECT_ID(N'billing.InvoiceLines'))
    CREATE NONCLUSTERED INDEX IX_InvoiceLines_Invoice ON billing.InvoiceLines (InvoiceId) INCLUDE (LineType, Amount);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Payments_Customer' AND object_id = OBJECT_ID(N'billing.Payments'))
    CREATE NONCLUSTERED INDEX IX_Payments_Customer ON billing.Payments (CustomerId, PaidAt DESC);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Payments_PaidAt' AND object_id = OBJECT_ID(N'billing.Payments'))
    CREATE NONCLUSTERED INDEX IX_Payments_PaidAt ON billing.Payments (PaidAt) INCLUDE (Amount, PaymentType);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Sites_Governorate' AND object_id = OBJECT_ID(N'network.Sites'))
    CREATE NONCLUSTERED INDEX IX_Sites_Governorate ON network.Sites (GovernorateId, Status);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Incidents_Status_Severity' AND object_id = OBJECT_ID(N'network.Incidents'))
    CREATE NONCLUSTERED INDEX IX_Incidents_Status_Severity ON network.Incidents (Status, Severity, OpenedAt DESC) INCLUDE (SiteId, AssignedTeamId, SlaMinutes, ResolvedAt);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Incidents_Site' AND object_id = OBJECT_ID(N'network.Incidents'))
    CREATE NONCLUSTERED INDEX IX_Incidents_Site ON network.Incidents (SiteId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Incidents_Team_Status' AND object_id = OBJECT_ID(N'network.Incidents'))
    CREATE NONCLUSTERED INDEX IX_Incidents_Team_Status ON network.Incidents (AssignedTeamId, Status);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Incidents_OpenedAt' AND object_id = OBJECT_ID(N'network.Incidents'))
    CREATE NONCLUSTERED INDEX IX_Incidents_OpenedAt ON network.Incidents (OpenedAt) INCLUDE (Severity, Status, ResolvedAt, SlaMinutes);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_ServiceOrders_Facility_Status' AND object_id = OBJECT_ID(N'enterprise.ServiceOrders'))
    CREATE NONCLUSTERED INDEX IX_ServiceOrders_Facility_Status ON enterprise.ServiceOrders (FacilityId, Status) INCLUDE (ServiceId, Quantity, MonthlyCharge);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_ServiceOrders_Account' AND object_id = OBJECT_ID(N'enterprise.ServiceOrders'))
    CREATE NONCLUSTERED INDEX IX_ServiceOrders_Account ON enterprise.ServiceOrders (AccountId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AuditLog_CreatedAt' AND object_id = OBJECT_ID(N'core.AuditLog'))
    CREATE NONCLUSTERED INDEX IX_AuditLog_CreatedAt ON core.AuditLog (CreatedAt DESC);
GO
