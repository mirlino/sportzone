using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using sportzoneAPI.Common;
using sportzoneAPI.Data;
using sportzoneAPI.Data.Entities;
using sportzoneAPI.Interfaces;
using sportzoneAPI.Services.Models;

namespace sportzoneAPI.Services;

public sealed class AuthService(
    UserManager<ApplicationUser> userManager,
    SignInManager<ApplicationUser> signInManager,
    ApplicationDbContext dbContext,
    JwtTokenSettings tokenSettings) : IAuthService
{
    private static readonly TimeSpan RefreshTokenLifetime = TimeSpan.FromDays(14);

    public async Task<AuthSessionResponse> RegisterAsync(RegisterRequest request)
    {
        var user = new ApplicationUser
        {
            UserName = request.Email.Trim(),
            Email = request.Email.Trim(),
            FullName = request.Nombre.Trim(),
            PhoneNumber = request.Telefono.Trim()
        };

        var result = await userManager.CreateAsync(user, request.Password);
        if (!result.Succeeded)
        {
            throw new DomainException(StatusCodes.Status400BadRequest, "VALIDATION_ERROR",
                string.Join(" ", result.Errors.Select(error => error.Description)));
        }

        var roleResult = await userManager.AddToRoleAsync(user, Roles.Customer);
        if (!roleResult.Succeeded)
        {
            await userManager.DeleteAsync(user);
            throw new DomainException(StatusCodes.Status400BadRequest, "ROLE_ASSIGNMENT_FAILED",
                string.Join(" ", roleResult.Errors.Select(error => error.Description)));
        }

        return await CreateSessionAsync(user);
    }

    public async Task<AuthSessionResponse> LoginAsync(LoginRequest request)
    {
        var user = await userManager.FindByEmailAsync(request.Email);
        if (user is null || !(await signInManager.CheckPasswordSignInAsync(user, request.Password, lockoutOnFailure: true)).Succeeded)
        {
            throw new DomainException(StatusCodes.Status401Unauthorized, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos.");
        }
        if (!user.IsActive)
        {
            throw new DomainException(StatusCodes.Status403Forbidden, "USER_DISABLED", "La cuenta está desactivada.");
        }

        if ((await userManager.GetRolesAsync(user)).Count == 0)
        {
            var roleResult = await userManager.AddToRoleAsync(user, Roles.Customer);
            if (!roleResult.Succeeded)
            {
                throw new DomainException(StatusCodes.Status500InternalServerError, "ROLE_ASSIGNMENT_FAILED",
                    string.Join(" ", roleResult.Errors.Select(error => error.Description)));
            }
        }

        return await CreateSessionAsync(user);
    }

    public async Task<AuthTokens> RefreshAsync(RefreshRequest request)
    {
        var now = DateTime.UtcNow;
        var tokenHash = HashToken(request.RefreshToken);
        await using var transaction = await dbContext.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var storedToken = await dbContext.RefreshTokens.Include(token => token.User)
            .SingleOrDefaultAsync(token => token.TokenHash == tokenHash);

        if (storedToken is null || storedToken.RevokedAtUtc is not null || storedToken.ExpiresAtUtc <= now)
        {
            throw new DomainException(StatusCodes.Status401Unauthorized, "INVALID_REFRESH_TOKEN", "El refresh token no es válido o expiró.");
        }
        if (!storedToken.User.IsActive)
        {
            throw new DomainException(StatusCodes.Status403Forbidden, "USER_DISABLED", "La cuenta está desactivada.");
        }

        storedToken.RevokedAtUtc = now;
        var tokens = await IssueTokensAsync(storedToken.User, now);
        storedToken.ReplacedByTokenHash = HashToken(tokens.RefreshToken);
        await dbContext.SaveChangesAsync();
        await transaction.CommitAsync();
        return tokens;
    }

    public async Task LogoutAsync(string userId)
    {
        var now = DateTime.UtcNow;
        var activeTokens = await dbContext.RefreshTokens
            .Where(token => token.UserId == userId && token.RevokedAtUtc == null)
            .ToListAsync();
        foreach (var token in activeTokens)
        {
            token.RevokedAtUtc = now;
        }
        await dbContext.SaveChangesAsync();
    }

    public async Task<UserSessionDto> GetProfileAsync(string userId) => await MapUserAsync(await FindUserAsync(userId));

    public async Task<UserSessionDto> UpdateProfileAsync(string userId, UpdateProfileRequest request)
    {
        var user = await FindUserAsync(userId);
        user.FullName = request.Nombre.Trim();
        user.PhoneNumber = request.Telefono.Trim();
        var result = await userManager.UpdateAsync(user);
        EnsureSucceeded(result, "PROFILE_UPDATE_FAILED");
        return await MapUserAsync(user);
    }

    private async Task<AuthSessionResponse> CreateSessionAsync(ApplicationUser user) =>
        new(await MapUserAsync(user), await IssueTokensAsync(user, DateTime.UtcNow));

    private async Task<AuthTokens> IssueTokensAsync(ApplicationUser user, DateTime now)
    {
        var expiresAt = now.AddMinutes(tokenSettings.ExpirationMinutes);
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id),
            new(JwtRegisteredClaimNames.Email, user.Email!),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new(JwtRegisteredClaimNames.Iat, new DateTimeOffset(now).ToUnixTimeSeconds().ToString(), ClaimValueTypes.Integer64),
            new("nombre", user.FullName),
            new("type", "access")
        };
        var roles = await userManager.GetRolesAsync(user);
        claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));
        claims.Add(new Claim("rol", ToFrontendRole(roles)));

        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(tokenSettings.SigningKey),
            SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            tokenSettings.Issuer,
            tokenSettings.Audience,
            claims,
            now,
            expiresAt,
            credentials);
        var rawRefreshToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64))
            .TrimEnd('=').Replace('+', '-').Replace('/', '_');

        dbContext.RefreshTokens.Add(new RefreshToken
        {
            UserId = user.Id,
            TokenHash = HashToken(rawRefreshToken),
            CreatedAtUtc = now,
            ExpiresAtUtc = now.Add(RefreshTokenLifetime)
        });
        await dbContext.SaveChangesAsync();

        return new AuthTokens(
            new JwtSecurityTokenHandler().WriteToken(token),
            rawRefreshToken,
            new DateTimeOffset(expiresAt).ToUnixTimeMilliseconds());
    }

    private async Task<ApplicationUser> FindUserAsync(string userId) =>
        await userManager.FindByIdAsync(userId)
        ?? throw new DomainException(StatusCodes.Status404NotFound, "USER_NOT_FOUND", "No se encontró el usuario.");

    private async Task<UserSessionDto> MapUserAsync(ApplicationUser user)
    {
        var roles = await userManager.GetRolesAsync(user);
        return new UserSessionDto(
            user.Id,
            user.FullName,
            user.Email ?? string.Empty,
            user.PhoneNumber ?? string.Empty,
            ToFrontendRole(roles),
            user.IsActive,
            user.CreatedAtUtc);
    }

    private static string ToFrontendRole(IList<string> roles) =>
        roles.Contains(Roles.Administrator, StringComparer.OrdinalIgnoreCase)
        || roles.Contains(Roles.Operator, StringComparer.OrdinalIgnoreCase)
            ? "admin"
            : "cliente";

    private static string HashToken(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    private static void EnsureSucceeded(IdentityResult result, string code)
    {
        if (!result.Succeeded)
        {
            throw new DomainException(StatusCodes.Status400BadRequest, code,
                string.Join(" ", result.Errors.Select(error => error.Description)));
        }
    }
}