using Microsoft.AspNetCore.Diagnostics;

namespace sportzoneAPI.Common;

public sealed class GlobalExceptionHandler(
    ILogger<GlobalExceptionHandler> logger,
    IHostEnvironment environment) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var (status, code, message) = exception is DomainException domainException
            ? (domainException.StatusCode, domainException.Code, domainException.Message)
            : (StatusCodes.Status500InternalServerError, "INTERNAL_SERVER_ERROR", "Ocurrió un error interno.");

        if (status >= StatusCodes.Status500InternalServerError)
        {
            logger.LogError(exception, "Unhandled request error. TraceId: {TraceId}", httpContext.TraceIdentifier);
            if (environment.IsDevelopment())
            {
                message = exception.Message;
            }
        }

        httpContext.Response.StatusCode = status;
        httpContext.Response.ContentType = "application/json";
        await httpContext.Response.WriteAsJsonAsync(ApiResponses.Error(status, code, message), cancellationToken);
        return true;
    }
}