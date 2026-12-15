using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using sportzoneAPI.Common;
using sportzoneAPI.Data;
using sportzoneAPI.Data.Entities;
using sportzoneAPI.Interfaces;
using sportzoneAPI.Services.Models;

namespace sportzoneAPI.Services;

public sealed class PaymentService(ApplicationDbContext dbContext) : IPaymentService
{
    public async Task<IReadOnlyList<PaymentTransactionDto>> GetPaymentsAsync(string? userId, string? email, bool isAdmin)
    {
        var query = dbContext.PaymentTransactions.AsNoTracking()
            .Include(payment => payment.Reservation)
            .AsQueryable();
        if (!isAdmin)
        {
            query = query.Where(payment => (userId != null && payment.UserId == userId)
                || (email != null && payment.Reservation.ContactEmail == email));
        }

        var payments = await query.OrderByDescending(payment => payment.ProcessedAtUtc).ToListAsync();
        return payments.Select(Map).ToArray();
    }

    public async Task<PaymentResult> ProcessAsync(string? userId, ProcessPaymentRequest request)
    {
        ValidateRequest(request);
        await using var transaction = await dbContext.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var reservation = await dbContext.ReservationRequests
            .Include(item => item.CourtEntity)
            .SingleOrDefaultAsync(item => item.ReservationCode == request.ReservaId);
        if (reservation is null)
        {
            throw new DomainException(StatusCodes.Status404NotFound, "RESERVATION_NOT_FOUND", "No se encontró la reservación.");
        }
        if (reservation.UserId is not null && reservation.UserId != userId)
        {
            throw new DomainException(StatusCodes.Status404NotFound, "RESERVATION_NOT_FOUND", "No se encontró la reservación.");
        }
        if (reservation.Status == ReservationStatus.Pagada)
        {
            throw new DomainException(StatusCodes.Status409Conflict, "ALREADY_PAID", "La reservación ya fue pagada.");
        }
        if (reservation.Status is ReservationStatus.Cancelada)
        {
            throw new DomainException(StatusCodes.Status409Conflict, "RESERVATION_CANCELLED", "No se puede pagar una reservación cancelada.");
        }

        var now = DateTime.UtcNow;
        var approved = !request.SimularFallo
            && !(request.Metodo == "tarjeta" && request.NumeroTarjeta!.EndsWith("0000", StringComparison.Ordinal));
        var payment = new PaymentTransaction
        {
            PaymentCode = await GeneratePaymentCodeAsync(),
            ReservationRequestId = reservation.Id,
            UserId = userId ?? reservation.UserId,
            Amount = reservation.TotalAmount,
            PaymentMethod = request.Metodo,
            AccountHolder = request.Titular.Trim(),
            MaskedAccount = request.Metodo == "tarjeta"
                ? $"•••• {request.NumeroTarjeta![^4..]}"
                : $"REF-{request.NumeroReferenciaBanco![^Math.Min(8, request.NumeroReferenciaBanco.Length)..]}",
            Status = approved ? "Aprobado" : "Rechazado",
            AuthorizationCode = approved ? $"AUTH-{Guid.NewGuid():N}"[..13].ToUpperInvariant() : "DECLINED-05",
            ProcessedAtUtc = now,
            PaidAtUtc = approved ? now : null
        };

        dbContext.PaymentTransactions.Add(payment);
        if (approved)
        {
            reservation.Status = ReservationStatus.Pagada;
            reservation.UpdatedAtUtc = now;
        }
        await dbContext.SaveChangesAsync();
        await transaction.CommitAsync();
        payment.Reservation = reservation;
        return new PaymentResult(Map(payment), approved);
    }

    private static void ValidateRequest(ProcessPaymentRequest request)
    {
        if (request.Metodo == "tarjeta")
        {
            if (request.NumeroTarjeta is null || request.NumeroTarjeta.Length != 16 || !request.NumeroTarjeta.All(char.IsDigit)
                || request.Cvv is null || request.Cvv.Length is < 3 or > 4 || !request.Cvv.All(char.IsDigit)
                || !DateOnly.TryParseExact($"01/{request.Vencimiento}", "dd/MM/yy", out var expires)
                || expires < new DateOnly(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1))
            {
                throw new DomainException(StatusCodes.Status400BadRequest, "INVALID_PAYMENT_DETAILS", "Los datos de la tarjeta no son válidos o están vencidos.");
            }
        }
        else if (string.IsNullOrWhiteSpace(request.NumeroReferenciaBanco))
        {
            throw new DomainException(StatusCodes.Status400BadRequest, "INVALID_PAYMENT_DETAILS", "Indique la referencia de la transferencia.");
        }
    }

    private async Task<string> GeneratePaymentCodeAsync()
    {
        for (var attempt = 0; attempt < 5; attempt++)
        {
            var code = $"PAY-{RandomNumberGenerator.GetInt32(0, 1_000_000):D6}";
            if (!await dbContext.PaymentTransactions.AnyAsync(payment => payment.PaymentCode == code))
            {
                return code;
            }
        }
        throw new DomainException(StatusCodes.Status503ServiceUnavailable, "PAYMENT_CODE_UNAVAILABLE", "No se pudo generar la referencia de pago. Intente nuevamente.");
    }

    private static PaymentTransactionDto Map(PaymentTransaction payment) => new(
        payment.PaymentCode,
        payment.Reservation.ReservationCode ?? $"SZ-{payment.ReservationRequestId + 1000}",
        payment.UserId,
        payment.Amount,
        payment.PaymentMethod,
        payment.AccountHolder,
        payment.MaskedAccount,
        payment.Status,
        payment.AuthorizationCode,
        payment.ProcessedAtUtc);
}