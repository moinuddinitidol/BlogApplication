using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Posts;
using BlogApplication.Domain.Entities;

namespace BlogApplication.Application.Interfaces.Repositories;

public interface IPostRepository : IGenericRepository<Post>
{
    Task<PostDto?> GetPostDtoByIdAsync(
        Guid postId,
        Guid? viewerUserId,
        CancellationToken cancellationToken = default);

    Task<Post?> GetPostWithDetailsAsync(
        Guid postId,
        bool trackChanges = false,
        CancellationToken cancellationToken = default);

    Task<PagedResult<PostListItemDto>> SearchPostsAsync(
        PostQueryParams queryParams,
        Guid? viewerUserId,
        CancellationToken cancellationToken = default);

    Task<PagedResult<PostListItemDto>> GetFollowingFeedAsync(
        Guid userId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<PagedResult<PostListItemDto>> GetTrendingPostsAsync(
        Guid? viewerUserId,
        PaginationParams pagination,
        int lookbackDays = 7,
        CancellationToken cancellationToken = default);

    Task<PagedResult<PostListItemDto>> GetPopularPostsAsync(
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<PagedResult<PostListItemDto>> GetMostViewedPostsAsync(
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<bool> TryRecordViewAsync(
        Guid postId,
        Guid? userId,
        string? ipAddress,
        string? userAgent,
        CancellationToken cancellationToken = default);

    Task AdjustUserPostCountAsync(
        Guid userId,
        int delta,
        CancellationToken cancellationToken = default);
}
