namespace sportzoneAPI.Common;

public sealed record ApiResponse<T>(bool Ok, T Data, string? Message, DateTime Timestamp);

public sealed record ApiErrorResponse(bool Ok, int Status, string Code, string Message);

public static class ApiResponses
{
    public static ApiResponse<T> Success<T>(T data, string? message = null) =>
        new(true, data, message, DateTime.UtcNow);

    public static ApiErrorResponse Error(int status, string code, string message) =>
        new(false, status, code, message);
}