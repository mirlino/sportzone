using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using sportzoneAPI.Common;
using sportzoneAPI.Data;
using sportzoneAPI.Interfaces;
using sportzoneAPI.Services.Models;

namespace sportzoneAPI.Controllers;

[ApiController]
[Tags("Reservaciones")]
[Route("api/reservas")]
[Route("api/solicitudes")]
public sealed class ReservationsController(IReservationService reservationService) : ControllerBase
{
    private string UserId => User.FindFirstValue("sub") ?? string.Empty;
    private string? Email => User.FindFirstValue("email") ?? User.FindFirstValue(ClaimTypes.Email);

    [HttpPost]
    [AllowAnonymous]
    [EndpointSummary("Crea una reservación pública o asociada al usuario autenticado.")]
    public async Task<IActionResult> Create(CreateReservationDto request) =>
        StatusCode(StatusCodes.Status201Created,
            ApiResponses.Success(await reservationService.CreateAsync(User.Identity?.IsAuthenticated == true ? UserId : null, request), "Reservación creada."));

    [HttpGet("mias")]
    [Authorize]
    [EndpointSummary("Lista las reservaciones vinculadas a la cuenta actual.")]
    public async Task<IActionResult> GetMine() =>
        Ok(ApiResponses.Success(await reservationService.GetMineAsync(UserId, Email)));

    [HttpGet]
    [Authorize(Roles = Roles.Administrator + "," + Roles.Operator)]
    [EndpointSummary("Lista todas las reservaciones para administración.")]
    public async Task<IActionResult> GetAll() =>
        Ok(ApiResponses.Success(await reservationService.GetAllAsync()));

    [HttpPut("{id}")]
    [Authorize]
    [EndpointSummary("Edita los datos de una reservación propia o administrativa.")]
    public async Task<IActionResult> Update(string id, UpdateReservationDto request) =>
        Ok(ApiResponses.Success(
            await reservationService.UpdateAsync(id, UserId, Email, User.IsInRole(Roles.Administrator), request),
            "Reservación actualizada."));

    [HttpPatch("{id}/cancelar")]
    [Authorize]
    [EndpointSummary("Cancela una reservación propia o administrativamente.")]
    public async Task<IActionResult> Cancel(string id) =>
        Ok(ApiResponses.Success(
            await reservationService.CancelAsync(id, UserId, Email, User.IsInRole(Roles.Administrator)),
            "Reserva cancelada."));

    [HttpDelete("{id}")]
    [Authorize(Roles = Roles.Administrator)]
    [EndpointSummary("Elimina físicamente una reservación sin pagos registrados.")]
    public async Task<IActionResult> Delete(string id)
    {
        await reservationService.DeleteAsync(id);
        return Ok(ApiResponses.Success(new { deletedId = id }, "Reservación eliminada."));
    }
}