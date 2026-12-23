using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.DTOs.Auth;
using BlogApplication.Application.Interfaces.Persistence;
using BlogApplication.Application.Interfaces.Services;
using BlogApplication.Domain.Constants;
using BlogApplication.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace BlogApplication.Infrastructure.Identity;

public sealed class AuthService(
    UserManager<ApplicationUser> userManager,
    ITokenService tokenService,
    IUnitOfWork unitOfWork,
    ICurrentUserService currentUserService,
    IOptions<JwtOptions> jwtOptions,
    IHostEnvironment environment,
    ILogger<AuthService> logger) : IAuthService
{
    private readonly JwtOptions _jwtOptions = jwtOptions.Value;

    public async Task<AuthResponseDto> RegisterAsync(
        RegisterRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var normalizedEmail = request.Email.Trim();
        var normalizedUserName = request.UserName.Trim();

        var existingByEmail = await userManager.FindByEmailAsync(normalizedEmail);
        if (existingByEmail is not null)
        {
            throw new ConflictException("An account with this email already exists.");
        }

        var existingByUserName = await userManager.FindByNameAsync(normalizedUserName);
        if (existingByUserName is not null)
        {
            throw new ConflictException("This username is already taken.");
        }

        var user = new ApplicationUser
        {
            UserName = normalizedUserName,
            Email = normalizedEmail,
            DisplayName = request.DisplayName.Trim()
        };

        var createResult = await userManager.CreateAsync(user, request.Password);
        if (!createResult.Succeeded)
        {
            throw new BusinessRuleException(
                "User registration failed.",
                createResult.Errors.Select(e => e.Description));
        }

        var roleResult = await userManager.AddToRoleAsync(user, AppRoles.User);
        if (!roleResult.Succeeded)
        {
            logger.LogWarning("Failed to assign default role to user {UserId}", user.Id);
            throw new BusinessRuleException(
                "Failed to assign default role to user.",
                roleResult.Errors.Select(e => e.Description));
        }

        var roles = await userManager.GetRolesAsync(user);
        return await IssueAuthTokensAsync(user, roles, currentUserService.IpAddress, cancellationToken);
    }

    public async Task<AuthResponseDto> LoginAsync(
        LoginRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var identifier = request.EmailOrUserName.Trim();
        var user = identifier.Contains('@')
            ? await userManager.FindByEmailAsync(identifier)
            : await userManager.FindByNameAsync(identifier);

        if (user is null || user.IsDeleted)
        {
            throw new UnauthorizedException("Invalid credentials.");
        }

        if (await userManager.IsLockedOutAsync(user))
        {
            throw new UnauthorizedException("Account is temporarily locked due to multiple failed login attempts.");
        }

        var isPasswordValid = await userManager.CheckPasswordAsync(user, request.Password);
        if (!isPasswordValid)
        {
            await userManager.AccessFailedAsync(user);
            throw new UnauthorizedException("Invalid credentials.");
        }

        await userManager.ResetAccessFailedCountAsync(user);

        var roles = await userManager.GetRolesAsync(user);
        return await IssueAuthTokensAsync(user, roles, currentUserService.IpAddress, cancellationToken);
    }

    public async Task<AuthResponseDto> RefreshTokenAsync(
        RefreshTokenRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var tokenHash = tokenService.HashToken(request.RefreshToken);
        var refreshTokenRepo = unitOfWork.Repository<RefreshToken>();

        var storedToken = await refreshTokenRepo.FirstOrDefaultAsync(
            rt => rt.TokenHash == tokenHash,
            trackChanges: true,
            cancellationToken);

        if (storedToken is null)
        {
            throw new UnauthorizedException("Invalid refresh token.");
        }

        var user = await userManager.FindByIdAsync(storedToken.UserId.ToString());
        if (user is null || user.IsDeleted)
        {
            throw new UnauthorizedException("User account is no longer available.");
        }

        // Token reuse detection: if a revoked token is presented again, revoke all active tokens.
        if (storedToken.IsRevoked)
        {
            logger.LogWarning("Revoked refresh token reuse detected for user {UserId}. Revoking all active tokens.", user.Id);
            await RevokeAllActiveTokensAsync(user.Id, currentUserService.IpAddress, cancellationToken);
            throw new UnauthorizedException("Refresh token has been revoked.");
        }

        if (storedToken.IsExpired)
        {
            throw new UnauthorizedException("Refresh token has expired.");
        }

        var newRawRefreshToken = tokenService.GenerateRefreshToken();
        var newRefreshTokenHash = tokenService.HashToken(newRawRefreshToken);
        var newRefreshExpiresAt = DateTime.UtcNow.AddDays(_jwtOptions.RefreshTokenExpirationDays);

        storedToken.RevokedAt = DateTime.UtcNow;
        storedToken.RevokedByIp = currentUserService.IpAddress;
        storedToken.ReplacedByTokenHash = newRefreshTokenHash;

        var replacementToken = new RefreshToken
        {
            UserId = user.Id,
            TokenHash = newRefreshTokenHash,
            ExpiresAt = newRefreshExpiresAt,
            CreatedByIp = currentUserService.IpAddress
        };

        await refreshTokenRepo.AddAsync(replacementToken, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        var roles = await userManager.GetRolesAsync(user);
        var accessToken = tokenService.GenerateAccessToken(
            user.Id,
            user.UserName ?? string.Empty,
            user.Email ?? string.Empty,
            user.DisplayName,
            roles);

        return new AuthResponseDto(
            user.Id,
            user.UserName ?? string.Empty,
            user.Email ?? string.Empty,
            user.DisplayName,
            roles.ToList(),
            accessToken.Token,
            accessToken.ExpiresAt,
            newRawRefreshToken,
            newRefreshExpiresAt);
    }

    public async Task LogoutAsync(
        LogoutRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var tokenHash = tokenService.HashToken(request.RefreshToken);
        var refreshTokenRepo = unitOfWork.Repository<RefreshToken>();

        var storedToken = await refreshTokenRepo.FirstOrDefaultAsync(
            rt => rt.TokenHash == tokenHash,
            trackChanges: true,
            cancellationToken);

        if (storedToken is null || storedToken.IsRevoked)
        {
            return;
        }

        storedToken.RevokedAt = DateTime.UtcNow;
        storedToken.RevokedByIp = currentUserService.IpAddress;
        await unitOfWork.SaveChangesAsync(cancellationToken);
    }

    public async Task ChangePasswordAsync(
        Guid userId,
        ChangePasswordRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var user = await userManager.FindByIdAsync(userId.ToString())
            ?? throw new NotFoundException("User account not found.");

        var result = await userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
        if (!result.Succeeded)
        {
            throw new BusinessRuleException(
                "Password change failed.",
                result.Errors.Select(e => e.Description));
        }

        await RevokeAllActiveTokensAsync(user.Id, currentUserService.IpAddress, cancellationToken);
    }

    public async Task<ForgotPasswordResponseDto> ForgotPasswordAsync(
        ForgotPasswordRequestDto request,
        CancellationToken cancellationToken = default)
    {
        const string genericMessage = "If an account with that email exists, a password reset instruction has been generated.";

        var user = await userManager.FindByEmailAsync(request.Email.Trim());
        if (user is null || user.IsDeleted)
        {
            return new ForgotPasswordResponseDto(genericMessage);
        }

        var resetToken = await userManager.GeneratePasswordResetTokenAsync(user);
        logger.LogInformation("Password reset requested for user {UserId}", user.Id);

        // Return token only in Development for local testing without an email provider.
        return environment.IsDevelopment()
            ? new ForgotPasswordResponseDto(genericMessage, resetToken)
            : new ForgotPasswordResponseDto(genericMessage);
    }

    public async Task ResetPasswordAsync(
        ResetPasswordRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var user = await userManager.FindByEmailAsync(request.Email.Trim())
            ?? throw new BusinessRuleException("Invalid password reset request.");

        var result = await userManager.ResetPasswordAsync(user, request.Token, request.NewPassword);
        if (!result.Succeeded)
        {
            throw new BusinessRuleException(
                "Password reset failed.",
                result.Errors.Select(e => e.Description));
        }

        await RevokeAllActiveTokensAsync(user.Id, currentUserService.IpAddress, cancellationToken);
    }

    private async Task<AuthResponseDto> IssueAuthTokensAsync(
        ApplicationUser user,
        IList<string> roles,
        string? ipAddress,
        CancellationToken cancellationToken)
    {
        var accessToken = tokenService.GenerateAccessToken(
            user.Id,
            user.UserName ?? string.Empty,
            user.Email ?? string.Empty,
            user.DisplayName,
            roles);

        var rawRefreshToken = tokenService.GenerateRefreshToken();
        var refreshTokenExpiresAt = DateTime.UtcNow.AddDays(_jwtOptions.RefreshTokenExpirationDays);

        var refreshTokenEntity = new RefreshToken
        {
            UserId = user.Id,
            TokenHash = tokenService.HashToken(rawRefreshToken),
            ExpiresAt = refreshTokenExpiresAt,
            CreatedByIp = ipAddress
        };

        await unitOfWork.Repository<RefreshToken>().AddAsync(refreshTokenEntity, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return new AuthResponseDto(
            user.Id,
            user.UserName ?? string.Empty,
            user.Email ?? string.Empty,
            user.DisplayName,
            roles.ToList(),
            accessToken.Token,
            accessToken.ExpiresAt,
            rawRefreshToken,
            refreshTokenExpiresAt);
    }

    private async Task RevokeAllActiveTokensAsync(
        Guid userId,
        string? ipAddress,
        CancellationToken cancellationToken)
    {
        var refreshTokenRepo = unitOfWork.Repository<RefreshToken>();
        var activeTokens = await refreshTokenRepo.FindAsync(
            rt => rt.UserId == userId && rt.RevokedAt == null && rt.ExpiresAt > DateTime.UtcNow,
            trackChanges: true,
            cancellationToken);

        var utcNow = DateTime.UtcNow;
        foreach (var token in activeTokens)
        {
            token.RevokedAt = utcNow;
            token.RevokedByIp = ipAddress;
        }

        if (activeTokens.Count > 0)
        {
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
    }
}
