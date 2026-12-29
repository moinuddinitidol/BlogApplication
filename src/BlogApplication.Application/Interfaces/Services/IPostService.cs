using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Posts;
using BlogApplication.Application.Interfaces.Services;

namespace BlogApplication.Application.Interfaces.Services;

public interface IPostService
{
    Task<PostDto> CreatePostAsync(
        Guid authorId,
        CreatePostRequestDto request,
        CancellationToken cancellationToken = default);

    Task<PostDto> UpdatePostAsync(
        Guid postId,
        Guid currentUserId,
        bool isAdmin,
        UpdatePostRequestDto request,
        CancellationToken cancellationToken = default);

    Task DeletePostAsync(
        Guid postId,
        Guid currentUserId,
        bool isAdmin,
        CancellationToken cancellationToken = default);

    Task<PostDto> GetPostByIdAsync(
        Guid postId,
        Guid? viewerUserId,
        CancellationToken cancellationToken = default);

    Task<PagedResult<PostListItemDto>> GetPostsAsync(
        PostQueryParams queryParams,
        Guid? viewerUserId,
        CancellationToken cancellationToken = default);

    Task<PagedResult<PostListItemDto>> GetPostsByUserAsync(
        Guid userId,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<PagedResult<PostListItemDto>> GetPostsByCategorySlugAsync(
        string slug,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<PagedResult<PostListItemDto>> GetPostsByHashtagAsync(
        string hashtag,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<PagedResult<PostListItemDto>> GetFollowingFeedAsync(
        Guid userId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<PagedResult<PostListItemDto>> GetLatestPostsAsync(
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<PagedResult<PostListItemDto>> GetPopularPostsAsync(
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<PagedResult<PostListItemDto>> GetTrendingPostsAsync(
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<PagedResult<PostListItemDto>> GetMostViewedPostsAsync(
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<PostImageDto>> UploadPostImagesAsync(
        Guid postId,
        Guid currentUserId,
        bool isAdmin,
        IReadOnlyList<FileUploadInput> files,
        CancellationToken cancellationToken = default);

    Task DeletePostImageAsync(
        Guid postId,
        Guid imageId,
        Guid currentUserId,
        bool isAdmin,
        CancellationToken cancellationToken = default);

    Task<PostViewCountDto> RecordPostViewAsync(
        Guid postId,
        Guid? userId,
        string? ipAddress,
        string? userAgent,
        CancellationToken cancellationToken = default);

    Task<PostViewCountDto> GetPostViewCountAsync(
        Guid postId,
        CancellationToken cancellationToken = default);

    Task<PostAnalyticsDto> GetPostAnalyticsAsync(
        Guid postId,
        Guid currentUserId,
        bool isAdmin,
        DateTime? fromUtc,
        DateTime? toUtc,
        CancellationToken cancellationToken = default);
}
