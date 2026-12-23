using BlogApplication.Domain.Enums;

namespace BlogApplication.Application.DTOs.Admin;

public sealed record AdminDashboardDto(
    int TotalUsers,
    int TotalPosts,
    int TotalComments,
    int TotalCategories,
    int PendingReports);

public sealed record AdminUserDto(
    Guid Id,
    string UserName,
    string Email,
    string DisplayName,
    IReadOnlyList<string> Roles,
    int PostsCount,
    int FollowersCount,
    bool IsLockedOut,
    bool IsDeleted,
    DateTime CreatedAt);

public sealed record CreateReportRequestDto(
    ReportTargetType TargetType,
    Guid TargetId,
    string Reason);

public sealed record ReviewReportRequestDto(
    ReportStatus Status,
    string? AdminNotes = null);

public sealed record ReportDto(
    Guid Id,
    Guid ReporterUserId,
    string ReporterUserName,
    ReportTargetType TargetType,
    Guid TargetId,
    string Reason,
    ReportStatus Status,
    string? AdminNotes,
    Guid? ReviewedByUserId,
    DateTime? ReviewedAt,
    DateTime CreatedAt);
