# Documentación Técnica de Base de Datos y Funcionamiento — SportZone

Documentación oficial del modelo de datos relacional en **Microsoft SQL Server (`[SportZone].[dbo]`)** y su funcionamiento operativo dentro de **`sportzoneAPI`** (`.NET 10` + `Entity Framework Core 10` + `ASP.NET Core Identity`), integrado con la aplicación web **`SportZone SPA`** (`Vue 3` + `TypeScript`).

---

## 1. Arquitectura General de Persistencia

La capa de datos sigue el enfoque **Code-First con migraciones de EF Core**, centralizada en `Data/ApplicationDbContext.cs`. El esquema se divide en dos subsistemas acoplados:

1. **Subsistema de Identidad y Sesiones (8 tablas)**: Basado en ASP.NET Core Identity con nombres de tabla limpios (`Users`, `Roles`, `UserRoles`, `UserClaims`, `RoleClaims`, `UserLogins`, `UserTokens`) más una tabla dedicada `RefreshTokens` para rotación criptográfica de sesiones JWT.
2. **Subsistema de Negocio y Finanzas (4 tablas)**: Gestiona el catálogo deportivo (`Sports`), las canchas y sus tarifas por hora (`Courts`), la agenda de turnos (`ReservationRequests`) y la auditoría de cobros de la pasarela (`PaymentTransactions`).

```mermaid
flowchart LR
    subgraph Cliente["Frontend Web"]
        SPA["SportZone SPA (Vue 3 + Axios JWT)"]
        Scalar["Scalar UI (/scalar/v1)"]
    end

    subgraph API["sportzoneAPI (.NET 10)"]
        Ctrl["Controladores REST (/api/*)"]
        Svc["Servicios de Dominio (Auth, Catalog, Reservation, Payment, User)"]
        Ctx["ApplicationDbContext (EF Core 10)"]
        Seed["DbInitializer (Semilla Idempotente)"]
    end

    subgraph SQL["SQL Server - Base de Datos SportZone"]
        subgraph Seg["Subsistema de Seguridad"]
            TUsers["dbo.Users + Roles + UserRoles"]
            TClaims["UserClaims / RoleClaims / Logins / Tokens"]
            TRefresh["dbo.RefreshTokens (SHA-256)"]
        end
        subgraph Neg["Subsistema de Negocio"]
            TSports["dbo.Sports"]
            TCourts["dbo.Courts"]
            TRes["dbo.ReservationRequests"]
            TPay["dbo.PaymentTransactions"]
        end
    end

    SPA --> Ctrl
    Scalar --> Ctrl
    Ctrl --> Svc
    Svc --> Ctx
    Seed --> Ctx
    Ctx --> Seg
    Ctx --> Neg
```

---

## 2. Diagrama Entidad-Relación (`[SportZone].[dbo]`)

El siguiente diagrama refleja las **12 tablas implementadas** en SQL Server:

