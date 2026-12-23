using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Posts;
using BlogApplication.Application.Interfaces.Repositories;
using BlogApplication.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace BlogApplication.Infrastructure.Persistence.Repositories;

public sealed class PostRepository(ApplicationDbContext context)
    : GenericRepository<Post>(context), IPostRepository
{
    public async Task<PostDto?> GetPostDtoByIdAsync(
        Guid postId,
        Guid? viewerUserId,
        CancellationToken cancellationToken = default)
    {
        return await Context.Posts
            .AsNoTracking()
            .Where(p => p.Id == postId)
            .Join(
                Context.Users.AsNoTracking(),
                post => post.UserId,
                user => user.Id,
                (post, user) => new { Post = post, Author = user })
            .Select(x => new PostDto(
                x.Post.Id,
                x.Post.Title,
                x.Post.Content,
                new PostAuthorDto(
                    x.Author.Id,
                    x.Author.UserName ?? string.Empty,
                    x.Author.DisplayName,
                    x.Author.ProfileImageUrl),
                x.Post.Images
                    .OrderBy(i => i.DisplayOrder)
                    .Select(i => new PostImageDto(i.Id, i.ImageUrl, i.AltText, i.DisplayOrder))
                    .ToList(),
                x.Post.PostCategories
                    .Select(pc => new CategoryDto(
                        pc.Category.Id,
                        pc.Category.Name,
                        pc.Category.Slug,
                        pc.Category.Description,
                        pc.Category.PostCategories.Count))
                    .ToList(),
                x.Post.PostHashtags
                    .Select(ph => ph.Hashtag.Name)
                    .ToList(),
                x.Post.LikeCount,
                x.Post.CommentCount,
                x.Post.ViewCount,
                viewerUserId.HasValue && x.Post.Likes.Any(l => l.UserId == viewerUserId.Value),
                x.Post.CreatedAt,
                x.Post.UpdatedAt))
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<Post?> GetPostWithDetailsAsync(
        Guid postId,
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
    {
        var query = trackChanges ? Context.Posts.AsQueryable() : Context.Posts.AsNoTracking();

        return await query
            .Include(p => p.Images)
            .Include(p => p.PostCategories)
            .Include(p => p.PostHashtags)
            .FirstOrDefaultAsync(p => p.Id == postId, cancellationToken);
    }

    public async Task<PagedResult<PostListItemDto>> SearchPostsAsync(
        PostQueryParams queryParams,
        Guid? viewerUserId,
        CancellationToken cancellationToken = default)
    {
        var query = BuildBaseQuery();

        if (!string.IsNullOrWhiteSpace(queryParams.Search))
        {
            var term = queryParams.Search.Trim();
            query = query.Where(x =>
                x.Post.Title.Contains(term)
                || x.Post.Content.Contains(term)
                || (x.Author.UserName != null && x.Author.UserName.Contains(term)));
        }

        if (queryParams.CategoryId.HasValue)
        {
            var categoryId = queryParams.CategoryId.Value;
            query = query.Where(x => x.Post.PostCategories.Any(pc => pc.CategoryId == categoryId));
        }

        if (!string.IsNullOrWhiteSpace(queryParams.CategorySlug))
        {
            var slug = queryParams.CategorySlug.Trim().ToLowerInvariant();
            query = query.Where(x => x.Post.PostCategories.Any(pc => pc.Category.Slug == slug));
        }

        if (queryParams.AuthorId.HasValue)
        {
            var authorId = queryParams.AuthorId.Value;
            query = query.Where(x => x.Post.UserId == authorId);
        }

        if (!string.IsNullOrWhiteSpace(queryParams.AuthorUserName))
        {
            var normalizedUserName = queryParams.AuthorUserName.Trim().ToUpperInvariant();
            query = query.Where(x => x.Author.NormalizedUserName == normalizedUserName);
        }

        if (!string.IsNullOrWhiteSpace(queryParams.Hashtag))
        {
            var normalizedTag = queryParams.Hashtag.Trim().TrimStart('#').ToLowerInvariant();
            query = query.Where(x => x.Post.PostHashtags.Any(ph => ph.Hashtag.NormalizedName == normalizedTag));
        }

        if (queryParams.FromDate.HasValue)
        {
            var fromDate = queryParams.FromDate.Value;
            query = query.Where(x => x.Post.CreatedAt >= fromDate);
        }

        if (queryParams.ToDate.HasValue)
        {
            var toDate = queryParams.ToDate.Value;
            query = query.Where(x => x.Post.CreatedAt <= toDate);
        }

        var totalRecords = await query.CountAsync(cancellationToken);

        var sortedQuery = ApplySorting(query, queryParams.SortBy, queryParams.SortDirection);
        var items = await ProjectPagedAsync(sortedQuery, queryParams, viewerUserId, cancellationToken);

        return PagedResult<PostListItemDto>.Create(items, queryParams.PageNumber, queryParams.PageSize, totalRecords);
    }

    public async Task<PagedResult<PostListItemDto>> GetFollowingFeedAsync(
        Guid userId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        var query = BuildBaseQuery()
            .Where(x => Context.UserFollows.Any(
                f => f.FollowerId == userId && f.FollowingId == x.Post.UserId));

        var totalRecords = await query.CountAsync(cancellationToken);
        var sortedQuery = query.OrderByDescending(x => x.Post.CreatedAt);
        var items = await ProjectPagedAsync(sortedQuery, pagination, userId, cancellationToken);

        return PagedResult<PostListItemDto>.Create(items, pagination.PageNumber, pagination.PageSize, totalRecords);
    }

    public async Task<PagedResult<PostListItemDto>> GetTrendingPostsAsync(
        Guid? viewerUserId,
        PaginationParams pagination,
        int lookbackDays = 7,
        CancellationToken cancellationToken = default)
    {
        var cutoff = DateTime.UtcNow.AddDays(-Math.Max(1, lookbackDays));
        var query = BuildBaseQuery().Where(x => x.Post.CreatedAt >= cutoff);

        var totalRecords = await query.CountAsync(cancellationToken);
        var sortedQuery = query
            .OrderByDescending(x => x.Post.LikeCount * 3 + x.Post.CommentCount * 4 + x.Post.ViewCount)
            .ThenByDescending(x => x.Post.CreatedAt);

        var items = await ProjectPagedAsync(sortedQuery, pagination, viewerUserId, cancellationToken);

        return PagedResult<PostListItemDto>.Create(items, pagination.PageNumber, pagination.PageSize, totalRecords);
    }

    public async Task<PagedResult<PostListItemDto>> GetPopularPostsAsync(
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        var query = BuildBaseQuery();
        var totalRecords = await query.CountAsync(cancellationToken);

        var sortedQuery = query
            .OrderByDescending(x => x.Post.LikeCount + x.Post.CommentCount + x.Post.ViewCount)
            .ThenByDescending(x => x.Post.CreatedAt);

        var items = await ProjectPagedAsync(sortedQuery, pagination, viewerUserId, cancellationToken);

        return PagedResult<PostListItemDto>.Create(items, pagination.PageNumber, pagination.PageSize, totalRecords);
    }

    public async Task<PagedResult<PostListItemDto>> GetMostViewedPostsAsync(
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        var query = BuildBaseQuery();
        var totalRecords = await query.CountAsync(cancellationToken);

        var sortedQuery = query
            .OrderByDescending(x => x.Post.ViewCount)
            .ThenByDescending(x => x.Post.CreatedAt);

        var items = await ProjectPagedAsync(sortedQuery, pagination, viewerUserId, cancellationToken);

        return PagedResult<PostListItemDto>.Create(items, pagination.PageNumber, pagination.PageSize, totalRecords);
    }

    public async Task<bool> TryRecordViewAsync(
        Guid postId,
        Guid? userId,
        string? ipAddress,
        string? userAgent,
        CancellationToken cancellationToken = default)
    {
        var utcNow = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(utcNow);
        var normalizedIp = string.IsNullOrWhiteSpace(ipAddress) ? null : ipAddress.Trim();

        if (!userId.HasValue && normalizedIp is null)
        {
            return false;
        }

        var alreadyViewed = userId.HasValue
            ? await Context.PostViews.AsNoTracking().AnyAsync(
                v => v.PostId == postId && v.UserId == userId.Value && v.ViewedDate == today,
                cancellationToken)
            : await Context.PostViews.AsNoTracking().AnyAsync(
                v => v.PostId == postId && v.UserId == null && v.ViewerIpAddress == normalizedIp && v.ViewedDate == today,
                cancellationToken);

        if (alreadyViewed)
        {
            return false;
        }

        var view = new PostView
        {
            PostId = postId,
            UserId = userId,
            ViewerIpAddress = userId.HasValue ? null : normalizedIp,
            UserAgent = string.IsNullOrWhiteSpace(userAgent)
                ? null
                : userAgent.Length > 512 ? userAgent[..512] : userAgent,
            ViewedDate = today,
            ViewedAt = utcNow
        };

        await Context.PostViews.AddAsync(view, cancellationToken);

        var post = await Context.Posts.FirstOrDefaultAsync(p => p.Id == postId, cancellationToken);
        if (post is not null)
        {
            post.ViewCount += 1;
        }

        return true;
    }

    public async Task AdjustUserPostCountAsync(
        Guid userId,
        int delta,
        CancellationToken cancellationToken = default)
    {
        var user = await Context.Users.FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);
        if (user is not null)
        {
            user.PostsCount = Math.Max(0, user.PostsCount + delta);
        }
    }

    private IQueryable<PostWithAuthor> BuildBaseQuery()
    {
        return Context.Posts
            .AsNoTracking()
            .Join(
                Context.Users.AsNoTracking(),
                post => post.UserId,
                user => user.Id,
                (post, user) => new PostWithAuthor { Post = post, Author = user });
    }

    private static IQueryable<PostWithAuthor> ApplySorting(
        IQueryable<PostWithAuthor> query,
        string? sortBy,
        string? sortDirection)
    {
        var isAsc = string.Equals(sortDirection, "asc", StringComparison.OrdinalIgnoreCase);
        var key = sortBy?.Trim().ToLowerInvariant();

        return key switch
        {
            "oldest" => query.OrderBy(x => x.Post.CreatedAt),
            "newest" => query.OrderByDescending(x => x.Post.CreatedAt),
            "likes" => isAsc
                ? query.OrderBy(x => x.Post.LikeCount).ThenByDescending(x => x.Post.CreatedAt)
                : query.OrderByDescending(x => x.Post.LikeCount).ThenByDescending(x => x.Post.CreatedAt),
            "views" => isAsc
                ? query.OrderBy(x => x.Post.ViewCount).ThenByDescending(x => x.Post.CreatedAt)
                : query.OrderByDescending(x => x.Post.ViewCount).ThenByDescending(x => x.Post.CreatedAt),
            "comments" => isAsc
                ? query.OrderBy(x => x.Post.CommentCount).ThenByDescending(x => x.Post.CreatedAt)
                : query.OrderByDescending(x => x.Post.CommentCount).ThenByDescending(x => x.Post.CreatedAt),
            "createdat" => isAsc
                ? query.OrderBy(x => x.Post.CreatedAt)
                : query.OrderByDescending(x => x.Post.CreatedAt),
            _ => query.OrderByDescending(x => x.Post.CreatedAt)
        };
    }

    private static async Task<IReadOnlyList<PostListItemDto>> ProjectPagedAsync(
        IQueryable<PostWithAuthor> query,
        PaginationParams pagination,
        Guid? viewerUserId,
        CancellationToken cancellationToken)
    {
        return await query
            .Skip((pagination.PageNumber - 1) * pagination.PageSize)
            .Take(pagination.PageSize)
            .Select(x => new PostListItemDto(
                x.Post.Id,
                x.Post.Title,
                x.Post.Content.Length > 200 ? x.Post.Content.Substring(0, 200) : x.Post.Content,
                new PostAuthorDto(
                    x.Author.Id,
                    x.Author.UserName ?? string.Empty,
                    x.Author.DisplayName,
                    x.Author.ProfileImageUrl),
                x.Post.Images
                    .OrderBy(i => i.DisplayOrder)
                    .Select(i => i.ImageUrl)
                    .FirstOrDefault(),
                x.Post.Images.Count,
                x.Post.PostCategories
                    .Select(pc => pc.Category.Name)
                    .ToList(),
                x.Post.PostHashtags
                    .Select(ph => ph.Hashtag.Name)
                    .ToList(),
                x.Post.LikeCount,
                x.Post.CommentCount,
                x.Post.ViewCount,
                viewerUserId.HasValue && x.Post.Likes.Any(l => l.UserId == viewerUserId.Value),
                x.Post.CreatedAt))
            .ToListAsync(cancellationToken);
    }

    private sealed class PostWithAuthor
    {
        public Post Post { get; init; } = null!;
        public Identity.ApplicationUser Author { get; init; } = null!;
    }
}
