using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Users;
using BlogApplication.Application.Interfaces.Repositories;
using BlogApplication.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace BlogApplication.Infrastructure.Persistence.Repositories;

public sealed class UserRepository(ApplicationDbContext context) : IUserRepository
{
    private readonly ApplicationDbContext _context = context ?? throw new ArgumentNullException(nameof(context));

    public async Task<UserProfileDto?> GetProfileByIdAsync(
        Guid userId,
        Guid? viewerUserId,
        bool includeEmail,
        CancellationToken cancellationToken = default)
    {
        return await _context.Users
            .AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => new UserProfileDto(
                u.Id,
                u.UserName ?? string.Empty,
                includeEmail ? u.Email : null,
                u.DisplayName,
                u.Bio,
                u.ProfileImageUrl,
                u.FollowersCount,
                u.FollowingCount,
                u.PostsCount,
                viewerUserId.HasValue && _context.UserFollows.Any(
                    f => f.FollowerId == viewerUserId.Value && f.FollowingId == u.Id),
                u.CreatedAt))
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<UserProfileDto?> GetProfileByUserNameAsync(
        string userName,
        Guid? viewerUserId,
        bool includeEmail,
        CancellationToken cancellationToken = default)
    {
        var normalized = userName.Trim().ToUpperInvariant();

        return await _context.Users
            .AsNoTracking()
            .Where(u => u.NormalizedUserName == normalized)
            .Select(u => new UserProfileDto(
                u.Id,
                u.UserName ?? string.Empty,
                includeEmail ? u.Email : null,
                u.DisplayName,
                u.Bio,
                u.ProfileImageUrl,
                u.FollowersCount,
                u.FollowingCount,
                u.PostsCount,
                viewerUserId.HasValue && _context.UserFollows.Any(
                    f => f.FollowerId == viewerUserId.Value && f.FollowingId == u.Id),
                u.CreatedAt))
            .FirstOrDefaultAsync(cancellationToken);
    }

    public Task<bool> ExistsAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        return _context.Users
            .AsNoTracking()
            .AnyAsync(u => u.Id == userId, cancellationToken);
    }

    public Task<bool> IsFollowingAsync(
        Guid followerId,
        Guid followingId,
        CancellationToken cancellationToken = default)
    {
        return _context.UserFollows
            .AsNoTracking()
            .AnyAsync(f => f.FollowerId == followerId && f.FollowingId == followingId, cancellationToken);
    }

    public async Task<PagedResult<UserSummaryDto>> GetFollowersAsync(
        Guid userId,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        var baseQuery = _context.UserFollows
            .AsNoTracking()
            .Where(f => f.FollowingId == userId)
            .Join(
                _context.Users.AsNoTracking(),
                follow => follow.FollowerId,
                user => user.Id,
                (follow, user) => new { follow.CreatedAt, User = user });

        var totalRecords = await baseQuery.CountAsync(cancellationToken);

        var items = await baseQuery
            .OrderByDescending(x => x.CreatedAt)
            .Skip((pagination.PageNumber - 1) * pagination.PageSize)
            .Take(pagination.PageSize)
            .Select(x => new UserSummaryDto(
                x.User.Id,
                x.User.UserName ?? string.Empty,
                x.User.DisplayName,
                x.User.ProfileImageUrl,
                viewerUserId.HasValue && _context.UserFollows.Any(
                    vf => vf.FollowerId == viewerUserId.Value && vf.FollowingId == x.User.Id)))
            .ToListAsync(cancellationToken);

        return PagedResult<UserSummaryDto>.Create(items, pagination.PageNumber, pagination.PageSize, totalRecords);
    }

    public async Task<PagedResult<UserSummaryDto>> GetFollowingAsync(
        Guid userId,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        var baseQuery = _context.UserFollows
            .AsNoTracking()
            .Where(f => f.FollowerId == userId)
            .Join(
                _context.Users.AsNoTracking(),
                follow => follow.FollowingId,
                user => user.Id,
                (follow, user) => new { follow.CreatedAt, User = user });

        var totalRecords = await baseQuery.CountAsync(cancellationToken);

        var items = await baseQuery
            .OrderByDescending(x => x.CreatedAt)
            .Skip((pagination.PageNumber - 1) * pagination.PageSize)
            .Take(pagination.PageSize)
            .Select(x => new UserSummaryDto(
                x.User.Id,
                x.User.UserName ?? string.Empty,
                x.User.DisplayName,
                x.User.ProfileImageUrl,
                viewerUserId.HasValue && _context.UserFollows.Any(
                    vf => vf.FollowerId == viewerUserId.Value && vf.FollowingId == x.User.Id)))
            .ToListAsync(cancellationToken);

        return PagedResult<UserSummaryDto>.Create(items, pagination.PageNumber, pagination.PageSize, totalRecords);
    }

    public async Task<IReadOnlyDictionary<Guid, UserSummaryDto>> GetUserSummariesByIdsAsync(
        IEnumerable<Guid> userIds,
        Guid? viewerUserId = null,
        CancellationToken cancellationToken = default)
    {
        var distinctIds = userIds.Distinct().ToList();
        if (distinctIds.Count == 0)
        {
            return new Dictionary<Guid, UserSummaryDto>();
        }

        var summaries = await _context.Users
            .AsNoTracking()
            .Where(u => distinctIds.Contains(u.Id))
            .Select(u => new UserSummaryDto(
                u.Id,
                u.UserName ?? string.Empty,
                u.DisplayName,
                u.ProfileImageUrl,
                viewerUserId.HasValue && _context.UserFollows.Any(
                    f => f.FollowerId == viewerUserId.Value && f.FollowingId == u.Id)))
            .ToListAsync(cancellationToken);

        return summaries.ToDictionary(s => s.Id);
    }

    public async Task AddFollowAsync(
        Guid followerId,
        Guid followingId,
        CancellationToken cancellationToken = default)
    {
        var existing = await _context.UserFollows
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(f => f.FollowerId == followerId && f.FollowingId == followingId, cancellationToken);

        if (existing is not null)
        {
            existing.IsDeleted = false;
            existing.DeletedAt = null;
            existing.CreatedAt = DateTime.UtcNow;
            return;
        }

        var follow = new UserFollow
        {
            FollowerId = followerId,
            FollowingId = followingId,
            CreatedAt = DateTime.UtcNow
        };

        await _context.UserFollows.AddAsync(follow, cancellationToken);
    }

    public async Task<bool> RemoveFollowAsync(
        Guid followerId,
        Guid followingId,
        CancellationToken cancellationToken = default)
    {
        var existing = await _context.UserFollows
            .FirstOrDefaultAsync(f => f.FollowerId == followerId && f.FollowingId == followingId, cancellationToken);

        if (existing is null)
        {
            return false;
        }

        existing.IsDeleted = true;
        existing.DeletedAt = DateTime.UtcNow;
        return true;
    }

    public async Task AdjustFollowCountsAsync(
        Guid followerId,
        Guid followingId,
        int delta,
        CancellationToken cancellationToken = default)
    {
        var follower = await _context.Users.FirstOrDefaultAsync(u => u.Id == followerId, cancellationToken);
        var following = await _context.Users.FirstOrDefaultAsync(u => u.Id == followingId, cancellationToken);

        if (follower is not null)
        {
            follower.FollowingCount = Math.Max(0, follower.FollowingCount + delta);
        }

        if (following is not null)
        {
            following.FollowersCount = Math.Max(0, following.FollowersCount + delta);
        }
    }
}
