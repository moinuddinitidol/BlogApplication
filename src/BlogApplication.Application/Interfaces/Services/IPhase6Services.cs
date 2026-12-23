using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Admin;
using BlogApplication.Application.DTOs.Comments;
using BlogApplication.Application.DTOs.Likes;
using BlogApplication.Application.DTOs.Notifications;
using BlogApplication.Application.DTOs.Posts;
using BlogApplication.Application.DTOs.Users;
using BlogApplication.Domain.Enums;

namespace BlogApplication.Application.Interfaces.Services;

public interface ICommentService
{
    Task<CommentDto> CreateCommentAsync(
        Guid userId,
        CreateCommentRequestDto request,
        CancellationToken cancellationToken = default);

    Task<CommentDto> UpdateCommentAsync(
        Guid commentId,
        Guid currentUserId,
        bool isAdmin,
        UpdateCommentRequestDto request,
        CancellationToken cancellationToken = default);

    Task DeleteCommentAsync(
        Guid commentId,
        Guid currentUserId,
        bool isAdmin,
        CancellationToken cancellationToken = default);

    Task<PagedResult<CommentDto>> GetCommentsByPostAsync(
        Guid postId,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<CommentTreeDto>> GetRepliesAsync(
        Guid commentId,
        Guid? viewerUserId,
        CancellationToken cancellationToken = default);
}

public interface ILikeService
{
    Task<LikeStatusDto> LikePostAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default);
    Task<LikeStatusDto> UnlikePostAsync(Guid postId, Guid userId, CancellationToken cancellationToken = default);
    Task<LikeStatusDto> GetPostLikeCountAsync(Guid postId, Guid? viewerUserId, CancellationToken cancellationToken = default);
    Task<PagedResult<UserSummaryDto>> GetUsersWhoLikedPostAsync(
        Guid postId,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<LikeStatusDto> LikeCommentAsync(Guid commentId, Guid userId, CancellationToken cancellationToken = default);
    Task<LikeStatusDto> UnlikeCommentAsync(Guid commentId, Guid userId, CancellationToken cancellationToken = default);
    Task<LikeStatusDto> GetCommentLikeCountAsync(Guid commentId, Guid? viewerUserId, CancellationToken cancellationToken = default);
}

public interface INotificationService
{
    Task<PagedResult<NotificationDto>> GetNotificationsAsync(
        Guid userId,
        bool unreadOnly,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<UnreadNotificationCountDto> GetUnreadCountAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task MarkAsReadAsync(
        Guid notificationId,
        Guid userId,
        CancellationToken cancellationToken = default);

    Task MarkAllAsReadAsync(
        Guid userId,
        CancellationToken cancellationToken = default);
}

public interface IAdminService
{
    Task<AdminDashboardDto> GetDashboardAsync(CancellationToken cancellationToken = default);

    Task<PagedResult<AdminUserDto>> GetUsersAsync(
        string? search,
        bool includeDeleted,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task SetUserLockoutAsync(Guid userId, bool lockedOut, CancellationToken cancellationToken = default);
    Task SoftDeleteUserAsync(Guid userId, CancellationToken cancellationToken = default);

    Task<PagedResult<PostListItemDto>> GetPostsAsync(
        string? search,
        bool includeDeleted,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<PagedResult<CommentDto>> GetCommentsAsync(
        bool includeDeleted,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<ReportDto> CreateReportAsync(
        Guid reporterUserId,
        CreateReportRequestDto request,
        CancellationToken cancellationToken = default);

    Task<PagedResult<ReportDto>> GetReportsAsync(
        ReportStatus? status,
        ReportTargetType? targetType,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<ReportDto> ReviewReportAsync(
        Guid reportId,
        Guid reviewerUserId,
        ReviewReportRequestDto request,
        CancellationToken cancellationToken = default);
}
