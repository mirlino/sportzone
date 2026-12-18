using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using sportzoneAPI.Common;
using sportzoneAPI.Data;
using sportzoneAPI.Data.Entities;
using sportzoneAPI.Interfaces;
using sportzoneAPI.Services.Models;

namespace sportzoneAPI.Services;

public sealed class UserService(UserManager<ApplicationUser> userManager) : IUserService
{
    public async Task<IReadOnlyList<UserSessionDto>> GetAllAsync()
    {
        var users = await userManager.Users.OrderBy(user => user.Email).ToListAsync();
        var result = new List<UserSessionDto>(users.Count);
        foreach (var user in users)
        {
            result.Add(await MapAsync(user));
        }
        return result;
    }

    public async Task<UserSessionDto> CreateAsync(CreateAdminUserRequest request)
    {
        var role = ToIdentityRole(request.Rol);
        var user = new ApplicationUser
        {
            UserName = request.Email.Trim(),
            Email = request.Email.Trim(),
            FullName = request.Nombre.Trim(),
            PhoneNumber = request.Telefono.Trim(),
            IsActive = request.Activo
        };
        var result = await userManager.CreateAsync(user, request.Password);
        EnsureSucceeded(result, "USER_CREATE_FAILED");
        var roleResult = await userManager.AddToRoleAsync(user, role);
        EnsureSucceeded(roleResult, "ROLE_ASSIGNMENT_FAILED");
        return await MapAsync(user);
    }

    public async Task<UserSessionDto> UpdateAsync(string id, string currentAdminId, UpdateAdminUserRequest request)
    {
        var user = await FindUserAsync(id);
        var currentRoles = await userManager.GetRolesAsync(user);
        var currentIsAdmin = currentRoles.Contains(Roles.Administrator, StringComparer.OrdinalIgnoreCase);
        var requestedRole = request.Rol is null ? null : ToIdentityRole(request.Rol);
        var removesAdmin = currentIsAdmin && requestedRole is not null && requestedRole != Roles.Administrator;

        if (id == currentAdminId && (request.Activo == false || removesAdmin))
        {
            throw new DomainException(StatusCodes.Status409Conflict, "CANNOT_DISABLE_CURRENT_ADMIN", "No puede desactivar ni quitar el rol del administrador actual.");
        }
        if (removesAdmin && (await userManager.GetUsersInRoleAsync(Roles.Administrator)).Count <= 1)
        {
            throw new DomainException(StatusCodes.Status409Conflict, "LAST_ADMIN_REQUIRED", "No se puede quitar el rol al único administrador.");
        }

        if (request.Nombre is not null) user.FullName = request.Nombre.Trim();
        if (request.Telefono is not null) user.PhoneNumber = request.Telefono.Trim();
        if (request.Activo.HasValue) user.IsActive = request.Activo.Value;
        if (request.Email is not null)
        {
            var email = request.Email.Trim();
            EnsureSucceeded(await userManager.SetUserNameAsync(user, email), "EMAIL_UPDATE_FAILED");
            EnsureSucceeded(await userManager.SetEmailAsync(user, email), "EMAIL_UPDATE_FAILED");
        }
        EnsureSucceeded(await userManager.UpdateAsync(user), "USER_UPDATE_FAILED");

        if (requestedRole is not null && !currentRoles.Contains(requestedRole, StringComparer.OrdinalIgnoreCase))
        {
            EnsureSucceeded(await userManager.RemoveFromRolesAsync(user, currentRoles), "ROLE_UPDATE_FAILED");
            EnsureSucceeded(await userManager.AddToRoleAsync(user, requestedRole), "ROLE_UPDATE_FAILED");
        }

        if (!string.IsNullOrWhiteSpace(request.Password))
        {
            var resetToken = await userManager.GeneratePasswordResetTokenAsync(user);
            EnsureSucceeded(await userManager.ResetPasswordAsync(user, resetToken, request.Password), "PASSWORD_UPDATE_FAILED");
        }
        return await MapAsync(user);
    }

    public async Task DeleteAsync(string id, string currentAdminId)
    {
        if (id == currentAdminId)
        {
            throw new DomainException(StatusCodes.Status409Conflict, "CANNOT_DELETE_CURRENT_ADMIN", "No puede eliminar la cuenta administradora con la que inició sesión.");
        }
        var user = await FindUserAsync(id);
        if (await userManager.IsInRoleAsync(user, Roles.Administrator)
            && (await userManager.GetUsersInRoleAsync(Roles.Administrator)).Count <= 1)
        {
            throw new DomainException(StatusCodes.Status409Conflict, "LAST_ADMIN_REQUIRED", "No se puede eliminar al único administrador.");
        }
        EnsureSucceeded(await userManager.DeleteAsync(user), "USER_DELETE_FAILED");
    }

    private async Task<ApplicationUser> FindUserAsync(string id) =>
        await userManager.FindByIdAsync(id)
        ?? throw new DomainException(StatusCodes.Status404NotFound, "USER_NOT_FOUND", "No se encontró el usuario.");

    private async Task<UserSessionDto> MapAsync(ApplicationUser user)
    {
        var roles = await userManager.GetRolesAsync(user);
        return new UserSessionDto(
            user.Id,
            user.FullName,
            user.Email ?? string.Empty,
            user.PhoneNumber ?? string.Empty,
            roles.Contains(Roles.Administrator) || roles.Contains(Roles.Operator) ? "admin" : "cliente",
            user.IsActive,
            user.CreatedAtUtc);
    }

    private static string ToIdentityRole(string role) => role switch
    {
        "admin" => Roles.Administrator,
        "cliente" => Roles.Customer,
        _ => throw new DomainException(StatusCodes.Status400BadRequest, "INVALID_ROLE", "Los roles disponibles son admin y cliente.")
    };

    private static void EnsureSucceeded(IdentityResult result, string code)
    {
        if (!result.Succeeded)
        {
            throw new DomainException(StatusCodes.Status400BadRequest, code,
                string.Join(" ", result.Errors.Select(error => error.Description)));
        }
    }
}