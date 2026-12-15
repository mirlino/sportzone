namespace sportzoneAPI.Data.Entities;

public sealed class Court
{
    public int Id { get; set; }
    public int SportId { get; set; }
    public Sport Sport { get; set; } = null!;
    public string Slug { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public decimal HourlyRate { get; set; }
    public bool IsActive { get; set; } = true;
    public string Description { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
    public ICollection<ReservationRequest> Reservations { get; set; } = [];
}