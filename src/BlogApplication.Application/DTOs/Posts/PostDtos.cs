using BlogApplication.Application.Common.Models;

namespace BlogApplication.Application.DTOs.Posts;

public sealed record PostImageDto(
    Guid Id,
    string ImageUrl,
    string? AltText,
    int DisplayOrder);

public sealed record PostAuthorDto(
    Guid Id,
    string UserName,
    string DisplayName,
    string? ProfileImageUrl);

public sealed record CategoryDto(
    Guid Id,
    string Name,
    string Slug,
    string? Description,
    int PostCount);

public sealed record HashtagDto(
    Guid Id,
    string Name,
    int PostCount);

public sealed record PostDto(
    Guid Id,
    string Title,
    string Content,
    PostAuthorDto Author,
    IReadOnlyList<PostImageDto> Images,
    IReadOnlyList<CategoryDto> Categories,
    IReadOnlyList<string> Hashtags,
    int LikeCount,
    int CommentCount,
    int ViewCount,
    bool IsLikedByCurrentUser,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

public sealed record PostListItemDto(
    Guid Id,
    string Title,
    string ContentPreview,
    PostAuthorDto Author,
    string? CoverImageUrl,
    int ImageCount,
    IReadOnlyList<string> Categories,
    IReadOnlyList<string> Hashtags,
    int LikeCount,
    int CommentCount,
    int ViewCount,
    bool IsLikedByCurrentUser,
    DateTime CreatedAt);

public sealed record CreatePostRequestDto(
    string Title,
    string Content,
    IReadOnlyList<Guid>? CategoryIds = null,
    IReadOnlyList<string>? Hashtags = null);

public sealed record UpdatePostRequestDto(
    string Title,
    string Content,
    IReadOnlyList<Guid>? CategoryIds = null,
    IReadOnlyList<string>? Hashtags = null);

public sealed class PostQueryParams : PaginationParams
{
    public string? Search { get; set; }
    public Guid? CategoryId { get; set; }
    public string? CategorySlug { get; set; }
    public Guid? AuthorId { get; set; }
    public string? AuthorUserName { get; set; }
    public string? Hashtag { get; set; }
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
}

public sealed record CreateCategoryRequestDto(
    string Name,
    string? Description = null);

public sealed record UpdateCategoryRequestDto(
    string Name,
    string? Description = null);

public sealed record PostViewCountDto(
    Guid PostId,
    int TotalViews,
    bool WasCounted);
