using System.Data;
using Microsoft.EntityFrameworkCore;
using sportzoneAPI.Common;
using sportzoneAPI.Data;
using sportzoneAPI.Data.Entities;
using sportzoneAPI.Interfaces;
using sportzoneAPI.Services.Models;

namespace sportzoneAPI.Services;

public sealed class ReservationService(ApplicationDbContext dbContext) : IReservationService
{
    public async Task<IReadOnlyList<ReservationItemDto>> GetAllAsync()
    {
        var requests = await QueryReservations().OrderByDescending(item => item.CreatedAtUtc).ToListAsync();
        return requests.Select(ReservationItemDto.FromEntity).ToArray();
    }

    public async Task<IReadOnlyList<ReservationItemDto>> GetMineAsync(string? userId, string? email)
    {
        var query = QueryReservations();
        query = query.Where(item => (userId != null && item.UserId == userId)
            || (email != null && item.ContactEmail == email));
        var requests = await query.OrderByDescending(item => item.CreatedAtUtc).ToListAsync();
        return requests.Select(ReservationItemDto.FromEntity).ToArray();
    }

    public async Task<ReservationItemDto> CreateAsync(string? userId, CreateReservationDto request)
    {
        ValidateSchedule(request.Fecha, request.HoraInicio, request.CantidadHoras);
        await using var transaction = await dbContext.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        var court = await FindActiveCourtAsync(request.CanchaId, request.DisciplinaId);
        await EnsureNoOverlapAsync(court.Id, request.Fecha, request.HoraInicio, request.CantidadHoras, null);

        var entity = new ReservationRequest
        {
            UserId = userId,
            CourtId = court.Id,
            ContactName = request.NombreCliente.Trim(),
            ContactPhone = request.TelefonoCliente.Trim(),
            ContactEmail = string.IsNullOrWhiteSpace(request.EmailCliente) ? null : request.EmailCliente.Trim(),
            LegacySport = court.Sport.Name,
            LegacyCourt = court.Name,
            ReservationDate = request.Fecha,
            StartTime = request.HoraInicio,
            Hours = request.CantidadHoras,
            HourlyRate = court.HourlyRate,
            TotalAmount = decimal.Round(court.HourlyRate * request.CantidadHoras, 2),
            Status = ReservationStatus.Pendiente,
            CreatedAtUtc = DateTime.UtcNow
        };

        dbContext.ReservationRequests.Add(entity);
        await dbContext.SaveChangesAsync();
        entity.ReservationCode = $"SZ-{entity.Id + 1000}";
        await dbContext.SaveChangesAsync();
        await transaction.CommitAsync();
        entity.CourtEntity = court;
        return ReservationItemDto.FromEntity(entity);
    }

    public async Task<ReservationItemDto> UpdateAsync(
        string id,
        string userId,
        string? email,
        bool isAdmin,
        UpdateReservationDto request)
    {
        var entity = await FindReservationAsync(id, tracked: true);
        EnsureOwner(entity, userId, email, isAdmin);
        if (entity.Status == ReservationStatus.Pagada && !isAdmin)
        {
            throw new DomainException(StatusCodes.Status409Conflict, "PAID_RESERVATION_LOCKED", "Una reservación pagada solo puede ser modificada por un administrador.");
        }

        if (request.Estado is not null)
        {
            if (!isAdmin || !Enum.TryParse<ReservationStatus>(request.Estado, true, out var status) || !Enum.IsDefined(status))
            {
                throw new DomainException(StatusCodes.Status400BadRequest, "INVALID_RESERVATION_STATUS", "El estado indicado no es válido para esta operación.");
            }
            if (status == ReservationStatus.Pagada && entity.Status != ReservationStatus.Pagada)
            {
                throw new DomainException(StatusCodes.Status409Conflict, "PAYMENT_REQUIRED", "El estado Pagada solo puede asignarse al completar un pago.");
            }
            if (entity.Status == ReservationStatus.Pagada && status != ReservationStatus.Pagada)
            {
                throw new DomainException(StatusCodes.Status409Conflict, "ALREADY_PAID", "El estado de una reservación pagada no se puede revertir.");
            }
            entity.Status = status;
        }

        if (request.NombreCliente is not null) entity.ContactName = request.NombreCliente.Trim();
        if (request.TelefonoCliente is not null) entity.ContactPhone = request.TelefonoCliente.Trim();
        if (request.EmailCliente is not null) entity.ContactEmail = request.EmailCliente.Trim();

        var targetCourtSlug = request.CanchaId ?? entity.CourtEntity?.Slug;
        var targetSportSlug = request.DisciplinaId ?? entity.CourtEntity?.Sport.Slug;
        var targetDate = request.Fecha ?? entity.ReservationDate;
        var targetStart = request.HoraInicio ?? entity.StartTime;
        var targetHours = request.CantidadHoras ?? entity.Hours;
        if (entity.Status == ReservationStatus.Pagada
            && (targetCourtSlug != entity.CourtEntity?.Slug || targetDate != entity.ReservationDate
                || targetStart != entity.StartTime || targetHours != entity.Hours))
        {
            throw new DomainException(StatusCodes.Status409Conflict, "ALREADY_PAID", "No se puede reprogramar una reservación pagada.");
        }
        ValidateSchedule(targetDate, targetStart, targetHours);

        if (targetCourtSlug is null)
        {
            throw new DomainException(StatusCodes.Status400BadRequest, "COURT_REQUIRED", "Seleccione una cancha válida para esta reserva antigua.");
        }

        await using var transaction = await dbContext.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        var court = await FindActiveCourtAsync(targetCourtSlug, targetSportSlug);
        await EnsureNoOverlapAsync(court.Id, targetDate, targetStart, targetHours, entity.Id);
        entity.CourtId = court.Id;
        entity.CourtEntity = court;
        entity.LegacySport = court.Sport.Name;
        entity.LegacyCourt = court.Name;
        entity.ReservationDate = targetDate;
        entity.StartTime = targetStart;
        entity.Hours = targetHours;
        entity.HourlyRate = court.HourlyRate;
        entity.TotalAmount = decimal.Round(court.HourlyRate * targetHours, 2);
        entity.UpdatedAtUtc = DateTime.UtcNow;
        await dbContext.SaveChangesAsync();
        await transaction.CommitAsync();
        return ReservationItemDto.FromEntity(entity);
    }

