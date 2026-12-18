using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using sportzoneAPI.Common;
using sportzoneAPI.Data;
using sportzoneAPI.Interfaces;
using sportzoneAPI.Services.Models;

namespace sportzoneAPI.Controllers;

[ApiController]
[Authorize(Roles = Roles.Administrator)]
[Route("api/usuarios")]
[Tags("Usuarios (administración)")]
public sealed class AdminUsersController(IUserService userService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll() => Ok(ApiResponses.Success(await userService.GetAllAsync()));

    [HttpPost]
    public async Task<IActionResult> Create(CreateAdminUserRequest request) =>
        StatusCode(StatusCodes.Status201Created,
            ApiResponses.Success(await userService.CreateAsync(request), "Usuario creado."));

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(string id, UpdateAdminUserRequest request) =>
        Ok(ApiResponses.Success(await userService.UpdateAsync(id, User.FindFirstValue("sub")!, request), "Usuario actualizado."));

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        await userService.DeleteAsync(id, User.FindFirstValue("sub")!);
        return Ok(ApiResponses.Success(new { deletedId = id }, "Usuario eliminado."));
    }
}

[ApiController]
[Authorize(Roles = Roles.Administrator)]
[Route("api/admin/reset-demo")]
public sealed class ResetDemoController(ApplicationDbContext dbContext, IHostEnvironment environment) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Reset()
    {
        if (!environment.IsDevelopment())
        {
            throw new DomainException(StatusCodes.Status404NotFound, "NOT_FOUND", "No se encontró el recurso.");
        }
        await DbInitializer.ResetDemoDataAsync(dbContext);
        return Ok(ApiResponses.Success(new { reset = true }, "Datos de demostración restaurados."));
    }
}