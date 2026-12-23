using Asp.Versioning;
using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Notifications;
using BlogApplication.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BlogApplication.API.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Authorize]
[Route("api/v{version:apiVersion}/notifications")]
public sealed class NotificationsController(
    INotificationService notificationService,
    ICurrentUserService currentUserService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<NotificationDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetNotifications(
        [FromQuery] bool unreadOnly = false,
        [FromQuery] PaginationParams? pagination = null,
        CancellationToken cancellationToken = default)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var result = await notificationService.GetNotificationsAsync(
            userId,
            unreadOnly,
            pagination ?? new PaginationParams(),
            cancellationToken);

        return Ok(ApiResponse<PagedResult<NotificationDto>>.Ok(result, "Notifications retrieved successfully."));
    }

    [HttpGet("unread-count")]
    [ProducesResponseType(typeof(ApiResponse<UnreadNotificationCountDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetUnreadCount(CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var result = await notificationService.GetUnreadCountAsync(userId, cancellationToken);
        return Ok(ApiResponse<UnreadNotificationCountDto>.Ok(result, "Unread notification count retrieved successfully."));
    }

    [HttpPut("{id:guid}/read")]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> MarkAsRead(Guid id, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        await notificationService.MarkAsReadAsync(id, userId, cancellationToken);
        return Ok(ApiResponse.Ok("Notification marked as read."));
    }

    [HttpPut("read-all")]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status200OK)]
    public async Task<IActionResult> MarkAllAsRead(CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        await notificationService.MarkAllAsReadAsync(userId, cancellationToken);
        return Ok(ApiResponse.Ok("All notifications marked as read."));
    }
}
