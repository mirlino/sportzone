using System.ComponentModel.DataAnnotations;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using sportzoneAPI.Common;
using sportzoneAPI.Data;
using sportzoneAPI.Data.Entities;

namespace sportzoneAPI.Controllers;

[ApiController]
[Route("api/dev/admin-bootstrap")]
[Tags("Bootstrap de administración (Development)")]
public sealed class AdminBootstrapController(
    UserManager<ApplicationUser> userManager,
    IConfiguration configuration,
    IHostEnvironment environment) : ControllerBase
{
    [HttpPost]
    [EndpointSummary("Asigna el rol de administrador a un usuario existente en Development.")]
    public async Task<IActionResult> Promote(PromoteAdminRequest request,
        [FromHeader(Name = "X-Admin-Bootstrap-Key")] string? bootstrapKey)
    {
        if (!environment.IsDevelopment())
        {
            return NotFound();
        }

        var expectedKey = configuration["AdminBootstrap:Key"];
        if (string.IsNullOrWhiteSpace(expectedKey) || string.IsNullOrEmpty(bootstrapKey) ||
            !CryptographicOperations.FixedTimeEquals(
                Encoding.UTF8.GetBytes(bootstrapKey),
                Encoding.UTF8.GetBytes(expectedKey)))
        {
            throw new DomainException(
                StatusCodes.Status401Unauthorized,
                "INVALID_BOOTSTRAP_KEY",
                "Clave de bootstrap inválida.");
        }

        var user = await userManager.FindByEmailAsync(request.Email.Trim());
        if (user is null)
        {
            throw new DomainException(
                StatusCodes.Status404NotFound,
                "USER_NOT_FOUND",
                "No existe un usuario con ese correo.");
        }

        if (!await userManager.IsInRoleAsync(user, Roles.Administrator))
        {
            var result = await userManager.AddToRoleAsync(user, Roles.Administrator);
            if (!result.Succeeded)
            {
                throw new DomainException(
                    StatusCodes.Status500InternalServerError,
                    "ROLE_ASSIGNMENT_FAILED",
                    string.Join(" ", result.Errors.Select(error => error.Description)));
            }
        }

        return Ok(ApiResponses.Success(
            new { user.Email, role = Roles.Administrator },
            "Rol de administrador aplicado."));
    }
}

public sealed class PromoteAdminRequest
{
    [Required, EmailAddress]
    public string Email { get; init; } = "";
}