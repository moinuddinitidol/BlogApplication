using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Users;

namespace BlogApplication.Application.Interfaces.Repositories;

public interface IUserRepository
{
    Task<UserProfileDto?> GetProfileByIdAsync(
        Guid userId,
        Guid? viewerUserId,
        bool includeEmail,
        CancellationToken cancellationToken = default);

    Task<UserProfileDto?> GetProfileByUserNameAsync(
        string userName,
        Guid? viewerUserId,
        bool includeEmail,
        CancellationToken cancellationToken = default);

    Task<bool> ExistsAsync(Guid userId, CancellationToken cancellationToken = default);

    Task<bool> IsFollowingAsync(
        Guid followerId,
        Guid followingId,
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

    Task<IReadOnlyDictionary<Guid, UserSummaryDto>> GetUserSummariesByIdsAsync(
        IEnumerable<Guid> userIds,
        Guid? viewerUserId = null,
        CancellationToken cancellationToken = default);

    Task AddFollowAsync(
        Guid followerId,
        Guid followingId,
        CancellationToken cancellationToken = default);

    Task<bool> RemoveFollowAsync(
        Guid followerId,
        Guid followingId,
        CancellationToken cancellationToken = default);

    Task AdjustFollowCountsAsync(
        Guid followerId,
        Guid followingId,
        int delta,
        CancellationToken cancellationToken = default);
}
