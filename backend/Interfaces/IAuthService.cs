using sportzoneAPI.Services.Models;

namespace sportzoneAPI.Interfaces;

public interface IAuthService
{
    Task<AuthSessionResponse> RegisterAsync(RegisterRequest request);
    Task<AuthSessionResponse> LoginAsync(LoginRequest request);
    Task<AuthTokens> RefreshAsync(RefreshRequest request);
    Task LogoutAsync(string userId);
    Task<UserSessionDto> GetProfileAsync(string userId);
    Task<UserSessionDto> UpdateProfileAsync(string userId, UpdateProfileRequest request);
}