using System.ComponentModel.DataAnnotations;

namespace sportzoneAPI.Services.Models;

public sealed class RegisterRequest
{
    [Required, StringLength(120, MinimumLength = 2)]
    public string Nombre { get; init; } = string.Empty;

    [Required, EmailAddress, StringLength(256)]
    public string Email { get; init; } = string.Empty;

    [Required, Phone, StringLength(30)]
    public string Telefono { get; init; } = string.Empty;

    [Required, StringLength(100, MinimumLength = 8)]
    public string Password { get; init; } = string.Empty;
}

public sealed class LoginRequest
{
    [Required, EmailAddress, StringLength(256)]
    public string Email { get; init; } = string.Empty;

    [Required]
    public string Password { get; init; } = string.Empty;
}

public sealed class RefreshRequest
{
    [Required]
    public string RefreshToken { get; init; } = string.Empty;
}

public sealed class UpdateProfileRequest
{
    [Required, StringLength(120, MinimumLength = 2)]
    public string Nombre { get; init; } = string.Empty;

    [Required, Phone, StringLength(30)]
    public string Telefono { get; init; } = string.Empty;
}

public sealed record AuthTokens(string AccessToken, string RefreshToken, long ExpiresAt);
public sealed record UserSessionDto(string Id, string Nombre, string Email, string Telefono, string Rol, bool Activo, DateTime CreadoEn);
public sealed record AuthSessionResponse(UserSessionDto Usuario, AuthTokens Tokens);