    public async Task<ReservationItemDto> CancelAsync(string id, string userId, string? email, bool isAdmin)
    {
        var entity = await FindReservationAsync(id, tracked: true);
        EnsureOwner(entity, userId, email, isAdmin);
        if (entity.Status == ReservationStatus.Pagada)
        {
            throw new DomainException(StatusCodes.Status409Conflict, "PAID_RESERVATION_LOCKED", "Una reservación pagada no se puede cancelar desde este endpoint.");
        }
        entity.Status = ReservationStatus.Cancelada;
        entity.UpdatedAtUtc = DateTime.UtcNow;
        await dbContext.SaveChangesAsync();
        return ReservationItemDto.FromEntity(entity);
    }

    public async Task DeleteAsync(string id)
    {
        var entity = await FindReservationAsync(id, tracked: true);
        if (await dbContext.PaymentTransactions.AnyAsync(payment => payment.ReservationRequestId == entity.Id))
        {
            throw new DomainException(StatusCodes.Status409Conflict, "RESERVATION_HAS_PAYMENTS", "No se puede eliminar una reservación que tiene intentos de pago registrados.");
        }
        dbContext.ReservationRequests.Remove(entity);
        await dbContext.SaveChangesAsync();
    }

    private IQueryable<ReservationRequest> QueryReservations() => dbContext.ReservationRequests.AsNoTracking()
        .Include(item => item.CourtEntity).ThenInclude(court => court!.Sport)
        .Include(item => item.Payments);

    private async Task<ReservationRequest> FindReservationAsync(string code, bool tracked)
    {
        var query = dbContext.ReservationRequests
            .Include(item => item.CourtEntity).ThenInclude(court => court!.Sport)
            .Include(item => item.Payments).AsQueryable();
        if (!tracked) query = query.AsNoTracking();
        var entity = await query.SingleOrDefaultAsync(item => item.ReservationCode == code);
        return entity ?? throw new DomainException(StatusCodes.Status404NotFound, "RESERVATION_NOT_FOUND", "No se encontró la reservación.");
    }

    private async Task<Court> FindActiveCourtAsync(string courtSlug, string? sportSlug)
    {
        var court = await dbContext.Courts.Include(item => item.Sport)
            .SingleOrDefaultAsync(item => item.Slug == courtSlug);
        if (court is null || !court.IsActive || !court.Sport.IsActive)
        {
            throw new DomainException(StatusCodes.Status400BadRequest, "COURT_INACTIVE", "La cancha no existe o no está disponible.");
        }
        if (sportSlug is not null && !string.Equals(court.Sport.Slug, sportSlug, StringComparison.OrdinalIgnoreCase))
        {
            throw new DomainException(StatusCodes.Status400BadRequest, "COURT_SPORT_MISMATCH", "La cancha no pertenece a la disciplina seleccionada.");
        }
        return court;
    }

    private async Task EnsureNoOverlapAsync(int courtId, DateOnly date, TimeOnly start, int hours, int? exceptId)
    {
        var end = start.AddHours(hours);
        var requests = await dbContext.ReservationRequests
            .Where(item => item.CourtId == courtId && item.ReservationDate == date
                && item.Status != ReservationStatus.Cancelada && item.Id != exceptId)
            .ToListAsync();
        if (requests.Any(item => item.StartTime < end && item.StartTime.AddHours(item.Hours) > start))
        {
            throw new DomainException(StatusCodes.Status409Conflict, "SCHEDULE_CONFLICT", "La cancha ya está reservada en ese horario.");
        }
    }

    private static void ValidateSchedule(DateOnly date, TimeOnly start, int hours)
    {
        if (date < DateOnly.FromDateTime(DateTime.UtcNow))
        {
            throw new DomainException(StatusCodes.Status400BadRequest, "INVALID_RESERVATION_DATE", "La fecha no puede estar en el pasado.");
        }
        if (hours is < 1 or > 4 || start.Minute != 0 || start.Second != 0
            || start < new TimeOnly(7, 0) || start >= new TimeOnly(22, 0)
            || start.AddHours(hours) > new TimeOnly(22, 0))
        {
            throw new DomainException(StatusCodes.Status400BadRequest, "INVALID_RESERVATION_SCHEDULE", "El horario debe iniciar entre 07:00 y 21:00, durar de 1 a 4 horas y finalizar antes o a las 22:00.");
        }
    }

    private static void EnsureOwner(ReservationRequest entity, string userId, string? email, bool isAdmin)
    {
        if (isAdmin || entity.UserId == userId || (email is not null && entity.ContactEmail == email)) return;
        throw new DomainException(StatusCodes.Status404NotFound, "RESERVATION_NOT_FOUND", "No se encontró la reservación.");
    }
}
