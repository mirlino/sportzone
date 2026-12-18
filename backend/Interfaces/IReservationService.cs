using sportzoneAPI.Services.Models;

namespace sportzoneAPI.Interfaces;

public interface IReservationService
{
    Task<IReadOnlyList<ReservationItemDto>> GetAllAsync();
    Task<IReadOnlyList<ReservationItemDto>> GetMineAsync(string? userId, string? email);
    Task<ReservationItemDto> CreateAsync(string? userId, CreateReservationDto request);
    Task<ReservationItemDto> UpdateAsync(string id, string userId, string? email, bool isAdmin, UpdateReservationDto request);
    Task<ReservationItemDto> CancelAsync(string id, string userId, string? email, bool isAdmin);
    Task DeleteAsync(string id);
}