```mermaid
erDiagram
    %% Relaciones de Seguridad e Identidad
    Users ||--o{ UserRoles : "asignado (CASCADE)"
    Roles ||--o{ UserRoles : "contiene (CASCADE)"
    Users ||--o{ UserClaims : "declara (CASCADE)"
    Roles ||--o{ RoleClaims : "declara (CASCADE)"
    Users ||--o{ UserLogins : "vincula (CASCADE)"
    Users ||--o{ UserTokens : "guarda (CASCADE)"
    Users ||--o{ RefreshTokens : "renueva JWT (CASCADE)"

    %% Relaciones del Dominio SportZone
    Sports ||--o{ Courts : "agrupa (RESTRICT)"
    Courts |o--o{ ReservationRequests : "se agenda en (RESTRICT)"
    Users |o--o{ ReservationRequests : "solicita (SET NULL)"
    ReservationRequests ||--o{ PaymentTransactions : "registra cobros (RESTRICT)"
    Users |o--o{ PaymentTransactions : "ejecuta pago (SET NULL)"

    Users {
        nvarchar Id PK "nvarchar(450)"
        nvarchar FullName "nvarchar(120) NOT NULL"
        bit IsActive "DEFAULT 1 (activa/suspendida)"
        datetime2 CreatedAtUtc "DEFAULT SYSUTCDATETIME()"
        nvarchar UserName "nvarchar(256) UK filtrado"
        nvarchar NormalizedUserName "nvarchar(256)"
        nvarchar Email "nvarchar(256)"
        nvarchar NormalizedEmail "nvarchar(256) IX"
        bit EmailConfirmed "bit"
        nvarchar PasswordHash "Hash PBKDF2 Identity"
        nvarchar PhoneNumber "Telefono de contacto"
        bit LockoutEnabled "Control de bloqueo por intentos"
        datetimeoffset LockoutEnd "Fin de bloqueo temporal"
        int AccessFailedCount "Contador de fallos"
    }

    Roles {
        nvarchar Id PK "nvarchar(450)"
        nvarchar Name "Admin | Operador | Cliente"
        nvarchar NormalizedName UK "RoleNameIndex"
        nvarchar ConcurrencyStamp "Token de concurrencia"
    }

    UserRoles {
        nvarchar UserId PK "FK -> Users.Id"
        nvarchar RoleId PK "FK -> Roles.Id"
    }

    UserClaims {
        int Id PK "IDENTITY(1,1)"
        nvarchar UserId FK "FK -> Users.Id"
        nvarchar ClaimType "Tipo de claim"
        nvarchar ClaimValue "Valor"
    }

    RoleClaims {
        int Id PK "IDENTITY(1,1)"
        nvarchar RoleId FK "FK -> Roles.Id"
        nvarchar ClaimType "Tipo de claim"
        nvarchar ClaimValue "Valor"
    }

    UserLogins {
        nvarchar LoginProvider PK "nvarchar(450)"
        nvarchar ProviderKey PK "nvarchar(450)"
        nvarchar ProviderDisplayName "Nombre proveedor externo"
        nvarchar UserId FK "FK -> Users.Id"
    }

    UserTokens {
        nvarchar UserId PK "FK -> Users.Id"
        nvarchar LoginProvider PK "nvarchar(450)"
        nvarchar Name PK "nvarchar(450)"
        nvarchar Value "Valor del token Identity"
    }

    RefreshTokens {
        int Id PK "IDENTITY(1,1)"
        nvarchar UserId FK "FK -> Users.Id"
        nvarchar TokenHash UK "nvarchar(64) SHA-256 Hex"
        datetime2 ExpiresAtUtc "Vigencia 14 dias"
        datetime2 CreatedAtUtc "Fecha de emision"
        datetime2 RevokedAtUtc "NULL si esta activo"
        nvarchar ReplacedByTokenHash "nvarchar(64) Trazabilidad"
    }

    Sports {
        int Id PK "IDENTITY(1,1)"
        nvarchar Slug UK "nvarchar(80) ej. futbol-sintetico"
        nvarchar Name "nvarchar(100) NOT NULL"
        nvarchar ImageUrl "nvarchar(500)"
        nvarchar ImageAlt "nvarchar(200)"
        bit IsActive "1 = Visible en catalogo"
        datetime2 CreatedAtUtc "Fecha de registro"
    }

    Courts {
        int Id PK "IDENTITY(1,1)"
        int SportId FK "FK -> Sports.Id"
        nvarchar Slug UK "nvarchar(100) ej. futbol-5"
        nvarchar Name UK "nvarchar(120) Nombre unico"
        decimal HourlyRate "decimal(10,2) Tarifa RD$/hora"
        bit IsActive "1 = Operativa, 0 = Mantenimiento"
        nvarchar Description "nvarchar(500)"
        datetime2 CreatedAtUtc "Fecha de alta"
        datetime2 UpdatedAtUtc "Ultima modificacion"
    }

    ReservationRequests {
        int Id PK "IDENTITY(1,1)"
        nvarchar ReservationCode UK "nvarchar(20) ej. SZ-1001"
        nvarchar UserId FK "NULLable -> Users.Id"
        int CourtId FK "NULLable -> Courts.Id"
        nvarchar ContactName "nvarchar(120) Responsable"
        nvarchar ContactPhone "nvarchar(30) Telefono"
        nvarchar ContactEmail "nvarchar(256) Email opcional"
        nvarchar Sport "nvarchar(80) Snapshot nombre disciplina"
        nvarchar Court "nvarchar(120) Snapshot nombre cancha"
        date ReservationDate "Fecha del turno"
        time StartTime "07:00 a 21:00"
        int Hours "1 a 4 horas"
        decimal HourlyRate "decimal(10,2) Tarifa congelada"
        decimal TotalAmount "decimal(10,2) HourlyRate * Hours"
        nvarchar Status "Pendiente | Confirmada | Pagada | Cancelada"
        datetime2 CreatedAtUtc "Creacion UTC"
        datetime2 UpdatedAtUtc "Ultima edicion UTC"
    }

    PaymentTransactions {
        int Id PK "IDENTITY(1,1)"
        nvarchar PaymentCode UK "nvarchar(20) ej. PAY-104820"
        int ReservationRequestId FK "FK -> ReservationRequests.Id"
        nvarchar UserId FK "NULLable -> Users.Id"
        decimal Amount "decimal(10,2) Monto en RD$"
        nvarchar PaymentMethod "tarjeta | transferencia"
        nvarchar AccountHolder "nvarchar(120) Titular"
        nvarchar MaskedAccount "nvarchar(32) Mascara segura"
        nvarchar Status "Aprobado | Rechazado"
        nvarchar AuthorizationCode "nvarchar(32) AUTH-* o DECLINED-05"
        datetime2 ProcessedAtUtc "Instante de procesamiento"
        datetime2 PaidAtUtc "Instante de aprobacion (NULL si fallo)"
    }
```

