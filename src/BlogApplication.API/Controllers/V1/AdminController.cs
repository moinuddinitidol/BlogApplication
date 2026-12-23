using Asp.Versioning;
using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Admin;
using BlogApplication.Application.DTOs.Comments;
using BlogApplication.Application.DTOs.Posts;
using BlogApplication.Application.Interfaces.Services;
using BlogApplication.Domain.Constants;
using BlogApplication.Domain.Enums;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BlogApplication.API.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/admin")]
[Authorize(Roles = $"{AppRoles.Admin},{AppRoles.Moderator}")]
public sealed class AdminController(
    IAdminService adminService,
    IPostService postService,
    ICommentService commentService,
    ICurrentUserService currentUserService) : ControllerBase
{
    [HttpGet("dashboard")]
    [ProducesResponseType(typeof(ApiResponse<AdminDashboardDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetDashboard(CancellationToken cancellationToken)
    {
        var dashboard = await adminService.GetDashboardAsync(cancellationToken);
        return Ok(ApiResponse<AdminDashboardDto>.Ok(dashboard, "Dashboard retrieved successfully."));
    }

    [HttpGet("users")]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<AdminUserDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetUsers(
        [FromQuery] string? search,
        [FromQuery] bool includeDeleted = false,
        [FromQuery] PaginationParams? pagination = null,
        CancellationToken cancellationToken = default)
    {
        var result = await adminService.GetUsersAsync(search, includeDeleted, pagination ?? new PaginationParams(), cancellationToken);
        return Ok(ApiResponse<PagedResult<AdminUserDto>>.Ok(result, "Users retrieved successfully."));
    }

    [HttpPut("users/{id:guid}/lock")]
    [Authorize(Roles = AppRoles.Admin)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status200OK)]
    public async Task<IActionResult> LockUser(Guid id, CancellationToken cancellationToken)
    {
        await adminService.SetUserLockoutAsync(id, lockedOut: true, cancellationToken);
        return Ok(ApiResponse.Ok("User locked successfully."));
    }

    [HttpPut("users/{id:guid}/unlock")]
    [Authorize(Roles = AppRoles.Admin)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status200OK)]
    public async Task<IActionResult> UnlockUser(Guid id, CancellationToken cancellationToken)
    {
        await adminService.SetUserLockoutAsync(id, lockedOut: false, cancellationToken);
        return Ok(ApiResponse.Ok("User unlocked successfully."));
    }

    [HttpDelete("users/{id:guid}")]
    [Authorize(Roles = AppRoles.Admin)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status200OK)]
    public async Task<IActionResult> DeleteUser(Guid id, CancellationToken cancellationToken)
    {
        await adminService.SoftDeleteUserAsync(id, cancellationToken);
        return Ok(ApiResponse.Ok("User deleted successfully."));
    }

    [HttpGet("posts")]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<PostListItemDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPosts(
        [FromQuery] string? search,
        [FromQuery] bool includeDeleted = false,
        [FromQuery] PaginationParams? pagination = null,
        CancellationToken cancellationToken = default)
    {
        var result = await adminService.GetPostsAsync(search, includeDeleted, pagination ?? new PaginationParams(), cancellationToken);
        return Ok(ApiResponse<PagedResult<PostListItemDto>>.Ok(result, "Posts retrieved successfully."));
    }

    [HttpDelete("posts/{id:guid}")]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status200OK)]
    public async Task<IActionResult> DeletePost(Guid id, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        await postService.DeletePostAsync(id, userId, isAdmin: true, cancellationToken);
        return Ok(ApiResponse.Ok("Post deleted successfully."));
    }

    [HttpGet("comments")]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<CommentDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetComments(
        [FromQuery] bool includeDeleted = false,
        [FromQuery] PaginationParams? pagination = null,
        CancellationToken cancellationToken = default)
    {
        var result = await adminService.GetCommentsAsync(includeDeleted, pagination ?? new PaginationParams(), cancellationToken);
        return Ok(ApiResponse<PagedResult<CommentDto>>.Ok(result, "Comments retrieved successfully."));
    }

    [HttpDelete("comments/{id:guid}")]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status200OK)]
    public async Task<IActionResult> DeleteComment(Guid id, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        await commentService.DeleteCommentAsync(id, userId, isAdmin: true, cancellationToken);
        return Ok(ApiResponse.Ok("Comment deleted successfully."));
    }

    [HttpGet("reports")]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<ReportDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetReports(
        [FromQuery] ReportStatus? status,
        [FromQuery] ReportTargetType? targetType,
        [FromQuery] PaginationParams? pagination = null,
        CancellationToken cancellationToken = default)
    {
        var result = await adminService.GetReportsAsync(status, targetType, pagination ?? new PaginationParams(), cancellationToken);
        return Ok(ApiResponse<PagedResult<ReportDto>>.Ok(result, "Reports retrieved successfully."));
    }

    [HttpPut("reports/{id:guid}/review")]
    [ProducesResponseType(typeof(ApiResponse<ReportDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ReviewReport(
        Guid id,
        [FromBody] ReviewReportRequestDto request,
        [FromServices] IValidator<ReviewReportRequestDto> validator,
        CancellationToken cancellationToken)
    {
        await validator.ValidateAndThrowAsync(request, cancellationToken);
        var reviewerId = currentUserService.UserId ?? throw new UnauthorizedException();
        var report = await adminService.ReviewReportAsync(id, reviewerId, request, cancellationToken);
        return Ok(ApiResponse<ReportDto>.Ok(report, "Report reviewed successfully."));
    }
}
