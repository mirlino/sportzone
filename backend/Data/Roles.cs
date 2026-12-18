namespace sportzoneAPI.Data;

public static class Roles
{
    public const string Administrator = "Admin";
    public const string Operator = "Operador";
    public const string Customer = "Cliente";

    public static readonly string[] All = [Administrator, Operator, Customer];
}