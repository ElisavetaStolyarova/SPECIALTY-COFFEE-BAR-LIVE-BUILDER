namespace WebApplication1.Models;

public class MenuItem
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = "Кофе";
    public string Description { get; set; } = string.Empty;
    public decimal BasePrice { get; set; }
    public int BaseCalories { get; set; }
}

public class AddonOption
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public int Calories { get; set; }
}

public class CoffeeOrder
{
    public int Id { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public int MenuItemId { get; set; }
    public MenuItem? MenuItem { get; set; }
    public string Size { get; set; } = "M";
    public string AddonsSummary { get; set; } = string.Empty;
    public decimal TotalPrice { get; set; }
    public int TotalCalories { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public record OrderSelectionRequest(int MenuItemId, string Size, List<int> AddonIds);
public record CreateOrderRequest(string CustomerName, int MenuItemId, string Size, List<int> AddonIds);

public record CalculateResponse(
    string ItemName,
    string Size,
    List<string> AddonNames,
    decimal TotalPrice,
    int TotalCalories
);

public record OrderSummaryDto(
    int Id,
    string CustomerName,
    string ItemName,
    string Size,
    string AddonsSummary,
    decimal TotalPrice,
    int TotalCalories,
    string CreatedAtLocal
);