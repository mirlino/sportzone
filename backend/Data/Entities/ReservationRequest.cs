using System.ComponentModel.DataAnnotations;

namespace sportzoneAPI.Data.Entities;

public enum ReservationStatus
{
    Pendiente,
    Confirmada,
    Pagada,
    Cancelada
}

public sealed class ReservationRequest
{
    public int Id { get; set; }
    public string? ReservationCode { get; set; }
    public string? UserId { get; set; }
    public ApplicationUser? User { get; set; }
    public int? CourtId { get; set; }
    public Court? CourtEntity { get; set; }

    [MaxLength(120)]
    public string ContactName { get; set; } = string.Empty;

    [MaxLength(30)]
    public string ContactPhone { get; set; } = string.Empty;

    [MaxLength(256)]
    public string? ContactEmail { get; set; }

    public string? LegacySport { get; set; }
    public string? LegacyCourt { get; set; }

    public DateOnly ReservationDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public int Hours { get; set; }
    public decimal HourlyRate { get; set; }
    public decimal TotalAmount { get; set; }
    public ReservationStatus Status { get; set; } = ReservationStatus.Pendiente;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAtUtc { get; set; }

    public ICollection<PaymentTransaction> Payments { get; set; } = [];
}