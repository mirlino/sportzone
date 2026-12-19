# Investigación sobre API REST con ASP.NET Core en .NET 10

**SportZone · Fase III - Backend**

Para que SportZone funcione, no basta con tener una interfaz donde el cliente pueda elegir una cancha y un horario. También es necesario contar con un servidor que reciba esos datos, compruebe la disponibilidad y registre la información de forma segura. La API que desarrolla Mirlino es la encargada de conectar estas partes del proyecto.

La información que se presenta a continuación se relaciona con el código de la fase III de SportZone, su documentación de SQL Server y las fuentes técnicas que aparecen al final. La revisión es documental; no incluye pruebas de ejecución del servidor.

## API REST y su funcionamiento

Una API (Application Programming Interface) es una interfaz que permite que dos aplicaciones se comuniquen. REST (Representational State Transfer) es un estilo de arquitectura en el que las operaciones se realizan sobre recursos identificados por una URL. Al trabajar con HTTP, el cliente puede solicitar información, enviar datos o modificar un recurso sin necesitar acceso directo a la base de datos.

Una API REST separa el cliente del servidor, utiliza una interfaz uniforme y procesa cada petición de manera independiente. Esto último, conocido como stateless, significa que cada solicitud debe contener la información necesaria para procesarla. Si una respuesta admite caché, también puede reutilizarse según las reglas correspondientes. REST no es un lenguaje de programación ni exige que el intercambio se haga exclusivamente en JSON, aunque este formato es muy habitual.

En SportZone, por ejemplo, el formulario de reservación recoge los datos del cliente. Vue envía la solicitud a la API mediante Axios. El backend valida la información, consulta la disponibilidad de la cancha y registra la reserva en SQL Server cuando corresponde. Finalmente, devuelve una respuesta que el frontend utiliza para mostrar el resultado.

La comunicación sigue este recorrido:

```mermaid
flowchart LR
    A["Frontend<br/>Vue 3 + TypeScript"] <-->|HTTP / JSON| B["API REST<br/>ASP.NET Core · .NET 10"]
    B <--> C["Entity Framework<br/>Core 10"]
    C <--> D[("SQL Server")]
```

## Desarrollo con ASP.NET Core en .NET 10

ASP.NET Core es el framework de Microsoft que permite crear aplicaciones y servicios web con .NET. Para desarrollar una API se pueden utilizar controladores o Minimal APIs. En SportZone se eligieron los controladores, lo cual permite organizar las operaciones por módulos, como autenticación, catálogo y reservaciones.

El archivo `sportzoneAPI.csproj` confirma que el proyecto utiliza `net10.0`. También contiene las dependencias necesarias para SQL Server, Entity Framework Core, Identity y JWT. Si se inicia un proyecto nuevo de este tipo, se puede emplear el siguiente comando con el SDK de .NET 10:

```bash
dotnet new webapi --use-controllers -f net10.0
```

La API está organizada en controladores, servicios y una capa de acceso a datos. Los DTO (Data Transfer Objects) definen los datos que recibe y devuelve cada operación; las entidades representan las tablas de SQL Server. La estructura de trabajo se resume a continuación.

Esta división facilita el mantenimiento. Por ejemplo, la validación del horario de una reserva no tiene que repetirse en el controlador o en el frontend, sino que se concentra en el servicio encargado del proceso.

| Archivo o carpeta | Responsabilidad en la API |
|---|---|
| `Controllers/` | Recibir solicitudes HTTP y devolver respuestas. |
| `Services/` e `Interfaces/` | Ejecutar y definir la lógica del negocio. |
| `Services/Models/` | Especificar los datos de entrada y salida mediante DTO. |
| `Data/Entities/` y `ApplicationDbContext.cs` | Definir y conectar las entidades con SQL Server. |
| `Migrations/` | Registrar los cambios del esquema de la base de datos. |
| `Common/` | Unificar el formato de respuestas y errores. |
| `Program.cs` | Registrar los servicios, seguridad y configuración. |

## Rutas, endpoints y métodos HTTP

La ruta es la dirección que identifica un recurso. Un endpoint combina esa dirección con un método HTTP y la operación que el servidor ejecutará. Un ejemplo del proyecto es `GET /api/canchas`, utilizado para consultar las canchas y sus tarifas.

