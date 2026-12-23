using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Comments;
using BlogApplication.Application.Interfaces.Repositories;
using BlogApplication.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace BlogApplication.Infrastructure.Persistence.Repositories;

public sealed class CommentRepository(ApplicationDbContext context)
    : GenericRepository<Comment>(context), ICommentRepository
{
    public Task<Comment?> GetByIdIncludingDeletedAsync(
        Guid commentId,
        bool trackChanges = false,
        CancellationToken cancellationToken = default)
    {
        var query = trackChanges
            ? Context.Comments.IgnoreQueryFilters()
            : Context.Comments.IgnoreQueryFilters().AsNoTracking();

        return query.FirstOrDefaultAsync(c => c.Id == commentId, cancellationToken);
    }

    public async Task<CommentDto?> GetCommentDtoByIdAsync(
        Guid commentId,
        Guid? viewerUserId,
        CancellationToken cancellationToken = default)
    {
        return await Context.Comments
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(c => c.Id == commentId)
            .Join(
                Context.Users.IgnoreQueryFilters().AsNoTracking(),
                comment => comment.UserId,
                user => user.Id,
                (comment, user) => new CommentWithAuthor { Comment = comment, Author = user })
            .Select(x => new CommentDto(
                x.Comment.Id,
                x.Comment.PostId,
                x.Comment.ParentCommentId,
                new CommentAuthorDto(
                    x.Author.Id,
                    x.Author.UserName ?? string.Empty,
                    x.Author.DisplayName,
                    x.Author.ProfileImageUrl),
                x.Comment.IsDeleted ? "[deleted]" : x.Comment.Content,
                x.Comment.Depth,
                x.Comment.LikeCount,
                Context.Comments.IgnoreQueryFilters().Count(r => r.ParentCommentId == x.Comment.Id && !r.IsDeleted),
                viewerUserId.HasValue && x.Comment.Likes.Any(l => l.UserId == viewerUserId.Value),
                x.Comment.IsDeleted,
                x.Comment.CreatedAt,
                x.Comment.UpdatedAt))
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<PagedResult<CommentDto>> GetTopLevelCommentsByPostAsync(
        Guid postId,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        // Include soft-deleted top-level comments only when they still have active replies
        // so the nested comment hierarchy is preserved.
        var query = Context.Comments
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(c => c.PostId == postId && c.ParentCommentId == null &&
                        (!c.IsDeleted || Context.Comments.IgnoreQueryFilters().Any(r => r.ParentCommentId == c.Id && !r.IsDeleted)))
            .Join(
                Context.Users.IgnoreQueryFilters().AsNoTracking(),
                comment => comment.UserId,
                user => user.Id,
                (comment, user) => new CommentWithAuthor { Comment = comment, Author = user });

        var totalRecords = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(x => x.Comment.CreatedAt)
            .Skip((pagination.PageNumber - 1) * pagination.PageSize)
            .Take(pagination.PageSize)
            .Select(x => new CommentDto(
                x.Comment.Id,
                x.Comment.PostId,
                x.Comment.ParentCommentId,
                new CommentAuthorDto(
                    x.Author.Id,
                    x.Author.UserName ?? string.Empty,
                    x.Author.DisplayName,
                    x.Author.ProfileImageUrl),
                x.Comment.IsDeleted ? "[deleted]" : x.Comment.Content,
                x.Comment.Depth,
                x.Comment.LikeCount,
                Context.Comments.IgnoreQueryFilters().Count(r => r.ParentCommentId == x.Comment.Id && !r.IsDeleted),
                viewerUserId.HasValue && x.Comment.Likes.Any(l => l.UserId == viewerUserId.Value),
                x.Comment.IsDeleted,
                x.Comment.CreatedAt,
                x.Comment.UpdatedAt))
            .ToListAsync(cancellationToken);

        return PagedResult<CommentDto>.Create(items, pagination.PageNumber, pagination.PageSize, totalRecords);
    }

    public async Task<IReadOnlyList<CommentTreeDto>> GetRepliesTreeAsync(
        Guid parentCommentId,
        Guid? viewerUserId,
        CancellationToken cancellationToken = default)
    {
        var root = await Context.Comments
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Select(c => new { c.Id, c.PostId })
            .FirstOrDefaultAsync(c => c.Id == parentCommentId, cancellationToken);

        if (root is null)
        {
            return [];
        }

        // Load all comments for this post once (scoped to a single post) and build the tree in memory.
        var allComments = await Context.Comments
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(c => c.PostId == root.PostId)
            .Join(
                Context.Users.IgnoreQueryFilters().AsNoTracking(),
                comment => comment.UserId,
                user => user.Id,
                (comment, user) => new FlatCommentRow
                {
                    Id = comment.Id,
                    PostId = comment.PostId,
                    ParentCommentId = comment.ParentCommentId,
                    AuthorId = user.Id,
                    AuthorUserName = user.UserName ?? string.Empty,
                    AuthorDisplayName = user.DisplayName,
                    AuthorProfileImageUrl = user.ProfileImageUrl,
                    Content = comment.Content,
                    Depth = comment.Depth,
                    LikeCount = comment.LikeCount,
                    IsLiked = viewerUserId.HasValue && comment.Likes.Any(l => l.UserId == viewerUserId.Value),
                    IsDeleted = comment.IsDeleted,
                    CreatedAt = comment.CreatedAt,
                    UpdatedAt = comment.UpdatedAt
                })
            .OrderBy(c => c.CreatedAt)
            .ToListAsync(cancellationToken);

        var childrenLookup = allComments
            .Where(c => c.ParentCommentId.HasValue)
            .ToLookup(c => c.ParentCommentId!.Value);

        return BuildBranch(parentCommentId, childrenLookup);
    }

    public async Task AdjustPostCommentCountAsync(
        Guid postId,
        int delta,
        CancellationToken cancellationToken = default)
    {
        var post = await Context.Posts.FirstOrDefaultAsync(p => p.Id == postId, cancellationToken);
        if (post is not null)
        {
            post.CommentCount = Math.Max(0, post.CommentCount + delta);
        }
    }

    private static IReadOnlyList<CommentTreeDto> BuildBranch(
        Guid parentId,
        ILookup<Guid, FlatCommentRow> childrenLookup)
    {
        var result = new List<CommentTreeDto>();

        foreach (var child in childrenLookup[parentId])
        {
            var replies = BuildBranch(child.Id, childrenLookup);
            if (child.IsDeleted && replies.Count == 0)
            {
                continue;
            }

            result.Add(new CommentTreeDto(
                child.Id,
                child.PostId,
                child.ParentCommentId,
                new CommentAuthorDto(
                    child.AuthorId,
                    child.AuthorUserName,
                    child.AuthorDisplayName,
                    child.AuthorProfileImageUrl),
                child.IsDeleted ? "[deleted]" : child.Content,
                child.Depth,
                child.LikeCount,
                child.IsLiked,
                child.IsDeleted,
                child.CreatedAt,
                child.UpdatedAt,
                replies));
        }

        return result;
    }

    private sealed class CommentWithAuthor
    {
        public Comment Comment { get; init; } = null!;
        public Identity.ApplicationUser Author { get; init; } = null!;
    }

    private sealed class FlatCommentRow
    {
        public Guid Id { get; init; }
        public Guid PostId { get; init; }
        public Guid? ParentCommentId { get; init; }
        public Guid AuthorId { get; init; }
        public string AuthorUserName { get; init; } = string.Empty;
        public string AuthorDisplayName { get; init; } = string.Empty;
        public string? AuthorProfileImageUrl { get; init; }
        public string Content { get; init; } = string.Empty;
        public int Depth { get; init; }
        public int LikeCount { get; init; }
        public bool IsLiked { get; init; }
        public bool IsDeleted { get; init; }
        public DateTime CreatedAt { get; init; }
        public DateTime? UpdatedAt { get; init; }
    }
}
