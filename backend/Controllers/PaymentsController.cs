using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using sportzoneAPI.Common;
using sportzoneAPI.Data;
using sportzoneAPI.Interfaces;
using sportzoneAPI.Services.Models;

namespace sportzoneAPI.Controllers;

[ApiController]
[Route("api/pagos")]
[Tags("Pagos")]
public sealed class PaymentsController(IPaymentService paymentService) : ControllerBase
{
    [HttpGet]
    [Authorize]
    [EndpointSummary("Lista los comprobantes visibles para el usuario autenticado.")]
    public async Task<IActionResult> GetPayments()
    {
        var userId = User.FindFirstValue("sub");
        var email = User.FindFirstValue("email") ?? User.FindFirstValue(ClaimTypes.Email);
        var isAdmin = User.IsInRole(Roles.Administrator);
        return Ok(ApiResponses.Success(await paymentService.GetPaymentsAsync(userId, email, isAdmin)));
    }

    [HttpPost("procesar")]
    [AllowAnonymous]
    [EndpointSummary("Procesa un pago de prueba sin almacenar datos sensibles de tarjeta.")]
    public async Task<IActionResult> Process(ProcessPaymentRequest request)
    {
        var result = await paymentService.ProcessAsync(User.FindFirstValue("sub"), request);
        if (!result.Approved)
        {
            return StatusCode(StatusCodes.Status402PaymentRequired,
                ApiResponses.Error(StatusCodes.Status402PaymentRequired, "PAYMENT_DECLINED", "El medio de pago fue rechazado."));
        }

        return Ok(ApiResponses.Success(result.Transaction, "Pago aprobado."));
    }
}