Los métodos HTTP indican qué se desea hacer con el recurso. **GET** recupera información; **POST** permite enviar datos para crear un registro o procesar una operación; **PUT** normalmente sustituye o actualiza un recurso; y **DELETE** solicita su eliminación. También existe PATCH, utilizado para modificaciones parciales. En SportZone, algunas operaciones PUT aceptan campos opcionales, como ocurre al editar una reservación.

### Endpoints de SportZone

En `CatalogController.cs`, la ruta del controlador es `api` y el atributo `HttpGet("canchas")` identifica la operación. El controlador llama al servicio para obtener los datos, en lugar de realizar directamente una consulta a SQL Server.

Estos son algunos de los endpoints identificados en el código del proyecto:

| Método | Ruta | Función |
|---|---|---|
| GET | /api/disciplinas | Consultar disciplinas deportivas. |
| GET | /api/canchas | Consultar canchas y tarifas. |
| POST | /api/reservas | Crear una reservación. |
| GET | /api/reservas | Listar todas las reservaciones (Admin y Operador). |
| GET | /api/reservas/mias | Consultar las reservaciones propias. |
| PUT | /api/reservas/{id} | Actualizar una reservación. |
| PATCH | /api/reservas/{id}/cancelar | Cancelar una reservación. |
| DELETE | /api/reservas/{id} | Eliminar una reservación (Admin). |
| POST | /api/auth/register | Registrar un usuario. |
| POST | /api/auth/login | Iniciar sesión. |
| POST | /api/auth/refresh | Renovar los tokens. |
| POST | /api/pagos/procesar | Procesar un pago de prueba. |

### Códigos de respuesta HTTP

La respuesta de una API debe indicar si se completó la operación o si ocurrió algún problema. En el frontend, estos códigos ayudan a decidir qué mensaje mostrar al usuario.

| Código | Significado | Ejemplo en SportZone |
|---|---|---|
| 200 | OK | La consulta o modificación se realizó correctamente. |
| 201 | Created | Se creó una reservación. |
| 204 | No Content | Operación correcta sin cuerpo de respuesta; el DELETE actual de SportZone utiliza 200. |
| 400 | Bad Request | Los datos no cumplen los requisitos. |
| 401 | Unauthorized | Las credenciales o el token no son válidos. |
| 402 | Payment Required | El pago simulado fue rechazado. |
| 403 | Forbidden | El usuario no tiene permiso para la operación. |
| 404 | Not Found | El recurso no existe o no es accesible. |
| 409 | Conflict | La cancha ya está reservada en el horario solicitado. |
| 500 | Internal Server Error | Ocurrió un error interno inesperado. |

La diferencia entre 401 y 403 es importante. El primero indica que faltan credenciales válidas; el segundo significa que el usuario no tiene permitido realizar la operación.

## Uso de JSON

JSON (JavaScript Object Notation) es un formato que permite representar información estructurada mediante propiedades y valores. ASP.NET Core utiliza System.Text.Json; en las aplicaciones web, los nombres de las propiedades se manejan normalmente con la convención camelCase.

Una solicitud de creación de reservación podría enviarse a `POST /api/reservas` con el encabezado `Content-Type: application/json` y el siguiente contenido:

```json
{
  "nombreCliente": "Cliente de ejemplo",
  "telefonoCliente": "8095550100",
  "emailCliente": "cliente@example.com",
  "disciplinaId": "futbol-sintetico",
  "canchaId": "futbol-5",
  "fecha": "2027-01-15",
  "horaInicio": "16:00:00",
  "cantidadHoras": 2
}
```

La estructura de respuestas de SportZone incluye las propiedades `ok`, `data`, `message` y `timestamp`. El siguiente ejemplo presenta algunos de los campos que devolvería una respuesta exitosa con código 201:

```json
{
  "ok": true,
  "data": {
    "id": "SZ-1001",
    "canchaNombre": "Fútbol 5",
    "cantidadHoras": 2,
    "precioHora": 2000,
    "montoTotal": 4000,
    "estado": "Pendiente"
  },
  "message": "Reservación creada.",
  "timestamp": "2027-01-10T20:00:00Z"
}
```

Los ejemplos son ilustrativos. Se basan en los campos del código y en las tarifas iniciales, no en una prueba de la API ejecutada durante esta investigación.

## Conexión con SQL Server

SportZone utiliza SQL Server para almacenar la información y Entity Framework Core 10 para acceder a ella desde C#. Entity Framework Core funciona como ORM: relaciona las tablas y columnas de la base de datos con los objetos y propiedades del programa, y convierte las consultas del contexto en operaciones sobre SQL Server.

