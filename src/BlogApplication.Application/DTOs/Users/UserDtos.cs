namespace BlogApplication.Application.DTOs.Users;

public sealed record UserProfileDto(
    Guid Id,
    string UserName,
    string? Email,
    string DisplayName,
    string? Bio,
    string? ProfileImageUrl,
    int FollowersCount,
    int FollowingCount,
    int PostsCount,
    bool IsFollowing,
    DateTime CreatedAt);

public sealed record UserSummaryDto(
    Guid Id,
    string UserName,
    string DisplayName,
    string? ProfileImageUrl,
    bool IsFollowedByCurrentUser);

public sealed record UpdateUserProfileRequestDto(
    string DisplayName,
    string? Bio);

public sealed record UploadProfileImageResponseDto(
    string ProfileImageUrl);
