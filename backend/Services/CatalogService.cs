using System.Globalization;
using System.Text;
using Microsoft.EntityFrameworkCore;
using sportzoneAPI.Common;
using sportzoneAPI.Data;
using sportzoneAPI.Data.Entities;
using sportzoneAPI.Interfaces;
using sportzoneAPI.Services.Models;

namespace sportzoneAPI.Services;

public sealed class CatalogService(ApplicationDbContext dbContext) : ICatalogService
{
    public async Task<IReadOnlyList<SportCatalogDto>> GetSportsAsync() =>
        await dbContext.Sports.AsNoTracking()
            .Where(sport => sport.IsActive)
            .Include(sport => sport.Courts.Where(court => court.IsActive))
            .OrderBy(sport => sport.Name)
            .Select(sport => new SportCatalogDto(
                sport.Slug,
                sport.Name,
                sport.ImageUrl,
                sport.ImageAlt,
                sport.Courts.OrderBy(court => court.Name)
                    .Select(court => $"{court.Name} (RD${court.HourlyRate:N0}/h)")
                    .ToArray()))
            .ToListAsync();

    public async Task<IReadOnlyList<CourtRateDto>> GetCourtsAsync(bool includeInactive)
    {
        var query = dbContext.Courts.AsNoTracking().Include(court => court.Sport).AsQueryable();
        if (!includeInactive)
        {
            query = query.Where(court => court.IsActive && court.Sport.IsActive);
        }

        return await query.OrderBy(court => court.Name).Select(ToDto()).ToListAsync();
    }

    public async Task<CourtRateDto> CreateCourtAsync(CreateCourtRequest request)
    {
        var name = request.Nombre.Trim();
        if (await dbContext.Courts.AnyAsync(court => court.Name == name))
        {
            throw new DomainException(StatusCodes.Status409Conflict, "COURT_NAME_DUPLICATE", "Ya existe una cancha con ese nombre.");
        }

        var sport = await dbContext.Sports.SingleOrDefaultAsync(item => item.Slug == request.DisciplinaId && item.IsActive)
            ?? throw new DomainException(StatusCodes.Status400BadRequest, "SPORT_NOT_FOUND", "La disciplina no existe o está inactiva.");
        var slug = await GenerateUniqueSlugAsync(name);
        var now = DateTime.UtcNow;
        var court = new Court
        {
            Slug = slug,
            Name = name,
            SportId = sport.Id,
            HourlyRate = request.PrecioHora,
            IsActive = request.Activa,
            Description = request.Descripcion.Trim(),
            CreatedAtUtc = now,
            UpdatedAtUtc = now
        };
        dbContext.Courts.Add(court);
        await dbContext.SaveChangesAsync();
        court.Sport = sport;
        return Map(court);
    }

    public async Task<CourtRateDto> UpdateCourtAsync(string id, UpdateCourtRequest request)
    {
        var court = await FindCourtAsync(id, tracked: true);
        if (request.DisciplinaId is not null)
        {
            var sport = await dbContext.Sports.SingleOrDefaultAsync(item => item.Slug == request.DisciplinaId && item.IsActive)
                ?? throw new DomainException(StatusCodes.Status400BadRequest, "SPORT_NOT_FOUND", "La disciplina no existe o está inactiva.");
            court.SportId = sport.Id;
            court.Sport = sport;
        }
        if (request.Nombre is not null)
        {
            var name = request.Nombre.Trim();
            if (await dbContext.Courts.AnyAsync(item => item.Id != court.Id && item.Name == name))
            {
                throw new DomainException(StatusCodes.Status409Conflict, "COURT_NAME_DUPLICATE", "Ya existe una cancha con ese nombre.");
            }
            court.Name = name;
        }
        if (request.PrecioHora.HasValue) court.HourlyRate = request.PrecioHora.Value;
        if (request.Activa.HasValue) court.IsActive = request.Activa.Value;
        if (request.Descripcion is not null) court.Description = request.Descripcion.Trim();
        court.UpdatedAtUtc = DateTime.UtcNow;
        await dbContext.SaveChangesAsync();
        return Map(court);
    }

    public async Task DeleteCourtAsync(string id)
    {
        var court = await FindCourtAsync(id, tracked: true);
        var reservations = dbContext.ReservationRequests.Where(request => request.CourtId == court.Id);
        if (await reservations.AnyAsync(request => request.Status != ReservationStatus.Cancelada))
        {
            throw new DomainException(StatusCodes.Status409Conflict, "COURT_HAS_RESERVATIONS", "No se puede eliminar una cancha con reservas activas.");
        }

        if (await reservations.AnyAsync())
        {
            court.IsActive = false;
            court.UpdatedAtUtc = DateTime.UtcNow;
        }
        else
        {
            dbContext.Courts.Remove(court);
        }
        await dbContext.SaveChangesAsync();
    }

    private async Task<Court> FindCourtAsync(string id, bool tracked)
    {
        var query = dbContext.Courts.Include(court => court.Sport).AsQueryable();
        if (!tracked) query = query.AsNoTracking();
        var court = await query.SingleOrDefaultAsync(item => item.Slug == id)
            ?? (int.TryParse(id, out var courtId) ? await query.SingleOrDefaultAsync(item => item.Id == courtId) : null);
        return court ?? throw new DomainException(StatusCodes.Status404NotFound, "COURT_NOT_FOUND", "No se encontró la cancha.");
    }

    private async Task<string> GenerateUniqueSlugAsync(string name)
    {
        var normalized = name.Normalize(NormalizationForm.FormD);
        var baseSlug = new string(normalized
            .Where(character => CharUnicodeInfo.GetUnicodeCategory(character) != UnicodeCategory.NonSpacingMark)
            .Select(character => char.IsLetterOrDigit(character) ? char.ToLowerInvariant(character) : '-')
            .ToArray());
        baseSlug = string.Join('-', baseSlug.Split('-', StringSplitOptions.RemoveEmptyEntries));
        if (baseSlug.Length == 0)
        {
            baseSlug = "cancha";
        }
        var slug = baseSlug;
        var suffix = 2;
        while (await dbContext.Courts.AnyAsync(court => court.Slug == slug))
        {
            slug = $"{baseSlug}-{suffix++}";
        }
        return slug;
    }

    private static System.Linq.Expressions.Expression<Func<Court, CourtRateDto>> ToDto() => court => new CourtRateDto(
        court.Slug,
        court.Sport.Slug,
        court.Sport.Name,
        court.Name,
        court.HourlyRate,
        court.IsActive,
        court.Description,
        court.UpdatedAtUtc);

    private static CourtRateDto Map(Court court) => new(
        court.Slug,
        court.Sport.Slug,
        court.Sport.Name,
        court.Name,
        court.HourlyRate,
        court.IsActive,
        court.Description,
        court.UpdatedAtUtc);
}