---

## 3. Diccionario de Datos y Reglas de Integridad

### 3.1 Tablas del Dominio de Negocio

#### `dbo.Sports` (Disciplinas Deportivas)
Catálogo maestro de deportes ofrecidos en el complejo (`Services/CatalogService.cs`).

| Columna | Tipo SQL | Nulo | Clave / Índice | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `Id` | `int IDENTITY(1,1)` | No | `PK` | Identificador interno autoincremental. |
| `Slug` | `nvarchar(80)` | No | `UK (IX_Sports_Slug)` | Identificador URL amigable (`futbol-sintetico`, `baloncesto`, `voleibol`, `golf`). |
| `Name` | `nvarchar(100)` | No | — | Nombre comercial de la disciplina. |
| `ImageUrl` | `nvarchar(500)` | No | — | Ruta o URL de imagen representativa. |
| `ImageAlt` | `nvarchar(200)` | No | — | Texto alternativo de accesibilidad. |
| `IsActive` | `bit` | No | — | Indica si la disciplina y sus canchas están habilitadas al público. |
| `CreatedAtUtc` | `datetime2` | No | — | Marca de tiempo UTC de creación. |

#### `dbo.Courts` (Canchas y Tarifas Horarias)
Almacena cada espacio reservable y su tarifa vigente en pesos dominicanos (`RD$`), administrable desde el Dashboard CRUD (`/api/canchas`).

| Columna | Tipo SQL | Nulo | Clave / Índice | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `Id` | `int IDENTITY(1,1)` | No | `PK` | Identificador interno de la cancha. |
| `SportId` | `int` | No | `FK -> Sports.Id` | Disciplina a la que pertenece (`ON DELETE RESTRICT`). |
| `Slug` | `nvarchar(100)` | No | `UK (IX_Courts_Slug)` | Código público usado por el frontend (`futbol-5`, `futbol-7`, etc.). |
| `Name` | `nvarchar(120)` | No | `UK (IX_Courts_Name)` | Nombre único comercial de la cancha. |
| `HourlyRate` | `decimal(10,2)` | No | — | Precio por hora en `RD$`. |
| `IsActive` | `bit` | No | — | `1` = Disponible para reservar; `0` = Pausada por mantenimiento o archivada. |
| `Description` | `nvarchar(500)` | No | — | Especificaciones técnicas (superficie, iluminación LED, modalidad). |
| `CreatedAtUtc` | `datetime2` | No | — | Fecha de creación UTC. |
| `UpdatedAtUtc` | `datetime2` | No | — | Última actualización de tarifa o estado operativo. |

#### `dbo.ReservationRequests` (Reservaciones de Turnos)
Entidad central de operación (`Services/ReservationService.cs`). Soporta tanto reservas de usuarios registrados como reservas públicas sin sesión.

