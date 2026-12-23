using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Admin;
using BlogApplication.Application.DTOs.Comments;
using BlogApplication.Application.DTOs.Posts;
using BlogApplication.Application.Interfaces.Persistence;
using BlogApplication.Application.Interfaces.Services;
using BlogApplication.Domain.Entities;
using BlogApplication.Domain.Enums;
using BlogApplication.Infrastructure.Identity;
using BlogApplication.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace BlogApplication.Infrastructure.Services;

public sealed class AdminService(
    ApplicationDbContext context,
    UserManager<ApplicationUser> userManager,
    IUnitOfWork unitOfWork) : IAdminService
{
    public async Task<AdminDashboardDto> GetDashboardAsync(CancellationToken cancellationToken = default)
    {
        var totalUsers = await context.Users.AsNoTracking().CountAsync(cancellationToken);
        var totalPosts = await context.Posts.AsNoTracking().CountAsync(cancellationToken);
        var totalComments = await context.Comments.AsNoTracking().CountAsync(cancellationToken);
        var totalCategories = await context.Categories.AsNoTracking().CountAsync(cancellationToken);
        var pendingReports = await context.Reports
            .AsNoTracking()
            .CountAsync(r => r.Status == ReportStatus.Pending, cancellationToken);

        return new AdminDashboardDto(
            totalUsers,
            totalPosts,
            totalComments,
            totalCategories,
            pendingReports);
    }

    public async Task<PagedResult<AdminUserDto>> GetUsersAsync(
        string? search,
        bool includeDeleted,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        var query = includeDeleted
            ? context.Users.IgnoreQueryFilters().AsNoTracking()
            : context.Users.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(u =>
                (u.UserName != null && u.UserName.Contains(term))
                || (u.Email != null && u.Email.Contains(term))
                || u.DisplayName.Contains(term));
        }

        var totalRecords = await query.CountAsync(cancellationToken);

        var users = await query
            .OrderByDescending(u => u.CreatedAt)
            .Skip((pagination.PageNumber - 1) * pagination.PageSize)
            .Take(pagination.PageSize)
            .ToListAsync(cancellationToken);

        var userIds = users.Select(u => u.Id).ToList();
        var rolesMap = await context.UserRoles
            .AsNoTracking()
            .Where(ur => userIds.Contains(ur.UserId))
            .Join(
                context.Roles.AsNoTracking(),
                ur => ur.RoleId,
                r => r.Id,
                (ur, r) => new { ur.UserId, RoleName = r.Name ?? string.Empty })
            .ToListAsync(cancellationToken);

        var rolesLookup = rolesMap.ToLookup(x => x.UserId, x => x.RoleName);
        var now = DateTimeOffset.UtcNow;

        var items = users
            .Select(u => new AdminUserDto(
                u.Id,
                u.UserName ?? string.Empty,
                u.Email ?? string.Empty,
                u.DisplayName,
                rolesLookup[u.Id].ToList(),
                u.PostsCount,
                u.FollowersCount,
                u.LockoutEnd.HasValue && u.LockoutEnd.Value > now,
                u.IsDeleted,
                u.CreatedAt))
            .ToList();

        return PagedResult<AdminUserDto>.Create(items, pagination.PageNumber, pagination.PageSize, totalRecords);
    }

    public async Task SetUserLockoutAsync(
        Guid userId,
        bool lockedOut,
        CancellationToken cancellationToken = default)
    {
        var user = await userManager.FindByIdAsync(userId.ToString())
            ?? throw new NotFoundException("User not found.");

        await userManager.SetLockoutEnabledAsync(user, true);
        var lockoutEnd = lockedOut ? DateTimeOffset.UtcNow.AddYears(100) : (DateTimeOffset?)null;
        var result = await userManager.SetLockoutEndDateAsync(user, lockoutEnd);

        if (!result.Succeeded)
        {
            throw new BusinessRuleException(
                "Failed to update user lockout state.",
                result.Errors.Select(e => e.Description));
        }
    }

    public async Task SoftDeleteUserAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var user = await context.Users.FirstOrDefaultAsync(u => u.Id == userId, cancellationToken)
            ?? throw new NotFoundException("User not found.");

        user.IsDeleted = true;
        user.DeletedAt = DateTime.UtcNow;
        user.LockoutEnd = DateTimeOffset.UtcNow.AddYears(100);
        await unitOfWork.SaveChangesAsync(cancellationToken);
    }

    public async Task<PagedResult<PostListItemDto>> GetPostsAsync(
        string? search,
        bool includeDeleted,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        var postsQuery = includeDeleted
            ? context.Posts.IgnoreQueryFilters().AsNoTracking()
            : context.Posts.AsNoTracking();

        var query = postsQuery.Join(
            context.Users.IgnoreQueryFilters().AsNoTracking(),
            post => post.UserId,
            user => user.Id,
            (post, user) => new AdminPostRow { Post = post, Author = user });

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(x =>
                x.Post.Title.Contains(term)
                || x.Post.Content.Contains(term)
                || (x.Author.UserName != null && x.Author.UserName.Contains(term)));
        }

        var totalRecords = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(x => x.Post.CreatedAt)
            .Skip((pagination.PageNumber - 1) * pagination.PageSize)
            .Take(pagination.PageSize)
            .Select(x => new PostListItemDto(
                x.Post.Id,
                x.Post.Title,
                x.Post.Content.Length > 200 ? x.Post.Content.Substring(0, 200) : x.Post.Content,
                new PostAuthorDto(
                    x.Author.Id,
                    x.Author.UserName ?? string.Empty,
                    x.Author.DisplayName,
                    x.Author.ProfileImageUrl),
                x.Post.Images
                    .OrderBy(i => i.DisplayOrder)
                    .Select(i => i.ImageUrl)
                    .FirstOrDefault(),
                x.Post.Images.Count,
                x.Post.PostCategories.Select(pc => pc.Category.Name).ToList(),
                x.Post.PostHashtags.Select(ph => ph.Hashtag.Name).ToList(),
                x.Post.LikeCount,
                x.Post.CommentCount,
                x.Post.ViewCount,
                false,
                x.Post.CreatedAt))
            .ToListAsync(cancellationToken);

        return PagedResult<PostListItemDto>.Create(items, pagination.PageNumber, pagination.PageSize, totalRecords);
    }

    public async Task<PagedResult<CommentDto>> GetCommentsAsync(
        bool includeDeleted,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        var commentsQuery = includeDeleted
            ? context.Comments.IgnoreQueryFilters().AsNoTracking()
            : context.Comments.AsNoTracking();

        var query = commentsQuery.Join(
            context.Users.IgnoreQueryFilters().AsNoTracking(),
            comment => comment.UserId,
            user => user.Id,
            (comment, user) => new AdminCommentRow { Comment = comment, Author = user });

        var totalRecords = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(x => x.Comment.CreatedAt)
            .Skip((pagination.PageNumber - 1) * pagination.PageSize)
            .Take(pagination.PageSize)
            .Select(x => new CommentDto(
                x.Comment.Id,
                x.Comment.PostId,
                x.Comment.ParentCommentId,
                new CommentAuthorDto(
                    x.Author.Id,
                    x.Author.UserName ?? string.Empty,
                    x.Author.DisplayName,
                    x.Author.ProfileImageUrl),
                x.Comment.Content,
                x.Comment.Depth,
                x.Comment.LikeCount,
                context.Comments.IgnoreQueryFilters().Count(r => r.ParentCommentId == x.Comment.Id),
                false,
                x.Comment.IsDeleted,
                x.Comment.CreatedAt,
                x.Comment.UpdatedAt))
            .ToListAsync(cancellationToken);

        return PagedResult<CommentDto>.Create(items, pagination.PageNumber, pagination.PageSize, totalRecords);
    }

    public async Task<ReportDto> CreateReportAsync(
        Guid reporterUserId,
        CreateReportRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var targetExists = request.TargetType switch
        {
            ReportTargetType.Post => await context.Posts.AsNoTracking().AnyAsync(p => p.Id == request.TargetId, cancellationToken),
            ReportTargetType.Comment => await context.Comments.AsNoTracking().AnyAsync(c => c.Id == request.TargetId, cancellationToken),
            ReportTargetType.User => await context.Users.AsNoTracking().AnyAsync(u => u.Id == request.TargetId, cancellationToken),
            _ => false
        };

        if (!targetExists)
        {
            throw new NotFoundException($"The reported {request.TargetType} was not found.");
        }

        var report = new Report
        {
            ReporterUserId = reporterUserId,
            TargetType = request.TargetType,
            TargetId = request.TargetId,
            Reason = request.Reason.Trim(),
            Status = ReportStatus.Pending
        };

        await unitOfWork.Repository<Report>().AddAsync(report, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        var reporter = await context.Users.AsNoTracking()
            .Where(u => u.Id == reporterUserId)
            .Select(u => u.UserName ?? string.Empty)
            .FirstOrDefaultAsync(cancellationToken) ?? string.Empty;

        return new ReportDto(
            report.Id,
            report.ReporterUserId,
            reporter,
            report.TargetType,
            report.TargetId,
            report.Reason,
            report.Status,
            report.AdminNotes,
            report.ReviewedByUserId,
            report.ReviewedAt,
            report.CreatedAt);
    }

    public async Task<PagedResult<ReportDto>> GetReportsAsync(
        ReportStatus? status,
        ReportTargetType? targetType,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        var query = context.Reports
            .AsNoTracking()
            .Join(
                context.Users.IgnoreQueryFilters().AsNoTracking(),
                report => report.ReporterUserId,
                user => user.Id,
                (report, user) => new AdminReportRow { Report = report, Reporter = user });

        if (status.HasValue)
        {
            query = query.Where(x => x.Report.Status == status.Value);
        }

        if (targetType.HasValue)
        {
            query = query.Where(x => x.Report.TargetType == targetType.Value);
        }

        var totalRecords = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(x => x.Report.CreatedAt)
            .Skip((pagination.PageNumber - 1) * pagination.PageSize)
            .Take(pagination.PageSize)
            .Select(x => new ReportDto(
                x.Report.Id,
                x.Report.ReporterUserId,
                x.Reporter.UserName ?? string.Empty,
                x.Report.TargetType,
                x.Report.TargetId,
                x.Report.Reason,
                x.Report.Status,
                x.Report.AdminNotes,
                x.Report.ReviewedByUserId,
                x.Report.ReviewedAt,
                x.Report.CreatedAt))
            .ToListAsync(cancellationToken);

        return PagedResult<ReportDto>.Create(items, pagination.PageNumber, pagination.PageSize, totalRecords);
    }

    public async Task<ReportDto> ReviewReportAsync(
        Guid reportId,
        Guid reviewerUserId,
        ReviewReportRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var repo = unitOfWork.Repository<Report>();
        var report = await repo.GetByIdAsync(reportId, trackChanges: true, cancellationToken)
            ?? throw new NotFoundException("Report not found.");

        report.Status = request.Status;
        report.AdminNotes = string.IsNullOrWhiteSpace(request.AdminNotes) ? null : request.AdminNotes.Trim();
        report.ReviewedByUserId = reviewerUserId;
        report.ReviewedAt = DateTime.UtcNow;

        repo.Update(report);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        var reporterName = await context.Users.IgnoreQueryFilters().AsNoTracking()
            .Where(u => u.Id == report.ReporterUserId)
            .Select(u => u.UserName ?? string.Empty)
            .FirstOrDefaultAsync(cancellationToken) ?? string.Empty;

        return new ReportDto(
            report.Id,
            report.ReporterUserId,
            reporterName,
            report.TargetType,
            report.TargetId,
            report.Reason,
            report.Status,
            report.AdminNotes,
            report.ReviewedByUserId,
            report.ReviewedAt,
            report.CreatedAt);
    }

    private sealed class AdminPostRow
    {
        public Post Post { get; init; } = null!;
        public ApplicationUser Author { get; init; } = null!;
    }

    private sealed class AdminCommentRow
    {
        public Comment Comment { get; init; } = null!;
        public ApplicationUser Author { get; init; } = null!;
    }

    private sealed class AdminReportRow
    {
        public Report Report { get; init; } = null!;
        public ApplicationUser Reporter { get; init; } = null!;
    }
}
