using sportzoneAPI.Services.Models;

namespace sportzoneAPI.Interfaces;

public interface IPaymentService
{
    Task<IReadOnlyList<PaymentTransactionDto>> GetPaymentsAsync(string? userId, string? email, bool isAdmin);
    Task<PaymentResult> ProcessAsync(string? userId, ProcessPaymentRequest request);
}