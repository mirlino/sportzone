using System.ComponentModel.DataAnnotations;

namespace sportzoneAPI.Services.Models;

public sealed class CreateAdminUserRequest
{
    [Required, StringLength(120, MinimumLength = 2)]
    public string Nombre { get; init; } = string.Empty;

    [Required, EmailAddress, StringLength(256)]
    public string Email { get; init; } = string.Empty;

    [Required, Phone, StringLength(30)]
    public string Telefono { get; init; } = string.Empty;

    [Required, RegularExpression("^(admin|cliente)$")]
    public string Rol { get; init; } = "cliente";

    public bool Activo { get; init; } = true;

    [Required, StringLength(100, MinimumLength = 8)]
    public string Password { get; init; } = string.Empty;
}

public sealed class UpdateAdminUserRequest
{
    [StringLength(120, MinimumLength = 2)]
    public string? Nombre { get; init; }

    [EmailAddress, StringLength(256)]
    public string? Email { get; init; }

    [Phone, StringLength(30)]
    public string? Telefono { get; init; }

    [RegularExpression("^(admin|cliente)$")]
    public string? Rol { get; init; }

    public bool? Activo { get; init; }

    [StringLength(100, MinimumLength = 8)]
    public string? Password { get; init; }
}