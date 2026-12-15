using Microsoft.EntityFrameworkCore;
using Nexus.Application.Abstractions;
using Nexus.Application.Contracts;
using Nexus.Application.Security;
using Nexus.Infrastructure.Persistence;

namespace Nexus.Infrastructure.Services;

public sealed class AuthService : IAuthService
{
    // A valid hash that never matches a real password. It keeps the response time of
    // "unknown e-mail" and "wrong password" the same, so e-mails cannot be enumerated by timing.
    private const string DummyHash = "PBKDF2-SHA256$210000$o/laXaIsz29QYI9LuZsufA==$L/cqoBlw7kd/UHEwqKILRp5/ODxnqQOG7g20uUc3hww=";

    private readonly NexusDbContext _db;

    public AuthService(NexusDbContext db) => _db = db;

    public async Task<UserInfo?> ValidateCredentialsAsync(string email, string password, CancellationToken ct)
    {
        var normalized = (email ?? "").Trim();
        var user = await _db.Users.AsNoTracking()
            .FirstOrDefaultAsync(u => u.Email == normalized && u.IsActive, ct);

        if (user is null)
        {
            PasswordHasher.Verify(password ?? "", DummyHash);
            return null;
        }

        if (!PasswordHasher.Verify(password ?? "", user.PasswordHash)) return null;

        return new UserInfo(user.UserId, user.Email, user.FullName, user.Role, user.CustomerId);
    }
}
