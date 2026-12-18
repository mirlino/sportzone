using sportzoneAPI.Services.Models;

namespace sportzoneAPI.Interfaces;

public interface IUserService
{
    Task<IReadOnlyList<UserSessionDto>> GetAllAsync();
    Task<UserSessionDto> CreateAsync(CreateAdminUserRequest request);
    Task<UserSessionDto> UpdateAsync(string id, string currentAdminId, UpdateAdminUserRequest request);
    Task DeleteAsync(string id, string currentAdminId);
}