using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Users;

namespace BlogApplication.Application.Interfaces.Repositories;

public interface ILikeRepository
{
    Task<bool> HasLikedPostAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default);
    Task AddPostLikeAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default);
    Task<bool> RemovePostLikeAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default);
    Task<int> AdjustPostLikeCountAsync(Guid postId, int delta, CancellationToken cancellationToken = default);
    Task<PagedResult<UserSummaryDto>> GetUsersWhoLikedPostAsync(
        Guid postId,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<bool> HasLikedCommentAsync(Guid commentId, Guid userId, CancellationToken cancellationToken = default);
    Task AddCommentLikeAsync(Guid commentId, Guid userId, CancellationToken cancellationToken = default);
    Task<bool> RemoveCommentLikeAsync(Guid commentId, Guid userId, CancellationToken cancellationToken = default);
    Task<int> AdjustCommentLikeCountAsync(Guid commentId, int delta, CancellationToken cancellationToken = default);
}
