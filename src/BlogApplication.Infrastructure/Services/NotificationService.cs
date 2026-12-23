using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Notifications;
using BlogApplication.Application.Interfaces.Persistence;
using BlogApplication.Application.Interfaces.Services;
using BlogApplication.Domain.Entities;
using BlogApplication.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace BlogApplication.Infrastructure.Services;

public sealed class NotificationService(
    ApplicationDbContext context,
    IUnitOfWork unitOfWork) : INotificationService
{
    public async Task<PagedResult<NotificationDto>> GetNotificationsAsync(
        Guid userId,
        bool unreadOnly,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        var baseQuery = context.Notifications
            .AsNoTracking()
            .Where(n => n.RecipientUserId == userId);

        if (unreadOnly)
        {
            baseQuery = baseQuery.Where(n => !n.IsRead);
        }

        var totalRecords = await baseQuery.CountAsync(cancellationToken);

        var items = await baseQuery
            .OrderByDescending(n => n.CreatedAt)
            .Skip((pagination.PageNumber - 1) * pagination.PageSize)
            .Take(pagination.PageSize)
            .GroupJoin(
                context.Users.AsNoTracking(),
                n => n.ActorUserId,
                u => u.Id,
                (n, users) => new { Notification = n, Actor = users.FirstOrDefault() })
            .Select(x => new NotificationDto(
                x.Notification.Id,
                x.Notification.Type,
                x.Notification.Message,
                x.Actor == null
                    ? null
                    : new NotificationActorDto(
                        x.Actor.Id,
                        x.Actor.UserName ?? string.Empty,
                        x.Actor.DisplayName,
                        x.Actor.ProfileImageUrl),
                x.Notification.PostId,
                x.Notification.CommentId,
                x.Notification.IsRead,
                x.Notification.ReadAt,
                x.Notification.CreatedAt))
            .ToListAsync(cancellationToken);

        return PagedResult<NotificationDto>.Create(items, pagination.PageNumber, pagination.PageSize, totalRecords);
    }

    public async Task<UnreadNotificationCountDto> GetUnreadCountAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var count = await unitOfWork.Repository<Notification>()
            .CountAsync(n => n.RecipientUserId == userId && !n.IsRead, cancellationToken);

        return new UnreadNotificationCountDto(count);
    }

    public async Task MarkAsReadAsync(
        Guid notificationId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var repo = unitOfWork.Repository<Notification>();
        var notification = await repo.FirstOrDefaultAsync(
            n => n.Id == notificationId && n.RecipientUserId == userId,
            trackChanges: true,
            cancellationToken) ?? throw new NotFoundException("Notification not found.");

        if (!notification.IsRead)
        {
            notification.IsRead = true;
            notification.ReadAt = DateTime.UtcNow;
            repo.Update(notification);
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
    }

    public async Task MarkAllAsReadAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var utcNow = DateTime.UtcNow;
        var unread = await unitOfWork.Repository<Notification>().FindAsync(
            n => n.RecipientUserId == userId && !n.IsRead,
            trackChanges: true,
            cancellationToken);

        foreach (var notification in unread)
        {
            notification.IsRead = true;
            notification.ReadAt = utcNow;
        }

        if (unread.Count > 0)
        {
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
    }
}
