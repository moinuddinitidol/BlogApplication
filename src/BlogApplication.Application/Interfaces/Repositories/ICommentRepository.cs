using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Comments;
using BlogApplication.Domain.Entities;

namespace BlogApplication.Application.Interfaces.Repositories;

public interface ICommentRepository : IGenericRepository<Comment>
{
    Task<Comment?> GetByIdIncludingDeletedAsync(
        Guid commentId,
        bool trackChanges = false,
        CancellationToken cancellationToken = default);

    Task<CommentDto?> GetCommentDtoByIdAsync(
        Guid commentId,
        Guid? viewerUserId,
        CancellationToken cancellationToken = default);

    Task<PagedResult<CommentDto>> GetTopLevelCommentsByPostAsync(
        Guid postId,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<CommentTreeDto>> GetRepliesTreeAsync(
        Guid parentCommentId,
        Guid? viewerUserId,
        CancellationToken cancellationToken = default);

    Task AdjustPostCommentCountAsync(
        Guid postId,
        int delta,
        CancellationToken cancellationToken = default);
}
