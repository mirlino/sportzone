namespace sportzoneAPI.Data.Entities;

public sealed class PaymentTransaction
{
    public int Id { get; set; }
    public string PaymentCode { get; set; } = string.Empty;
    public int ReservationRequestId { get; set; }
    public ReservationRequest Reservation { get; set; } = null!;
    public string? UserId { get; set; }
    public decimal Amount { get; set; }
    public string PaymentMethod { get; set; } = string.Empty;
    public string AccountHolder { get; set; } = string.Empty;
    public string MaskedAccount { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string AuthorizationCode { get; set; } = string.Empty;
    public DateTime ProcessedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? PaidAtUtc { get; set; }
}