| Columna | Tipo SQL | Nulo | Clave / Índice | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `Id` | `int IDENTITY(1,1)` | No | `PK` | Llave primaria interna. |
| `ReservationCode` | `nvarchar(20)` | Sí | `UK Filtrado` | Código público legible generado como `SZ-{Id + 1000}` (ej. `SZ-1001`). |
| `UserId` | `nvarchar(450)` | Sí | `FK -> Users.Id` | Propietario autenticado (`NULL` si reservó como visitante; `ON DELETE SET NULL`). |
| `CourtId` | `int` | Sí | `FK -> Courts.Id` | Relación a la cancha reservada (`ON DELETE RESTRICT`). |
| `ContactName` | `nvarchar(120)` | No | — | Nombre del responsable del turno. |
| `ContactPhone` | `nvarchar(30)` | No | — | Teléfono de contacto del responsable. |
| `ContactEmail` | `nvarchar(256)` | Sí | — | Correo de contacto; permite asociar reservas públicas cuando el cliente inicia sesión. |
| `Sport` | `nvarchar(80)` | Sí | — | *Snapshot* histórico del nombre de la disciplina al momento de reservar. |
| `Court` | `nvarchar(120)` | Sí | — | *Snapshot* histórico del nombre de la cancha al momento de reservar. |
| `ReservationDate` | `date` | No | `IX Compuesto` | Fecha calendario del turno. |
| `StartTime` | `time` | No | `IX Compuesto` | Hora exacta de inicio en punto (`07:00` a `21:00`). |
| `Hours` | `int` | No | — | Duración del alquiler (`1` a `4` horas, sin superar las `22:00`). |
| `HourlyRate` | `decimal(10,2)` | No | — | Tarifa unitaria congelada al crear/reprogramar la reserva. |
| `TotalAmount` | `decimal(10,2)` | No | — | Monto total calculado (`HourlyRate * Hours`) en `RD$`. |
| `Status` | `nvarchar(20)` | No | — | Estado del ciclo de vida: `Pendiente`, `Confirmada`, `Pagada` o `Cancelada`. |
| `CreatedAtUtc` | `datetime2` | No | — | Fecha/hora UTC de registro. |
| `UpdatedAtUtc` | `datetime2` | Sí | — | Fecha/hora UTC de última modificación o pago. |

#### `dbo.PaymentTransactions` (Transacciones y Comprobantes de Pago)
Bitácora auditable de todos los intentos de cobro procesados por la pasarela (`Services/PaymentService.cs`).

| Columna | Tipo SQL | Nulo | Clave / Índice | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `Id` | `int IDENTITY(1,1)` | No | `PK` | Identificador interno de la transacción. |
| `PaymentCode` | `nvarchar(20)` | No | `UK` | Número único de comprobante (`PAY-XXXXXX`). |
| `ReservationRequestId` | `int` | No | `FK` + `UK Filtrado` | Reserva asociada (`ON DELETE RESTRICT`). Índice único cuando `Status = 'Aprobado'`. |
| `UserId` | `nvarchar(450)` | Sí | `FK -> Users.Id` | Usuario que ejecutó el pago (`ON DELETE SET NULL`). |
| `Amount` | `decimal(10,2)` | No | — | Monto de la operación en `RD$`. |
| `PaymentMethod` | `nvarchar(20)` | No | — | Medio utilizado: `tarjeta` o `transferencia`. |
| `AccountHolder` | `nvarchar(120)` | No | — | Nombre del titular de la tarjeta o cuenta ordenante. |
| `MaskedAccount` | `nvarchar(32)` | No | — | Identificador enmascarado (`•••• 4242` o `REF-XXXXXXXX`). **Nunca guarda PAN ni CVV.** |
| `Status` | `nvarchar(20)` | No | — | Resultado de la pasarela: `Aprobado` o `Rechazado`. |
| `AuthorizationCode` | `nvarchar(32)` | No | — | Código de autorización (`AUTH-...`) o rechazo (`DECLINED-05`). |
| `ProcessedAtUtc` | `datetime2` | No | — | Instante exacto del intento de cobro. |
| `PaidAtUtc` | `datetime2` | Sí | — | Instante de acreditación (`NULL` cuando `Status = 'Rechazado'`). |

---

### 3.2 Tablas del Subsistema de Seguridad e Identidad

