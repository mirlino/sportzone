using System.ComponentModel.DataAnnotations;

namespace sportzoneAPI.Services.Models;

public sealed class ProcessPaymentRequest
{
    [Required, StringLength(20)]
    public string ReservaId { get; init; } = string.Empty;

    [Required, RegularExpression("^(tarjeta|transferencia)$")]
    public string Metodo { get; init; } = string.Empty;

    [Required, StringLength(120, MinimumLength = 2)]
    public string Titular { get; init; } = string.Empty;

    [RegularExpression("^\\d{16}$")]
    public string? NumeroTarjeta { get; init; }

    [RegularExpression("^(0[1-9]|1[0-2])/[0-9]{2}$")]
    public string? Vencimiento { get; init; }

    [RegularExpression("^\\d{3,4}$")]
    public string? Cvv { get; init; }

    [StringLength(80)]
    public string? NumeroReferenciaBanco { get; init; }

    public bool SimularFallo { get; init; }
}

public sealed record PaymentTransactionDto(
    string Id,
    string ReservaId,
    string? UsuarioId,
    decimal Monto,
    string Metodo,
    string Titular,
    string MascaraCuenta,
    string Estado,
    string CodigoAutorizacion,
    DateTime FechaPago);

public sealed record PaymentResult(PaymentTransactionDto Transaction, bool Approved);