En `Program.cs` se obtiene la cadena de conexión `DefaultConnection` y se configura el contexto:

```csharp
builder.Services.AddDbContext<ApplicationDbContext>(
    options => options.UseSqlServer(connectionString));
```

La cadena de conexión y la clave utilizada para firmar los JWT no deben quedar publicadas en GitHub. En desarrollo se pueden configurar mediante User Secrets; para el despliegue se deben utilizar mecanismos de administración de secretos apropiados.

Según la documentación de Mirlino, el modelo consta de doce tablas funcionales. Las cuatro principales del negocio son `Sports` (disciplinas), `Courts` (canchas), `ReservationRequests` (reservaciones) y `PaymentTransactions` (pagos). Las ocho restantes forman parte de la identidad y gestión de sesiones: `Users`, `Roles`, `UserRoles`, `UserClaims`, `RoleClaims`, `UserLogins`, `UserTokens` y `RefreshTokens`.

Una disciplina puede tener varias canchas; una cancha puede tener múltiples reservaciones y cada reservación puede tener varios intentos de pago. La base de datos contiene restricciones de eliminación para conservar el historial e incluye un índice único filtrado que impide registrar más de un pago aprobado para la misma reserva.

```mermaid
erDiagram
    Sports ||--o{ Courts : "agrupa"
    Courts o|--o{ ReservationRequests : "recibe"
    Users o|--o{ ReservationRequests : "realiza"
    ReservationRequests ||--o{ PaymentTransactions : "registra"
```

Relaciones principales del negocio. Las reservaciones públicas pueden no estar asociadas a un usuario y los registros legados pueden no tener una cancha asociada.

El proyecto también utiliza migraciones de Entity Framework Core. Primero se creó el esquema de Identity, luego se renombraron sus tablas y se añadieron las reservaciones, y posteriormente se incorporaron las tablas del negocio. Las migraciones ayudan a mantener actualizado el modelo Code-First. En una base de datos de desarrollo correctamente configurada pueden aplicarse con `dotnet ef database update`, siempre revisándolas antes de aplicarlas en producción.

## Validación de los datos y manejo de errores

La validación es necesaria porque no se puede asumir que toda la información que llega desde un formulario sea correcta. SportZone utiliza DTO (Data Transfer Objects) y atributos de Data Annotations. Por ejemplo, en el modelo de creación de reservas se establece que el nombre sea obligatorio y tenga entre dos y 120 caracteres. La cantidad de horas tiene un rango permitido de una a cuatro.

```csharp
[Required, StringLength(120, MinimumLength = 2)]
public string NombreCliente { get; init; } = string.Empty;

[Range(1, 4)]
public int CantidadHoras { get; init; }
```

Los atributos `EmailAddress` y `Phone` también permiten verificar los formatos de correo y teléfono. Con `ApiController`, ASP.NET Core puede devolver un código 400 al detectar datos inválidos en el modelo. SportZone personaliza esa respuesta mediante `VALIDATION_ERROR`.

Hay reglas que necesitan una comprobación adicional en el servicio. Por ejemplo, la fecha no puede estar en el pasado según UTC, la reservación debe iniciar entre las 7:00 a. m. y las 9:00 p. m. y finalizar a más tardar a las 10:00 p. m. También se valida que la cancha esté activa, pertenezca a la disciplina seleccionada y no esté ocupada.

Esta última comprobación es importante cuando dos clientes solicitan la misma cancha al mismo tiempo. ReservationService utiliza una transacción con aislamiento Serializable para comprobar los conflictos y guardar la reservación. El total se calcula en el servidor a partir de la tarifa por hora, no confiando en un monto enviado por el cliente.

Para manejar los errores, Mirlino incorporó `GlobalExceptionHandler.cs`, `DomainException.cs` y `ApiResponses.cs`. El manejador global convierte las excepciones del negocio en respuestas estructuradas y devuelve un código 500 ante un error inesperado. En producción se utiliza un mensaje genérico para no exponer detalles internos.

Por ejemplo, una reservación en un horario ocupado devuelve un error como este:

```json
{
  "ok": false,
  "status": 409,
  "code": "SCHEDULE_CONFLICT",
  "message": "La cancha ya está reservada en ese horario."
}
```

De esta forma, el frontend puede mostrar una explicación al usuario sin depender de los mensajes internos de SQL Server.

