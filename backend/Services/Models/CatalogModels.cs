using System.ComponentModel.DataAnnotations;

namespace sportzoneAPI.Services.Models;

public sealed record SportCatalogDto(string Id, string Nombre, string Imagen, string Alt, string[] Tarifas);

public sealed record CourtRateDto(
    string Id,
    string DisciplinaId,
    string DisciplinaNombre,
    string Nombre,
    decimal PrecioHora,
    bool Activa,
    string Descripcion,
    DateTime ActualizadoEn);

public sealed class CreateCourtRequest
{
    [Required, StringLength(80)]
    public string DisciplinaId { get; init; } = string.Empty;

    [Required, StringLength(120, MinimumLength = 2)]
    public string Nombre { get; init; } = string.Empty;

    [Range(typeof(decimal), "0.01", "99999999")]
    public decimal PrecioHora { get; init; }

    public bool Activa { get; init; } = true;

    [StringLength(500)]
    public string Descripcion { get; init; } = string.Empty;
}

public sealed class UpdateCourtRequest
{
    [StringLength(80)]
    public string? DisciplinaId { get; init; }

    [StringLength(120, MinimumLength = 2)]
    public string? Nombre { get; init; }

    [Range(typeof(decimal), "0.01", "99999999")]
    public decimal? PrecioHora { get; init; }

    public bool? Activa { get; init; }

    [StringLength(500)]
    public string? Descripcion { get; init; }
}