namespace sportzoneAPI.Services;

public sealed record JwtTokenSettings(string Issuer, string Audience, byte[] SigningKey, int ExpirationMinutes);