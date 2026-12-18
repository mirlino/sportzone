using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using sportzoneAPI.Common;
using sportzoneAPI.Interfaces;

namespace sportzoneAPI.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public sealed class UsersController(IAuthService authService) : ControllerBase
{
    [HttpGet("me")]
    public async Task<IActionResult> GetCurrentUser() =>
        Ok(ApiResponses.Success(await authService.GetProfileAsync(User.FindFirst("sub")!.Value)));
}