namespace BlogApplication.Application.DTOs.Comments;

public sealed record CommentAuthorDto(
    Guid Id,
    string UserName,
    string DisplayName,
    string? ProfileImageUrl);

public sealed record CommentDto(
    Guid Id,
    Guid PostId,
    Guid? ParentCommentId,
    CommentAuthorDto Author,
    string Content,
    int Depth,
    int LikeCount,
    int ReplyCount,
    bool IsLikedByCurrentUser,
    bool IsDeleted,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

public sealed record CommentTreeDto(
    Guid Id,
    Guid PostId,
    Guid? ParentCommentId,
    CommentAuthorDto Author,
    string Content,
    int Depth,
    int LikeCount,
    bool IsLikedByCurrentUser,
    bool IsDeleted,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    IReadOnlyList<CommentTreeDto> Replies);

public sealed record CreateCommentRequestDto(
    Guid PostId,
    string Content,
    Guid? ParentCommentId = null);

public sealed record UpdateCommentRequestDto(
    string Content);
