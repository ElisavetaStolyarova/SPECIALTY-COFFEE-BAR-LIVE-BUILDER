using Microsoft.EntityFrameworkCore;
using WebApplication1.Data;
using WebApplication1.Models;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<CoffeeDbContext>(o => o.UseSqlite("Data Source=coffee.db"));

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<CoffeeDbContext>();
    db.Database.EnsureCreated();
}

app.UseDefaultFiles();
app.UseStaticFiles();

static string NormalizeSize(string? size) =>
    (size ?? "M").Trim().ToUpperInvariant() is var s && s is "S" or "M" or "L" ? s : "M";

static (decimal mult, int kcal) SizeMod(string size) => size switch
{
    "S" => (0.85m, -30),
    "L" => (1.25m, 55),
    _ => (1.00m, 0)
};

static async Task<(MenuItem? Item, string Size, List<AddonOption> Addons, decimal Price, int Calories)>
    CalculateAsync(CoffeeDbContext db, int menuItemId, string? size, IEnumerable<int>? addonIds)
{
    var item = await db.MenuItems.FindAsync(menuItemId);
    if (item is null) return (null, "M", [], 0m, 0);

    var validSize = NormalizeSize(size);
    var (mult, kcalDelta) = SizeMod(validSize);
    var ids = (addonIds ?? []).Distinct().ToList();

    var addons = ids.Count > 0
        ? await db.AddonOptions.Where(a => ids.Contains(a.Id)).OrderBy(a => a.Id).ToListAsync()
        : [];

    var price = Math.Round(item.BasePrice * mult + addons.Sum(a => a.Price), 0);
    var calories = Math.Max(0, item.BaseCalories + kcalDelta + addons.Sum(a => a.Calories));
    return (item, validSize, addons, price, calories);
}

app.MapGet("/api/catalog", async (CoffeeDbContext db) => Results.Ok(new
{
    items = await db.MenuItems.OrderBy(x => x.Id).ToListAsync(),
    addons = await db.AddonOptions.OrderBy(x => x.Id).ToListAsync()
}));

app.MapPost("/api/order/calculate", async (OrderSelectionRequest req, CoffeeDbContext db) =>
{
    var (item, size, addons, price, calories) = await CalculateAsync(db, req.MenuItemId, req.Size, req.AddonIds);
    if (item is null) return Results.NotFound(new { error = "Позиция меню не найдена" });

    return Results.Ok(new CalculateResponse(
        item.Name, size, addons.Select(a => a.Name).ToList(), price, calories
    ));
});

app.MapPost("/api/orders", async (CreateOrderRequest req, CoffeeDbContext db) =>
{
    var name = (req.CustomerName ?? "").Trim();
    if (string.IsNullOrWhiteSpace(name)) return Results.BadRequest(new { error = "Укажите имя для заказа" });
    if (name.Length > 60) return Results.BadRequest(new { error = "Имя не длиннее 60 символов" });

    var (item, size, addons, price, calories) = await CalculateAsync(db, req.MenuItemId, req.Size, req.AddonIds);
    if (item is null) return Results.NotFound(new { error = "Позиция меню не найдена" });

    var order = new CoffeeOrder
    {
        CustomerName = name,
        MenuItemId = item.Id,
        Size = size,
        AddonsSummary = addons.Count > 0 ? string.Join(", ", addons.Select(a => a.Name)) : "Без добавок",
        TotalPrice = price,
        TotalCalories = calories,
        CreatedAt = DateTime.UtcNow
    };

    db.Orders.Add(order);
    await db.SaveChangesAsync();
    return Results.Created($"/api/orders/{order.Id}", new { id = order.Id, message = "Заказ принят" });
});

app.MapGet("/api/orders", async (CoffeeDbContext db) =>
{
    var orders = await db.Orders
        .Include(o => o.MenuItem)
        .OrderByDescending(o => o.Id)
        .Take(20)
        .ToListAsync();

    return Results.Ok(orders.Select(o => new OrderSummaryDto(
        o.Id,
        o.CustomerName,
        o.MenuItem?.Name ?? "Позиция",
        o.Size,
        o.AddonsSummary,
        o.TotalPrice,
        o.TotalCalories,
        o.CreatedAt.ToLocalTime().ToString("HH:mm")
    )));
});

app.Run();