| Tabla | Clave Primaria | Función Principal en SportZone |
| :--- | :--- | :--- |
| `dbo.Users` | `Id (nvarchar(450))` | Extiende `IdentityUser` con `FullName`, `IsActive` y `CreatedAtUtc`. Gestiona credenciales con hash PBKDF2 y bloqueo automático ante intentos fallidos (`LockoutOnFailure`). |
| `dbo.Roles` | `Id (nvarchar(450))` | Define los perfiles del sistema: `Admin`, `Operador` y `Cliente`, normalizados hacia el frontend como `admin` y `cliente`. |
| `dbo.UserRoles` | `(UserId, RoleId)` | Tabla puente `N:M` que vincula a cada usuario con sus roles de autorización. |
| `dbo.RefreshTokens` | `Id (int IDENTITY)` | Gestiona la renovación silenciosa de sesiones JWT (`14 días` de vigencia). Solo almacena el hash `SHA-256` hexadecimal (`TokenHash`) y rastrea rotaciones mediante `RevokedAtUtc` y `ReplacedByTokenHash`. |
| `dbo.UserClaims` / `RoleClaims` | `Id (int IDENTITY)` | Almacenamiento extensible de permisos granulares por usuario o rol de Identity. |
| `dbo.UserLogins` / `UserTokens` | Compuestas | Soporte nativo de ASP.NET Core Identity para proveedores externos OAuth y tokens de restablecimiento de contraseña (`GeneratePasswordResetTokenAsync`). |

---

### 3.3 Resumen de Políticas `ON DELETE` e Índices Clave

- **`RESTRICT` en `Sports -> Courts -> ReservationRequests -> PaymentTransactions`**: Impide que un borrado accidental en cascada destruya reservas históricas o comprobantes financieros.
- **`SET NULL` en `Users -> ReservationRequests` y `Users -> PaymentTransactions`**: Si un administrador elimina una cuenta de cliente, las reservaciones y los ingresos contables cobrados permanecen intactos en la base de datos con sus datos de contacto (`ContactName`, `ContactPhone`, `AccountHolder`).
- **Índice Único Filtrado `IX_PaymentTransactions_ReservationRequestId` (`WHERE [Status] = 'Aprobado'`)**: Permite almacenar múltiples intentos fallidos (`Rechazado`) para una misma reserva, pero garantiza a nivel de motor SQL Server que **jamás existan dos cobros aprobados** para el mismo turno.

---

## 4. Funcionamiento Operativo del Sistema

### 4.1 Inicialización Semilla y Auto-Curación (`DbInitializer`)
Al iniciar `sportzoneAPI`, `Data/DbInitializer.cs` ejecuta una rutina idempotente:
1. **Normalización de usuarios previos**: Completa `FullName` si algún usuario previo tenía cadena vacía.
2. **Semilla de Roles**: Garantiza la existencia de `Admin`, `Operador` y `Cliente`.
3. **Semilla de Catálogo Deportivo**: Inserta las 4 disciplinas y las 5 canchas iniciales si no existen:
   - `Fútbol 5` (`RD$2,000/h`), `Fútbol 7` (`RD$3,200/h`), `Baloncesto` (`RD$1,800/h`), `Voleibol` (`RD$1,500/h`) y `Golf` (`RD$1,200/h`).
4. **Reconciliación de Reservas Legadas**: Si existen registros creados antes de la normalización (`CourtId IS NULL`), busca la cancha por nombre (`LegacyCourt`), asigna `CourtId`, calcula `HourlyRate` y `TotalAmount`, y genera su código `SZ-{Id + 1000}`.
5. **Cuentas Configuradas**: Crea/asegura el administrador inicial (`InitialAdmin`) y, en entorno `Development`, el cliente de demostración (`DemoCustomer`).

---

### 4.2 Flujo de Autenticación y Rotación Criptográfica de `RefreshTokens`

Cuando el `accessToken` expira (por defecto a los 60 minutos), el interceptor HTTP del frontend invoca `/api/auth/refresh`. `AuthService` ejecuta la rotación bajo aislamiento `Serializable`:

