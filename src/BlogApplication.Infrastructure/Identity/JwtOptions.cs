using Microsoft.Extensions.Options;

namespace BlogApplication.Infrastructure.Identity;

public sealed class JwtOptions
{
    public const string SectionName = "Jwt";

    public string Issuer { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;
    public string SecretKey { get; set; } = string.Empty;
    public int AccessTokenExpirationMinutes { get; set; } = 15;
    public int RefreshTokenExpirationDays { get; set; } = 7;
}

public sealed class JwtOptionsValidator : IValidateOptions<JwtOptions>
{
    public ValidateOptionsResult Validate(string? name, JwtOptions options)
    {
        var failures = new List<string>();

        if (string.IsNullOrWhiteSpace(options.Issuer))
        {
            failures.Add("Jwt:Issuer must be configured.");
        }

        if (string.IsNullOrWhiteSpace(options.Audience))
        {
            failures.Add("Jwt:Audience must be configured.");
        }

        if (string.IsNullOrWhiteSpace(options.SecretKey) || options.SecretKey.Length < 32)
        {
            failures.Add("Jwt:SecretKey must be configured and at least 32 characters long.");
        }

        if (options.AccessTokenExpirationMinutes is <= 0 or > 1440)
        {
            failures.Add("Jwt:AccessTokenExpirationMinutes must be between 1 and 1440.");
        }

        if (options.RefreshTokenExpirationDays is <= 0 or > 90)
        {
            failures.Add("Jwt:RefreshTokenExpirationDays must be between 1 and 90.");
        }

        return failures.Count > 0
            ? ValidateOptionsResult.Fail(failures)
            : ValidateOptionsResult.Success;
    }
}