## Autenticación y autorización con JWT

JWT (JSON Web Token) es un formato utilizado para transmitir información verificable, como el identificador y los roles de un usuario. Un token JWT firmado contiene un encabezado (header), los datos (payload) y una firma (signature). La firma permite comprobar que el contenido no ha sido alterado; esto no significa que el contenido esté cifrado.

En SportZone, cuando el usuario introduce su correo y contraseña, `POST /api/auth/login` llama a AuthService. ASP.NET Core Identity verifica las credenciales y el servicio genera un access token y un refresh token.

En las peticiones que requieren autenticación, el cliente envía el access token en el encabezado HTTP:

```http
Authorization: Bearer TOKEN_JWT
```

La configuración de JwtBearer en `Program.cs` verifica la firma, el emisor, la audiencia y el tiempo de vigencia del token. El proyecto establece por defecto 60 minutos para el access token y 14 días para el refresh token. El access token se firma con HMAC SHA-256, mientras que en SQL Server se almacena únicamente el hash SHA-256 del token de renovación.

Al utilizar el endpoint `POST /api/auth/refresh`, el servicio genera nuevos tokens y revoca el refresh token anterior. El cierre de sesión revoca los refresh tokens activos, aunque un access token ya emitido puede seguir siendo válido hasta su expiración.

Autenticación y autorización no son exactamente lo mismo: la primera comprueba quién es el usuario y la segunda determina qué operaciones puede realizar. SportZone define los roles Cliente, Operador y Admin. Los clientes pueden gestionar sus propias reservaciones; los operadores y administradores pueden consultar todas. Las operaciones administrativas sobre usuarios, canchas y eliminación de reservaciones se restringen a Admin. Además, no se permite eliminar una reservación que tiene intentos de pago registrados.

| Operación | Cliente | Operador | Admin |
|---|:---:|:---:|:---:|
| Consultar canchas | Sí | Sí | Sí |
| Crear reservaciones | Sí | Sí | Sí |
| Consultar reservaciones propias | Sí | Sí | Sí |
| Consultar todas las reservaciones | No | Sí | Sí |
| Administrar canchas y usuarios | No | No | Sí |
| Eliminar reservaciones | No | No | Sí |

## Relación con el frontend de SportZone

En el archivo `frontend/src/services/reservas.service.ts` se observa cómo Axios conecta la interfaz con los endpoints del backend. La función de creación envía los datos de la reserva y extrae la información devuelta por la API:

```typescript
const { data } = await apiClient.post<ApiResponse<ReservaItem>>(
  '/api/reservas', payload
);
return data.data;
```

El proyecto utiliza una política CORS para los orígenes configurados, redirección HTTPS y documentación interactiva de OpenAPI mediante Scalar en desarrollo. Estas herramientas facilitan la integración y permiten revisar las rutas disponibles.

En las pruebas posteriores convendría verificar permisos, conflictos de horario y respuestas de error. Los pagos de la versión revisada son simulados.

## Referencias

- Microsoft Learn. [Buenas prácticas de diseño de API web](https://learn.microsoft.com/azure/architecture/best-practices/api-design).

- Microsoft Learn. [Create web APIs with ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/web-api/?view=aspnetcore-10.0).

- MDN Web Docs. [Métodos de petición HTTP](https://developer.mozilla.org/es/docs/Web/HTTP/Reference/Methods).

- Microsoft Learn. [Personalización de System.Text.Json](https://learn.microsoft.com/dotnet/standard/serialization/system-text-json/customize-properties).

- Microsoft Learn. [Proveedor SQL Server de EF Core](https://learn.microsoft.com/es-es/ef/core/providers/sql-server/).

- Microsoft Learn. [Almacenamiento seguro de secretos](https://learn.microsoft.com/en-us/aspnet/core/security/app-secrets?view=aspnetcore-10.0).

- Microsoft Learn. [Información general sobre migraciones de EF Core](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/).

- Microsoft Learn. [Manejo de errores en API de ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/error-handling-api?view=aspnetcore-10.0).

- Microsoft Learn. [Configuración de JWT bearer](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/configure-jwt-bearer-authentication?view=aspnetcore-10.0).

**Fuentes internas del proyecto:**

- Marine, M. Documentación técnica de base de datos y funcionamiento - SportZone. `Documentacion_DB_SQL.pdf`.
- Equipo SportZone. Código fuente de la fase III del backend. `sportzone-fase-3-backend.zip`.
