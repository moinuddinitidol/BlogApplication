namespace BlogApplication.Application.Interfaces.Services;

public sealed record AccessTokenResult(string Token, DateTime ExpiresAt);

public interface ITokenService
{
    AccessTokenResult GenerateAccessToken(
        Guid userId,
        string userName,
        string email,
        string displayName,
        IEnumerable<string> roles);

    string GenerateRefreshToken();

    string HashToken(string rawToken);
}
