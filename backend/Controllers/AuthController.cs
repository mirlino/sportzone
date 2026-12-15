using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using sportzoneAPI.Common;
using sportzoneAPI.Interfaces;
using sportzoneAPI.Services.Models;

namespace sportzoneAPI.Controllers;

[ApiController]
[Tags("Autenticación")]
[Route("api/[controller]")]
public sealed class AuthController(IAuthService authService) : ControllerBase
{
    [HttpPost("register")]
    [ProducesResponseType<ApiResponse<AuthSessionResponse>>(StatusCodes.Status201Created)]
    [EndpointSummary("Registra un cliente y crea su sesión.")]
    public async Task<IActionResult> Register(RegisterRequest request)
    {
        var result = await authService.RegisterAsync(request);
        return StatusCode(StatusCodes.Status201Created, ApiResponses.Success(result, "Cuenta creada con éxito."));
    }

    [HttpPost("login")]
    [ProducesResponseType<ApiResponse<AuthSessionResponse>>(StatusCodes.Status200OK)]
    [EndpointSummary("Inicia sesión con correo y contraseña.")]
    public async Task<IActionResult> Login(LoginRequest request) =>
        Ok(ApiResponses.Success(await authService.LoginAsync(request), "Sesión iniciada correctamente."));

    [HttpPost("refresh")]
    [AllowAnonymous]
    [ProducesResponseType<ApiResponse<AuthTokens>>(StatusCodes.Status200OK)]
    [EndpointSummary("Rota el refresh token y emite un nuevo par de tokens.")]
    public async Task<IActionResult> Refresh(RefreshRequest request) =>
        Ok(ApiResponses.Success(await authService.RefreshAsync(request), "Token renovado."));

    [HttpPost("logout")]
    [Authorize]
    [EndpointSummary("Revoca los refresh tokens activos del usuario actual.")]
    public async Task<IActionResult> Logout()
    {
        await authService.LogoutAsync(User.FindFirstValue("sub")!);
        return Ok(ApiResponses.Success(new { loggedOut = true }, "Sesión cerrada."));
    }

    [HttpGet("me")]
    [Authorize]
    [ProducesResponseType<ApiResponse<UserSessionDto>>(StatusCodes.Status200OK)]
    [EndpointSummary("Obtiene el perfil del usuario autenticado.")]
    public async Task<IActionResult> Me() =>
        Ok(ApiResponses.Success(await authService.GetProfileAsync(User.FindFirstValue("sub")!)));

    [HttpPut("perfil")]
    [Authorize]
    [ProducesResponseType<ApiResponse<UserSessionDto>>(StatusCodes.Status200OK)]
    [EndpointSummary("Actualiza nombre y teléfono del usuario autenticado.")]
    public async Task<IActionResult> UpdateProfile(UpdateProfileRequest request) =>
        Ok(ApiResponses.Success(
            await authService.UpdateProfileAsync(User.FindFirstValue("sub")!, request),
            "Perfil actualizado."));
}