```mermaid
sequenceDiagram
    participant SPA as SportZone SPA
    participant Auth as AuthService (.NET 10)
    participant DB as SQL Server (Users + RefreshTokens)

    SPA->>Auth: POST /api/auth/login (email, password)
    Auth->>DB: Verifica PasswordHash, Lockout e IsActive = 1
    Auth->>DB: INSERT RefreshTokens (SHA256(rawToken), Exp +14d)
    Auth-->>SPA: 200 ApiResponse (AccessToken JWT + rawRefreshToken)

    Note over SPA,Auth: Cuando el AccessToken vence (HTTP 401)
    SPA->>Auth: POST /api/auth/refresh (rawRefreshToken)
    Auth->>DB: BEGIN TRAN (Serializable)
    Auth->>DB: SELECT RefreshToken WHERE TokenHash = SHA256(raw)
    alt Token vigente y Users.IsActive = 1
        Auth->>DB: UPDATE RefreshToken actual (RevokedAtUtc = UtcNow, ReplacedByTokenHash = nuevoHash)
        Auth->>DB: INSERT nuevo RefreshToken (nuevoHash, Exp +14d)
        Auth->>DB: COMMIT TRAN
        Auth-->>SPA: 200 ApiResponse (Nuevo par AccessToken + RefreshToken)
    else Token revocado, expirado o usuario inactivo
        Auth-->>SPA: 401/403 ApiErrorResponse (Cierra sesion en cliente)
    end
```

---

### 4.3 Reserva de Canchas y Control de Concurrencia (`Serializable`)

Para evitar que dos usuarios reserven simultáneamente la misma cancha en horas que se cruzan (*condición de carrera*), `ReservationService` encapsula la verificación y escritura en una transacción `IsolationLevel.Serializable`:

```mermaid
sequenceDiagram
    participant User as Visitante o Cliente
    participant Res as ReservationService
    participant DB as SQL Server (Courts + ReservationRequests)

    User->>Res: POST /api/reservas (canchaId, fecha, horaInicio, cantidadHoras)
    Res->>Res: Valida fecha >= hoy, hora en punto (07:00..21:00), 1..4h y fin <= 22:00
    Res->>DB: BEGIN TRAN (IsolationLevel.Serializable)
    Res->>DB: SELECT Court + Sport WHERE Slug = canchaId
    alt Cancha o Disciplina inactiva (IsActive = 0)
        Res-->>User: 400 COURT_INACTIVE
    else Cancha operativa
        Res->>DB: SELECT Reservas del mismo CourtId y Fecha WHERE Status != Cancelada
        alt Existe cruce (Existente.Start < NuevoFin AND Existente.End > NuevoInicio)
            Res-->>User: 409 SCHEDULE_CONFLICT
        else Horario libre
            Res->>DB: INSERT ReservationRequest (Snapshots + HourlyRate + TotalAmount)
            Res->>DB: UPDATE ReservationCode = 'SZ-' + (Id + 1000)
            Res->>DB: COMMIT TRAN
            Res-->>User: 201 ApiResponse (Reserva Pendiente con codigo SZ-XXXX)
        end
    end
```

---

### 4.4 Ciclo de Vida y Máquina de Estados de una Reservación

El campo `Status` en `dbo.ReservationRequests` gobierna qué operaciones están permitidas para clientes y administradores:

```mermaid
stateDiagram-v2
    [*] --> Pendiente : POST /api/reservas

    Pendiente --> Confirmada : Admin aprueba (PUT /api/reservas/{id})
    Pendiente --> Pagada : Pago aprobado (POST /api/pagos/procesar)
    Confirmada --> Pagada : Pago aprobado (POST /api/pagos/procesar)

    Pendiente --> Cancelada : Cliente o Admin cancela (PATCH /cancelar)
    Confirmada --> Cancelada : Cliente o Admin cancela (PATCH /cancelar)

    Pagada --> [*] : Turno bloqueado (No reprogramable ni reversible)
    Cancelada --> [*] : Libera el horario en la cancha
```

**Reglas de protección del ciclo de vida:**
- **Inmutabilidad financiera (`Pagada`)**: Una reserva en estado `Pagada` no puede volver a `Pendiente`/`Cancelada` desde el CRUD ni cambiar de cancha/fecha/hora (`ALREADY_PAID` / `PAID_RESERVATION_LOCKED`), y el estado `Pagada` nunca puede asignarse manualmente sin pasar por `PaymentService` (`PAYMENT_REQUIRED`).
- **Eliminación física protegida**: `DELETE /api/reservas/{id}` (exclusivo `Admin`) verifica primero `PaymentTransactions`; si la reserva tiene cualquier intento de pago registrado (aprobado o rechazado), impide el borrado físico (`409 RESERVATION_HAS_PAYMENTS`).
- **Borrado inteligente de canchas (`DeleteCourtAsync`)**:
  - Si la cancha tiene reservas activas (`!= Cancelada`), rechaza con `409 COURT_HAS_RESERVATIONS`.
  - Si solo tiene reservas históricas `Cancelada`s, aplica **archivado lógico** (`IsActive = 0`) para no romper la llave foránea `FK_ReservationRequests_Courts_CourtId`.
  - Si nunca tuvo reservas, ejecuta el `DELETE` físico en `dbo.Courts`.

