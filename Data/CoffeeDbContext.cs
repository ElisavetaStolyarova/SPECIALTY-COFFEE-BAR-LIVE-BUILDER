using Microsoft.EntityFrameworkCore;
using WebApplication1.Models;

namespace WebApplication1.Data;

public class CoffeeDbContext : DbContext
{
    public CoffeeDbContext(DbContextOptions<CoffeeDbContext> options) : base(options) { }

    public DbSet<MenuItem> MenuItems => Set<MenuItem>();
    public DbSet<AddonOption> AddonOptions => Set<AddonOption>();
    public DbSet<CoffeeOrder> Orders => Set<CoffeeOrder>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<MenuItem>().HasData(
            new MenuItem { Id = 1, Name = "Флэт Уайт", Category = "Кофе", Description = "Двойной эспрессо и бархатистое молоко", BasePrice = 240m, BaseCalories = 120 },
            new MenuItem { Id = 2, Name = "Раф Ваниль", Category = "Кофе", Description = "Эспрессо, сливки и натуральный ванильный сахар", BasePrice = 280m, BaseCalories = 260 },
            new MenuItem { Id = 3, Name = "Матча Латте", Category = "Матча", Description = "Японский зелёный чай с мягкой молочной пенкой", BasePrice = 290m, BaseCalories = 140 },
            new MenuItem { Id = 4, Name = "Круассан с миндалём", Category = "Выпечка", Description = "Слоёное тесто с миндальным франжипаном", BasePrice = 210m, BaseCalories = 340 }
        );

        modelBuilder.Entity<AddonOption>().HasData(
            new AddonOption { Id = 1, Name = "Овсяное молоко", Price = 50m, Calories = 45 },
            new AddonOption { Id = 2, Name = "Сироп солёная карамель", Price = 40m, Calories = 65 },
            new AddonOption { Id = 3, Name = "Дополнительный шот эспрессо", Price = 70m, Calories = 10 },
            new AddonOption { Id = 4, Name = "Корица / кардамон", Price = 0m, Calories = 5 }
        );
    }
}