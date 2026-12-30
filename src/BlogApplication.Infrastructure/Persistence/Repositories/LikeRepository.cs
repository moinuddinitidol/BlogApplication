using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Users;
using BlogApplication.Application.Interfaces.Repositories;
using BlogApplication.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace BlogApplication.Infrastructure.Persistence.Repositories;

public sealed class LikeRepository(ApplicationDbContext context) : ILikeRepository
{
    private readonly ApplicationDbContext _context = context ?? throw new ArgumentNullException(nameof(context));

    public Task<bool> HasLikedPostAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default)
    {
        return _context.PostLikes
            .AsNoTracking()
            .AnyAsync(pl => pl.PostId == postId && pl.UserId == userId, cancellationToken);
    }

    public async Task AddPostLikeAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default)
    {
        var existing = await _context.PostLikes
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(pl => pl.PostId == postId && pl.UserId == userId, cancellationToken);

        if (existing is not null)
        {
            existing.IsDeleted = false;
            existing.DeletedAt = null;
            existing.CreatedAt = DateTime.UtcNow;
            return;
        }

        await _context.PostLikes.AddAsync(new PostLike
        {
            PostId = postId,
            UserId = userId,
            CreatedAt = DateTime.UtcNow
        }, cancellationToken);
    }

    public async Task<bool> RemovePostLikeAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default)
    {
        var existing = await _context.PostLikes
            .FirstOrDefaultAsync(pl => pl.PostId == postId && pl.UserId == userId, cancellationToken);

        if (existing is null)
        {
            return false;
        }

        existing.IsDeleted = true;
        existing.DeletedAt = DateTime.UtcNow;
        return true;
    }

    public async Task<int> AdjustPostLikeCountAsync(Guid postId, int delta, CancellationToken cancellationToken = default)
    {
        var post = await _context.Posts.FirstOrDefaultAsync(p => p.Id == postId, cancellationToken);
        if (post is null)
        {
            return 0;
        }

        post.LikeCount = Math.Max(0, post.LikeCount + delta);
        return post.LikeCount;
    }

    public async Task<PagedResult<UserSummaryDto>> GetUsersWhoLikedPostAsync(
        Guid postId,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        var baseQuery = _context.PostLikes
            .AsNoTracking()
            .Where(pl => pl.PostId == postId)
            .Join(
                _context.Users.AsNoTracking(),
                like => like.UserId,
                user => user.Id,
                (like, user) => new LikeWithUser { CreatedAt = like.CreatedAt, User = user });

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
                    f => f.FollowerId == viewerUserId.Value && f.FollowingId == x.User.Id)))
            .ToListAsync(cancellationToken);

        return PagedResult<UserSummaryDto>.Create(items, pagination.PageNumber, pagination.PageSize, totalRecords);
    }

    public Task<bool> HasLikedCommentAsync(Guid commentId, Guid userId, CancellationToken cancellationToken = default)
    {
        return _context.CommentLikes
            .AsNoTracking()
            .AnyAsync(cl => cl.CommentId == commentId && cl.UserId == userId, cancellationToken);
    }

    public async Task AddCommentLikeAsync(Guid commentId, Guid userId, CancellationToken cancellationToken = default)
    {
        var existing = await _context.CommentLikes
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(cl => cl.CommentId == commentId && cl.UserId == userId, cancellationToken);

        if (existing is not null)
        {
            existing.IsDeleted = false;
            existing.DeletedAt = null;
            existing.CreatedAt = DateTime.UtcNow;
            return;
        }

        await _context.CommentLikes.AddAsync(new CommentLike
        {
            CommentId = commentId,
            UserId = userId,
            CreatedAt = DateTime.UtcNow
        }, cancellationToken);
    }

    public async Task<bool> RemoveCommentLikeAsync(Guid commentId, Guid userId, CancellationToken cancellationToken = default)
    {
        var existing = await _context.CommentLikes
            .FirstOrDefaultAsync(cl => cl.CommentId == commentId && cl.UserId == userId, cancellationToken);

        if (existing is null)
        {
            return false;
        }

        existing.IsDeleted = true;
        existing.DeletedAt = DateTime.UtcNow;
        return true;
    }

    public async Task<int> AdjustCommentLikeCountAsync(Guid commentId, int delta, CancellationToken cancellationToken = default)
    {
        var comment = await _context.Comments.FirstOrDefaultAsync(c => c.Id == commentId, cancellationToken);
        if (comment is null)
        {
            return 0;
        }

        comment.LikeCount = Math.Max(0, comment.LikeCount + delta);
        return comment.LikeCount;
    }

    private sealed class LikeWithUser
    {
        public DateTime CreatedAt { get; init; }
        public Identity.ApplicationUser User { get; init; } = null!;
    }
}
