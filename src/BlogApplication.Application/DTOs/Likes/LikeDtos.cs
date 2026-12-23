namespace BlogApplication.Application.DTOs.Likes;

public sealed record LikeStatusDto(
    Guid TargetId,
    int LikeCount,
    bool IsLiked);
