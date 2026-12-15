/*
  02_reference_data.sql
  Reference data: governorates, plans, enterprise service catalog, data-center facilities,
  field teams and demo users. Idempotent.

  Demo users (password for all: Nexus@2026):
    admin@nexus.demo, billing@nexus.demo, noc@nexus.demo, enterprise@nexus.demo, customer@nexus.demo
*/
SET NOCOUNT ON;
GO

IF NOT EXISTS (SELECT 1 FROM core.Governorates)
INSERT INTO core.Governorates (GovernorateId, NameEn, NameAr) VALUES
    (1,  N'Cairo',          N'القاهرة'),
    (2,  N'Giza',           N'الجيزة'),
    (3,  N'Alexandria',     N'الإسكندرية'),
    (4,  N'Qalyubia',       N'القليوبية'),
    (5,  N'Sharqia',        N'الشرقية'),
    (6,  N'Dakahlia',       N'الدقهلية'),
    (7,  N'Gharbia',        N'الغربية'),
    (8,  N'Monufia',        N'المنوفية'),
    (9,  N'Beheira',        N'البحيرة'),
    (10, N'Kafr El Sheikh', N'كفر الشيخ'),
    (11, N'Damietta',       N'دمياط'),
    (12, N'Port Said',      N'بورسعيد'),
    (13, N'Ismailia',       N'الإسماعيلية'),
    (14, N'Suez',           N'السويس'),
    (15, N'North Sinai',    N'شمال سيناء'),
    (16, N'South Sinai',    N'جنوب سيناء'),
    (17, N'Fayoum',         N'الفيوم'),
    (18, N'Beni Suef',      N'بني سويف'),
    (19, N'Minya',          N'المنيا'),
    (20, N'Assiut',         N'أسيوط'),
    (21, N'Sohag',          N'سوهاج'),
    (22, N'Qena',           N'قنا'),
    (23, N'Luxor',          N'الأقصر'),
    (24, N'Aswan',          N'أسوان'),
    (25, N'Red Sea',        N'البحر الأحمر'),
    (26, N'New Valley',     N'الوادي الجديد'),
    (27, N'Matrouh',        N'مطروح');
GO

IF NOT EXISTS (SELECT 1 FROM crm.Plans)
INSERT INTO crm.Plans (Code, NameEn, NameAr, ServiceType, PaymentType, MonthlyFee, QuotaMb, IncludedMinutes, OverageRatePerMb, OverageRatePerMinute, SpeedMbps) VALUES
    ('FTTH-100',     N'Fiber 100',               N'فايبر 100',                  'Fiber',  'Postpaid', 330.00, 120000,   0, 0.000600, 0.0000, 100),
    ('FTTH-200',     N'Fiber 200',               N'فايبر 200',                  'Fiber',  'Postpaid', 480.00, 160000,   0, 0.000500, 0.0000, 200),
    ('FTTH-500',     N'Fiber 500',               N'فايبر 500',                  'Fiber',  'Postpaid', 750.00, 220000,   0, 0.000400, 0.0000, 500),
    ('FTTH-PRE-50',  N'Fiber Prepaid 50',        N'فايبر مدفوع مقدماً 50',      'Fiber',  'Prepaid',  250.00, 100000,   0, 0.000800, 0.0000, 50),
    ('DSL-24',       N'DSL 24',                  N'دي إس إل 24',                'DSL',    'Postpaid', 190.00,  80000,   0, 0.000700, 0.0000, 24),
    ('DSL-40',       N'DSL 40',                  N'دي إس إل 40',                'DSL',    'Postpaid', 250.00, 100000,   0, 0.000600, 0.0000, 40),
    ('DSL-PRE-16',   N'DSL Prepaid 16',          N'دي إس إل مدفوع مقدماً 16',   'DSL',    'Prepaid',  160.00,  60000,   0, 0.000900, 0.0000, 16),
    ('LL-STD',       N'Landline Standard',       N'خط أرضي أساسي',              'Voice',  'Postpaid',  75.00,      0, 200, 0.000000, 0.2000, NULL),
    ('LL-PLUS',      N'Landline Plus',           N'خط أرضي بلس',                'Voice',  'Postpaid', 120.00,      0, 300, 0.000000, 0.1500, NULL),
    ('LL-PRE',       N'Landline Prepaid',        N'خط أرضي مدفوع مقدماً',       'Voice',  'Prepaid',   69.00,      0, 150, 0.000000, 0.2500, NULL),
    ('MOB-CTRL-250', N'Mobile Control 250',      N'موبايل كنترول 250',          'Mobile', 'Postpaid', 250.00,   9000,  60, 0.004000, 0.3000, NULL),
    ('MOB-CTRL-400', N'Mobile Control 400',      N'موبايل كنترول 400',          'Mobile', 'Postpaid', 400.00,  14000,  90, 0.003000, 0.2500, NULL),
    ('MOB-PRE-100',  N'Mobile Prepaid 100',      N'موبايل مدفوع مقدماً 100',    'Mobile', 'Prepaid',  100.00,   5000,  40, 0.005000, 0.4000, NULL);
GO

