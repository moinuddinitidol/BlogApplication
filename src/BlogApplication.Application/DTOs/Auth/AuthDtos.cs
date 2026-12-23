namespace BlogApplication.Application.DTOs.Auth;

public sealed record RegisterRequestDto(
    string UserName,
    string Email,
    string DisplayName,
    string Password,
    string ConfirmPassword);

public sealed record LoginRequestDto(
    string EmailOrUserName,
    string Password);

public sealed record RefreshTokenRequestDto(
    string RefreshToken);

public sealed record LogoutRequestDto(
    string RefreshToken);

public sealed record ChangePasswordRequestDto(
    string CurrentPassword,
    string NewPassword,
    string ConfirmNewPassword);

public sealed record ForgotPasswordRequestDto(
    string Email);

public sealed record ResetPasswordRequestDto(
    string Email,
    string Token,
    string NewPassword,
    string ConfirmNewPassword);

public sealed record AuthResponseDto(
    Guid UserId,
    string UserName,
    string Email,
    string DisplayName,
    IReadOnlyList<string> Roles,
    string AccessToken,
    DateTime AccessTokenExpiresAt,
    string RefreshToken,
    DateTime RefreshTokenExpiresAt);

public sealed record ForgotPasswordResponseDto(
    string Message,
    string? ResetToken = null);
