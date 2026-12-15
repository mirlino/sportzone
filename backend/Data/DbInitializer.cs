using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using sportzoneAPI.Data.Entities;

namespace sportzoneAPI.Data;

public static class DbInitializer
{
    private static readonly (string Slug, string Name)[] SportSeeds =
    [
        ("futbol-sintetico", "Fútbol Sintético"),
        ("baloncesto", "Baloncesto"),
        ("voleibol", "Voleibol"),
        ("golf", "Golf")
    ];

    private static readonly (string Slug, string Name, string SportSlug, decimal Rate, string Description)[] CourtSeeds =
    [
        ("futbol-5", "Fútbol 5", "futbol-sintetico", 2000m, "Cancha de fútbol sintético para cinco jugadores."),
        ("futbol-7", "Fútbol 7", "futbol-sintetico", 3200m, "Cancha de fútbol sintético para siete jugadores."),
        ("baloncesto", "Baloncesto", "baloncesto", 1800m, "Cancha para baloncesto."),
        ("voleibol", "Voleibol", "voleibol", 1500m, "Cancha para voleibol."),
        ("golf", "Golf", "golf", 1200m, "Área de práctica de golf.")
    ];

    public static async Task InitializeAsync(IServiceProvider services, IConfiguration configuration, IHostEnvironment environment)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();

        var usersWithoutName = await db.Users.Where(user => user.FullName == "").ToListAsync();
        foreach (var user in usersWithoutName)
        {
            user.FullName = user.Email ?? user.UserName ?? "Usuario";
        }
        if (usersWithoutName.Count > 0)
        {
            await db.SaveChangesAsync();
        }

        foreach (var role in Roles.All)
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                var result = await roleManager.CreateAsync(new IdentityRole(role));
                EnsureSucceeded(result, $"No se pudo crear el rol {role}");
            }
        }

        foreach (var seed in SportSeeds)
        {
            if (!await db.Sports.AnyAsync(sport => sport.Slug == seed.Slug))
            {
                db.Sports.Add(new Sport
                {
                    Slug = seed.Slug,
                    Name = seed.Name,
                    ImageAlt = seed.Name
                });
            }
        }
        await db.SaveChangesAsync();

        var sportIds = await db.Sports.ToDictionaryAsync(sport => sport.Slug, sport => sport.Id);
        foreach (var seed in CourtSeeds)
        {
            if (!await db.Courts.AnyAsync(court => court.Slug == seed.Slug))
            {
                db.Courts.Add(new Court
                {
                    Slug = seed.Slug,
                    Name = seed.Name,
                    SportId = sportIds[seed.SportSlug],
                    HourlyRate = seed.Rate,
                    Description = seed.Description
                });
            }
        }
        await db.SaveChangesAsync();

        var courtsByName = await db.Courts.ToDictionaryAsync(court => court.Name, StringComparer.OrdinalIgnoreCase);
        var legacyRequests = await db.ReservationRequests
            .Where(request => request.CourtId == null && request.LegacyCourt != null)
            .ToListAsync();
        foreach (var request in legacyRequests)
        {
            request.ReservationCode ??= $"SZ-{request.Id + 1000}";
            if (courtsByName.TryGetValue(request.LegacyCourt!, out var court))
            {
                request.CourtId = court.Id;
                request.HourlyRate = court.HourlyRate;
                request.TotalAmount = court.HourlyRate * request.Hours;
            }
        }
        if (legacyRequests.Count > 0)
        {
            await db.SaveChangesAsync();
        }

        await EnsureConfiguredUserAsync(userManager, configuration, "InitialAdmin", Roles.Administrator);
        if (environment.IsDevelopment())
        {
            await EnsureConfiguredUserAsync(userManager, configuration, "DemoCustomer", Roles.Customer);
        }
    }

    public static async Task ResetDemoDataAsync(ApplicationDbContext db)
    {
        db.PaymentTransactions.RemoveRange(await db.PaymentTransactions.ToListAsync());
        db.ReservationRequests.RemoveRange(await db.ReservationRequests.ToListAsync());
        await db.SaveChangesAsync();

        foreach (var seed in CourtSeeds)
        {
            var court = await db.Courts.SingleOrDefaultAsync(item => item.Slug == seed.Slug);
            if (court is not null)
            {
                court.HourlyRate = seed.Rate;
                court.Description = seed.Description;
                court.IsActive = true;
                court.UpdatedAtUtc = DateTime.UtcNow;
            }
        }
        await db.SaveChangesAsync();
    }

    private static async Task EnsureConfiguredUserAsync(
        UserManager<ApplicationUser> userManager,
        IConfiguration configuration,
        string section,
        string role)
    {
        var email = configuration[$"{section}:Email"];
        var password = configuration[$"{section}:Password"];
        if (string.IsNullOrWhiteSpace(email) && string.IsNullOrWhiteSpace(password))
        {
            return;
        }
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            throw new InvalidOperationException($"Configure ambos valores {section}:Email y {section}:Password mediante configuración segura.");
        }

        var user = await userManager.FindByEmailAsync(email);
        if (user is null)
        {
            user = new ApplicationUser { UserName = email, Email = email, FullName = email };
            var createResult = await userManager.CreateAsync(user, password);
            EnsureSucceeded(createResult, $"No se pudo crear el usuario {section}");
        }

        if (!await userManager.IsInRoleAsync(user, role))
        {
            EnsureSucceeded(await userManager.AddToRoleAsync(user, role), $"No se pudo asignar el rol {role}");
        }
    }

    private static void EnsureSucceeded(IdentityResult result, string message)
    {
        if (!result.Succeeded)
        {
            throw new InvalidOperationException($"{message}: {string.Join(", ", result.Errors.Select(error => error.Description))}");
        }
    }
}