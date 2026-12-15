using sportzoneAPI.Services.Models;

namespace sportzoneAPI.Interfaces;

public interface ICatalogService
{
    Task<IReadOnlyList<SportCatalogDto>> GetSportsAsync();
    Task<IReadOnlyList<CourtRateDto>> GetCourtsAsync(bool includeInactive);
    Task<CourtRateDto> CreateCourtAsync(CreateCourtRequest request);
    Task<CourtRateDto> UpdateCourtAsync(string id, UpdateCourtRequest request);
    Task DeleteCourtAsync(string id);
}