---

### 4.5 Procesamiento en Pasarela de Pago y Enmascaramiento

`PaymentService` procesa pagos por `tarjeta` o `transferencia` cumpliendo buenas prácticas de privacidad de datos:

```mermaid
sequenceDiagram
    participant SPA as PasarelaPagoModal (Vue 3)
    participant Pay as PaymentService
    participant DB as SQL Server (ReservationRequests + PaymentTransactions)

    SPA->>Pay: POST /api/pagos/procesar (reservaId, metodo, titular, tarjeta/referencia)
    Pay->>Pay: Valida formato (16 digitos, MM/AA vigente, CVV o referencia bancaria)
    Pay->>DB: BEGIN TRAN (IsolationLevel.Serializable)
    Pay->>DB: SELECT ReservationRequest WHERE ReservationCode = reservaId
    alt Ya Pagada o Cancelada
        Pay-->>SPA: 409 ALREADY_PAID / RESERVATION_CANCELLED
    else Reserva Pendiente o Confirmada
        Pay->>Pay: Enmascara cuenta (•••• 4242 o REF-XXXXXXXX) y descarta PAN/CVV
        alt Tarjeta termina en 0000 o simularFallo = true
            Pay->>DB: INSERT PaymentTransaction (Status = Rechazado, DECLINED-05, PaidAtUtc = NULL)
            Pay->>DB: COMMIT TRAN (Reserva sigue Pendiente/Confirmada)
            Pay-->>SPA: 402 PAYMENT_DECLINED
        else Pago autorizado
            Pay->>DB: INSERT PaymentTransaction (Status = Aprobado, AUTH-*, PaidAtUtc = UtcNow)
            Pay->>DB: UPDATE ReservationRequest SET Status = Pagada, UpdatedAtUtc = UtcNow
            Pay->>DB: COMMIT TRAN (Validado por indice unico filtrado Status = Aprobado)
            Pay-->>SPA: 200 ApiResponse (Comprobante PAY-XXXXXX)
        end
    end
```

---

### 4.6 Salvaguardas de Administración de Usuarios (`UserService`)

En las operaciones sobre `dbo.Users` y `dbo.UserRoles`, el sistema impone tres invariantes para evitar dejar la plataforma sin gobierno administrativo:
1. **Prohibición de auto-bloqueo (`CANNOT_DISABLE_CURRENT_ADMIN`)**: El administrador autenticado no puede desactivar su propia cuenta (`IsActive = false`) ni degradarse a `cliente`.
2. **Prohibición de auto-eliminación (`CANNOT_DELETE_CURRENT_ADMIN`)**: Un administrador no puede ejecutar `DELETE` sobre su propio `UserId`.
3. **Protección del último administrador (`LAST_ADMIN_REQUIRED`)**: No se permite eliminar ni cambiar de rol al único usuario que posea el rol `Admin` en `dbo.UserRoles`.

---

## 5. Historial de Migraciones EF Core

| # | Migración | Cambios Aplicados en SQL Server |
| :---: | :--- | :--- |
| **1** | `20261208161401_InitialIdentitySchema` | Creación inicial del esquema estándar de ASP.NET Core Identity. |
| **2** | `20261211015519_RenameIdentityTablesAndAddReservations` | Renombrado de tablas `AspNet*` a nombres limpios (`Users`, `Roles`, `UserRoles`, `UserClaims`, `RoleClaims`, `UserLogins`, `UserTokens`) y creación de la primera versión de `ReservationRequests`. |
| **3** | `20261211034148_AddSportZoneDomainTables` | Creación de `Sports`, `Courts`, `PaymentTransactions` y `RefreshTokens`; extensión de `Users` (`FullName`, `IsActive`, `CreatedAtUtc`) y `ReservationRequests` (`ReservationCode`, `CourtId`, `ContactEmail`, `HourlyRate`, `TotalAmount`, `UpdatedAtUtc`, `UserId` nullable); migración de estados previos e índices únicos filtrados. |
