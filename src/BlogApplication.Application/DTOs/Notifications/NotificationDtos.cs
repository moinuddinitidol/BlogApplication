using BlogApplication.Domain.Enums;

namespace BlogApplication.Application.DTOs.Notifications;

public sealed record NotificationActorDto(
    Guid Id,
    string UserName,
    string DisplayName,
    string? ProfileImageUrl);

public sealed record NotificationDto(
    Guid Id,
    NotificationType Type,
    string Message,
    NotificationActorDto? Actor,
    Guid? PostId,
    Guid? CommentId,
    bool IsRead,
    DateTime? ReadAt,
    DateTime CreatedAt);

public sealed record UnreadNotificationCountDto(int Count);
