namespace Nexus.Domain.Entities;

public class Facility
{
    public int FacilityId { get; set; }
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public int GovernorateId { get; set; }
    public string Tier { get; set; } = "";
    public int TotalRacks { get; set; }
    public decimal TotalPowerKw { get; set; }
}

public class EnterpriseAccount
{
    public int AccountId { get; set; }
    public int CustomerId { get; set; }
    public string CompanyName { get; set; } = "";
    public string Industry { get; set; } = "";
    public string AccountManager { get; set; } = "";
    public DateTime ContractStart { get; set; }
    public DateTime ContractEnd { get; set; }
}

public class ServiceCatalogItem
{
    public int ServiceId { get; set; }
    public string Code { get; set; } = "";
    public string NameEn { get; set; } = "";
    public string NameAr { get; set; } = "";
    public string Category { get; set; } = "";
    public string Unit { get; set; } = "";
    public decimal MonthlyUnitPrice { get; set; }
    public decimal RacksPerUnit { get; set; }
    public decimal PowerKwPerUnit { get; set; }
    public bool IsActive { get; set; }
}

public class ServiceOrder
{
    public int OrderId { get; set; }
    public int AccountId { get; set; }
    public int ServiceId { get; set; }
    public int FacilityId { get; set; }
    public int Quantity { get; set; }
    public string Status { get; set; } = "";
    public DateTime RequestedAt { get; set; }
    public DateTime? ProvisionedAt { get; set; }
    public decimal MonthlyCharge { get; set; }
    public string? Notes { get; set; }

    public EnterpriseAccount? Account { get; set; }
    public ServiceCatalogItem? Service { get; set; }
    public Facility? Facility { get; set; }
}
