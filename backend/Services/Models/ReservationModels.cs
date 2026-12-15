using System.ComponentModel.DataAnnotations;
using sportzoneAPI.Data.Entities;

namespace sportzoneAPI.Services.Models;

public sealed class CreateReservationDto
{
    [Required, StringLength(120, MinimumLength = 2)]
    public string NombreCliente { get; init; } = string.Empty;

    [Required, Phone, StringLength(30)]
    public string TelefonoCliente { get; init; } = string.Empty;

    [EmailAddress, StringLength(256)]
    public string? EmailCliente { get; init; }

    [Required, StringLength(80)]
    public string DisciplinaId { get; init; } = string.Empty;

    [Required, StringLength(100)]
    public string CanchaId { get; init; } = string.Empty;

    public DateOnly Fecha { get; init; }
    public TimeOnly HoraInicio { get; init; }

    [Range(1, 4)]
    public int CantidadHoras { get; init; }
}

public sealed class UpdateReservationDto
{
    [StringLength(120, MinimumLength = 2)]
    public string? NombreCliente { get; init; }

    [Phone, StringLength(30)]
    public string? TelefonoCliente { get; init; }

    [EmailAddress, StringLength(256)]
    public string? EmailCliente { get; init; }

    [StringLength(80)]
    public string? DisciplinaId { get; init; }

    [StringLength(100)]
    public string? CanchaId { get; init; }

    public DateOnly? Fecha { get; init; }
    public TimeOnly? HoraInicio { get; init; }

    [Range(1, 4)]
    public int? CantidadHoras { get; init; }

    public string? Estado { get; init; }
}

public sealed record ReservationItemDto(
    string Id,
    string? UsuarioId,
    string NombreCliente,
    string TelefonoCliente,
    string? EmailCliente,
    string DisciplinaId,
    string DisciplinaNombre,
    string CanchaId,
    string CanchaNombre,
    DateOnly Fecha,
    string HoraInicio,
    int CantidadHoras,
    string HorarioTexto,
    decimal PrecioHora,
    decimal MontoTotal,
    string Estado,
    string? ReferenciaPago,
    DateTime CreadaEn)
{
    public static ReservationItemDto FromEntity(ReservationRequest request)
    {
        var court = request.CourtEntity;
        var start = request.StartTime;
        var end = start.AddHours(request.Hours);
        var sportSlug = court?.Sport?.Slug ?? string.Empty;
        var sportName = court?.Sport?.Name ?? request.LegacySport ?? string.Empty;
        var courtSlug = court?.Slug ?? string.Empty;
        var courtName = court?.Name ?? request.LegacyCourt ?? string.Empty;

        return new ReservationItemDto(
            request.ReservationCode ?? $"SZ-{request.Id + 1000}",
            request.UserId,
            request.ContactName,
            request.ContactPhone,
            request.ContactEmail,
            sportSlug,
            sportName,
            courtSlug,
            courtName,
            request.ReservationDate,
            start.ToString("HH:mm"),
            request.Hours,
            $"{FormatTime(start)} a {FormatTime(end)}",
            request.HourlyRate,
            request.TotalAmount,
            request.Status.ToString(),
            request.Payments.FirstOrDefault(payment => payment.Status == "Aprobado")?.PaymentCode,
            request.CreatedAtUtc);
    }

    private static string FormatTime(TimeOnly time) =>
        $"{(time.Hour % 12 == 0 ? 12 : time.Hour % 12)}:{time.Minute:00} {(time.Hour < 12 ? "a. m." : "p. m.")}";
}