using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using sportzoneAPI.Common;
using sportzoneAPI.Data;
using sportzoneAPI.Data.Entities;

namespace sportzoneAPI.Controllers;

[ApiController]
[Authorize(Roles = Roles.Administrator)]
[Route("api/roles")]
public sealed class RolesController(
    RoleManager<IdentityRole> roleManager,
    UserManager<ApplicationUser> userManager) : ControllerBase
{
    [HttpGet]
    public IActionResult GetRoles() => Ok(ApiResponses.Success(roleManager.Roles.Select(role => role.Name)));

    [HttpPut("users/{userId}/roles")]
    public async Task<IActionResult> SetUserRoles(string userId, SetUserRolesRequest request)
    {
        var user = await userManager.FindByIdAsync(userId);
        if (user is null)
        {
            return NotFound(ApiResponses.Error(StatusCodes.Status404NotFound, "USER_NOT_FOUND", "No se encontró el usuario."));
        }

        var requestedRoles = request.Roles.Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        if (requestedRoles.Any(role => !Roles.All.Contains(role, StringComparer.OrdinalIgnoreCase)))
        {
            return BadRequest(ApiResponses.Error(StatusCodes.Status400BadRequest, "INVALID_ROLE", "Roles permitidos: Admin, Operador y Cliente."));
        }

        var currentRoles = await userManager.GetRolesAsync(user);
        var removedRoles = currentRoles.Except(requestedRoles, StringComparer.OrdinalIgnoreCase).ToArray();
        if (removedRoles.Contains(Roles.Administrator, StringComparer.OrdinalIgnoreCase)
            && currentRoles.Contains(Roles.Administrator, StringComparer.OrdinalIgnoreCase)
            && !requestedRoles.Contains(Roles.Administrator, StringComparer.OrdinalIgnoreCase)
            && (await userManager.GetUsersInRoleAsync(Roles.Administrator)).Count <= 1)
        {
            return Conflict(ApiResponses.Error(StatusCodes.Status409Conflict, "LAST_ADMIN_REQUIRED", "No se puede quitar el rol del único administrador."));
        }

        var removeResult = await userManager.RemoveFromRolesAsync(user, removedRoles);
        if (!removeResult.Succeeded)
        {
            return BadRequest(ApiResponses.Error(StatusCodes.Status400BadRequest, "ROLE_UPDATE_FAILED", string.Join(" ", removeResult.Errors.Select(error => error.Description))));
        }

        var addedRoles = requestedRoles.Except(currentRoles, StringComparer.OrdinalIgnoreCase).ToArray();
        var addResult = await userManager.AddToRolesAsync(user, addedRoles);
        if (!addResult.Succeeded)
        {
            return BadRequest(ApiResponses.Error(StatusCodes.Status400BadRequest, "ROLE_UPDATE_FAILED", string.Join(" ", addResult.Errors.Select(error => error.Description))));
        }

        return Ok(ApiResponses.Success(new { userId = user.Id, roles = await userManager.GetRolesAsync(user) }));
    }
}

public sealed class SetUserRolesRequest
{
    [Required]
    public string[] Roles { get; init; } = [];
}