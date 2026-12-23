using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Users;

namespace BlogApplication.Application.Interfaces.Services;

public interface IUserService
{
    Task<UserProfileDto> GetProfileByIdAsync(
        Guid userId,
        Guid? viewerUserId,
        bool isAdmin,
        CancellationToken cancellationToken = default);

    Task<UserProfileDto> GetProfileByUserNameAsync(
        string userName,
        Guid? viewerUserId,
        bool isAdmin,
        CancellationToken cancellationToken = default);

    Task<UserProfileDto> UpdateProfileAsync(
        Guid userId,
        UpdateUserProfileRequestDto request,
        CancellationToken cancellationToken = default);

    Task<UploadProfileImageResponseDto> UploadProfileImageAsync(
        Guid userId,
        FileUploadInput file,
        CancellationToken cancellationToken = default);

    Task FollowUserAsync(
        Guid followerId,
        Guid targetUserId,
        CancellationToken cancellationToken = default);

    Task UnfollowUserAsync(
        Guid followerId,
        Guid targetUserId,
        CancellationToken cancellationToken = default);

    Task<PagedResult<UserSummaryDto>> GetFollowersAsync(
        Guid userId,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<PagedResult<UserSummaryDto>> GetFollowingAsync(
        Guid userId,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);
}
