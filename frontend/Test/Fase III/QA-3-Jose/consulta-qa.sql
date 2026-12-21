USE SportZone;
SELECT TOP 10 ReservationCode, ContactName, ContactPhone, ReservationDate,
       StartTime, Hours, TotalAmount, Status, CreatedAtUtc, UpdatedAtUtc
FROM dbo.ReservationRequests
ORDER BY Id DESC;