IF NOT EXISTS (SELECT 1 FROM enterprise.ServiceCatalog)
INSERT INTO enterprise.ServiceCatalog (Code, NameEn, NameAr, Category, Unit, MonthlyUnitPrice, RacksPerUnit, PowerKwPerUnit) VALUES
    ('COLO-RACK',   N'Full rack colocation',          N'استضافة راك كامل',                 'Colocation',   'Rack',     9500.00, 1.0000, 5.0000),
    ('COLO-HALF',   N'Half rack colocation',          N'استضافة نصف راك',                  'Colocation',   'Half rack',5500.00, 0.5000, 2.5000),
    ('VM-4VCPU',    N'Virtual machine (4 vCPU)',      N'خادم افتراضي (4 معالجات)',         'Compute',      'VM',       1200.00, 0.0020, 0.0600),
    ('STORAGE-TB',  N'Block storage (1 TB)',          N'تخزين بلوك (1 تيرابايت)',          'Storage',      'TB',        900.00, 0.0100, 0.2500),
    ('BACKUP-TB',   N'Managed backup (1 TB)',         N'نسخ احتياطي مُدار (1 تيرابايت)',   'Storage',      'TB',        400.00, 0.0100, 0.1500),
    ('IP-TRANSIT',  N'Internet transit (100 Mbps)',   N'إنترنت للشركات (100 ميجابت)',      'Connectivity', '100 Mbps',  800.00, 0.0000, 0.0100),
    ('DDOS-100',    N'DDoS protection (100 Mbps)',    N'حماية من هجمات DDoS (100 ميجابت)', 'Security',     '100 Mbps', 2500.00, 0.0000, 0.0100),
    ('FW-MANAGED',  N'Managed firewall',              N'جدار حماية مُدار',                 'Security',     'Instance', 1500.00, 0.0010, 0.0300);
GO

IF NOT EXISTS (SELECT 1 FROM enterprise.Facilities)
INSERT INTO enterprise.Facilities (Code, Name, GovernorateId, Tier, TotalRacks, TotalPowerKw) VALUES
    ('DC-CAI-01', N'Cairo Core Data Center',        1,  'Tier III', 400, 2800.00),
    ('DC-GIZ-01', N'Giza Smart Park Data Center',   2,  'Tier III', 250, 1750.00),
    ('DC-ALX-01', N'Alexandria Data Center',        3,  'Tier III', 120,  840.00),
    ('DC-SUZ-01', N'Suez Edge Data Center',         14, 'Tier II',   80,  480.00),
    ('DC-AST-01', N'Upper Egypt Edge Data Center',  20, 'Tier II',   60,  360.00);
GO

IF NOT EXISTS (SELECT 1 FROM network.FieldTeams)
BEGIN
    INSERT INTO network.FieldTeams (Name, GovernorateId, Skill, IsAvailable)
    SELECT sk.Skill + N' team ' + g.NameEn,
           g.GovernorateId,
           sk.Skill,
           CASE WHEN (g.GovernorateId * 7 + LEN(sk.Skill)) % 13 = 0 THEN 0 ELSE 1 END
    FROM core.Governorates g
    CROSS JOIN (VALUES ('Fiber'), ('Power'), ('Equipment')) sk (Skill);

    -- Big governorates get a second team per skill.
    INSERT INTO network.FieldTeams (Name, GovernorateId, Skill, IsAvailable)
    SELECT sk.Skill + N' team B ' + g.NameEn, g.GovernorateId, sk.Skill, 1
    FROM core.Governorates g
    CROSS JOIN (VALUES ('Fiber'), ('Power'), ('Equipment')) sk (Skill)
    WHERE g.GovernorateId IN (1, 2, 3);
END
GO

INSERT INTO core.Users (Email, FullName, PasswordHash, [Role])
SELECT v.Email, v.FullName, v.PasswordHash, v.[Role]
FROM (VALUES
    (N'admin@nexus.demo', N'Sara Mahmoud (Admin)', 'PBKDF2-SHA256$210000$o/laXaIsz29QYI9LuZsufA==$L/cqoBlw7kd/UHEwqKILRp5/ODxnqQOG7g20uUc3hww=', 'Admin'),
    (N'billing@nexus.demo', N'Omar Khaled (Billing)', 'PBKDF2-SHA256$210000$QC9hcU1EoOX7NfQTNYhJTw==$rn9phENC+xbilZ9HSZ0XlYbb8NNgMZn3ibuAZ73W7A8=', 'Billing'),
    (N'noc@nexus.demo', N'Hany Fathy (NOC)', 'PBKDF2-SHA256$210000$6kHAuRYbNJelpwG6zbT+HA==$ZD2GVQu5tIhLI+ztGJ2/B0tS9FXu/qCDE5ME8CM88aA=', 'Noc'),
    (N'enterprise@nexus.demo', N'Mona Adel (Enterprise)', 'PBKDF2-SHA256$210000$F/wLml2g1CSte5d5qrJsPw==$UJA1c7rCP/3Xuwb9HaIBm0fPXu84KjBPWlHsFVZyLzA=', 'Enterprise'),
    (N'customer@nexus.demo', N'Ahmed Hassan (Customer)', 'PBKDF2-SHA256$210000$S9bzgV0i88o2oJyt2UKnKw==$Dusmv8INRUDdv3lXTxPW0TkLv014gjbGLuHosmJw7is=', 'Customer')
) AS v (Email, FullName, PasswordHash, [Role])
WHERE NOT EXISTS (SELECT 1 FROM core.Users u WHERE u.Email = v.Email);
GO
