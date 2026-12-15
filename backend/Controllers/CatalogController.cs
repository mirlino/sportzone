using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using sportzoneAPI.Common;
using sportzoneAPI.Data;
using sportzoneAPI.Interfaces;
using sportzoneAPI.Services.Models;

namespace sportzoneAPI.Controllers;

[ApiController]
[Route("api")]
[Tags("Catálogo y canchas")]
public sealed class CatalogController(ICatalogService catalogService) : ControllerBase
{
    [HttpGet("disciplinas")]
    [AllowAnonymous]
    [EndpointSummary("Lista las disciplinas deportivas activas.")]
    public async Task<IActionResult> GetSports() =>
        Ok(ApiResponses.Success(await catalogService.GetSportsAsync()));

    [HttpGet("canchas")]
    [AllowAnonymous]
    [EndpointSummary("Consulta las canchas y tarifas por hora.")]
    public async Task<IActionResult> GetCourts() =>
        Ok(ApiResponses.Success(await catalogService.GetCourtsAsync(User.IsInRole(Roles.Administrator))));

    [HttpPost("canchas")]
    [Authorize(Roles = Roles.Administrator)]
    [EndpointSummary("Crea una cancha y su tarifa horaria.")]
    public async Task<IActionResult> CreateCourt(CreateCourtRequest request) =>
        StatusCode(StatusCodes.Status201Created,
            ApiResponses.Success(await catalogService.CreateCourtAsync(request), "Cancha registrada."));

    [HttpPut("canchas/{id}")]
    [Authorize(Roles = Roles.Administrator)]
    [EndpointSummary("Actualiza la cancha o su tarifa.")]
    public async Task<IActionResult> UpdateCourt(string id, UpdateCourtRequest request) =>
        Ok(ApiResponses.Success(await catalogService.UpdateCourtAsync(id, request), "Tarifa actualizada."));

    [HttpDelete("canchas/{id}")]
    [Authorize(Roles = Roles.Administrator)]
    [EndpointSummary("Elimina o archiva una cancha según su historial de reservas.")]
    public async Task<IActionResult> DeleteCourt(string id)
    {
        await catalogService.DeleteCourtAsync(id);
        return Ok(ApiResponses.Success(new { deletedId = id }, "Cancha eliminada o archivada."));
    }
}