using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using sportzoneAPI.Data.Entities;

namespace sportzoneAPI.Data;

public sealed class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
    : IdentityDbContext<ApplicationUser>(options)
{
    public DbSet<ReservationRequest> ReservationRequests => Set<ReservationRequest>();
    public DbSet<Sport> Sports => Set<Sport>();
    public DbSet<Court> Courts => Set<Court>();
    public DbSet<PaymentTransaction> PaymentTransactions => Set<PaymentTransaction>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<ApplicationUser>().ToTable("Users");
        builder.Entity<IdentityRole>().ToTable("Roles");
        builder.Entity<IdentityUserClaim<string>>().ToTable("UserClaims");
        builder.Entity<IdentityRoleClaim<string>>().ToTable("RoleClaims");
        builder.Entity<IdentityUserLogin<string>>().ToTable("UserLogins");
        builder.Entity<IdentityUserRole<string>>().ToTable("UserRoles");
        builder.Entity<IdentityUserToken<string>>().ToTable("UserTokens");

        builder.Entity<ApplicationUser>(entity =>
        {
            entity.Property(user => user.FullName).HasMaxLength(120).IsRequired();
            entity.Property(user => user.IsActive).HasDefaultValue(true);
            entity.Property(user => user.CreatedAtUtc).HasDefaultValueSql("SYSUTCDATETIME()");
            entity.HasMany<ReservationRequest>().WithOne(request => request.User)
                .HasForeignKey(request => request.UserId).OnDelete(DeleteBehavior.SetNull);
        });

        builder.Entity<Sport>(entity =>
        {
            entity.ToTable("Sports");
            entity.Property(sport => sport.Slug).HasMaxLength(80).IsRequired();
            entity.Property(sport => sport.Name).HasMaxLength(100).IsRequired();
            entity.Property(sport => sport.ImageUrl).HasMaxLength(500);
            entity.Property(sport => sport.ImageAlt).HasMaxLength(200);
            entity.HasIndex(sport => sport.Slug).IsUnique();
        });

        builder.Entity<Court>(entity =>
        {
            entity.ToTable("Courts");
            entity.Property(court => court.Slug).HasMaxLength(100).IsRequired();
            entity.Property(court => court.Name).HasMaxLength(120).IsRequired();
            entity.Property(court => court.HourlyRate).HasPrecision(10, 2);
            entity.Property(court => court.Description).HasMaxLength(500);
            entity.HasIndex(court => court.Slug).IsUnique();
            entity.HasIndex(court => court.Name).IsUnique();
            entity.HasOne(court => court.Sport).WithMany(sport => sport.Courts)
                .HasForeignKey(court => court.SportId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<ReservationRequest>(entity =>
        {
            entity.Property(request => request.ContactName).HasMaxLength(120).IsRequired();
            entity.Property(request => request.ContactPhone).HasMaxLength(30).IsRequired();
            entity.Property(request => request.ReservationCode).HasMaxLength(20);
            entity.Property(request => request.HourlyRate).HasPrecision(10, 2);
            entity.Property(request => request.TotalAmount).HasPrecision(10, 2);
            entity.Property(request => request.LegacySport).HasColumnName("Sport").HasMaxLength(80);
            entity.Property(request => request.LegacyCourt).HasColumnName("Court").HasMaxLength(120);
            entity.Property(request => request.Status).HasConversion<string>().HasMaxLength(20);
            entity.HasIndex(request => request.ReservationCode).IsUnique().HasFilter("[ReservationCode] IS NOT NULL");
            entity.HasIndex(request => new { request.CourtId, request.ReservationDate, request.StartTime });
            entity.HasOne(request => request.CourtEntity).WithMany(court => court.Reservations)
                .HasForeignKey(request => request.CourtId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<PaymentTransaction>(entity =>
        {
            entity.ToTable("PaymentTransactions");
            entity.Property(payment => payment.PaymentCode).HasMaxLength(20).IsRequired();
            entity.Property(payment => payment.Amount).HasPrecision(10, 2);
            entity.Property(payment => payment.PaymentMethod).HasMaxLength(20).IsRequired();
            entity.Property(payment => payment.AccountHolder).HasMaxLength(120).IsRequired();
            entity.Property(payment => payment.MaskedAccount).HasMaxLength(32).IsRequired();
            entity.Property(payment => payment.Status).HasMaxLength(20).IsRequired();
            entity.Property(payment => payment.AuthorizationCode).HasMaxLength(32).IsRequired();
            entity.Property(payment => payment.ProcessedAtUtc).IsRequired();
            entity.HasIndex(payment => payment.PaymentCode).IsUnique();
            entity.HasIndex(payment => payment.ReservationRequestId).IsUnique().HasFilter("[Status] = 'Aprobado'");
            entity.HasOne(payment => payment.Reservation).WithMany(request => request.Payments)
                .HasForeignKey(payment => payment.ReservationRequestId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne<ApplicationUser>().WithMany().HasForeignKey(payment => payment.UserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        builder.Entity<RefreshToken>(entity =>
        {
            entity.ToTable("RefreshTokens");
            entity.Property(token => token.TokenHash).HasMaxLength(64).IsRequired();
            entity.Property(token => token.ReplacedByTokenHash).HasMaxLength(64);
            entity.HasIndex(token => token.TokenHash).IsUnique();
            entity.HasOne(token => token.User).WithMany().HasForeignKey(token => token.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}