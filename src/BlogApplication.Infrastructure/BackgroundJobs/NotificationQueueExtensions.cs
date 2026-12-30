using BlogApplication.Application.Interfaces.Persistence;
using BlogApplication.Domain.Entities;
using BlogApplication.Domain.Enums;
using Microsoft.Extensions.DependencyInjection;

namespace BlogApplication.Infrastructure.BackgroundJobs;

public static class NotificationQueueExtensions
{
    public static ValueTask EnqueueNotificationAsync(
        this IBackgroundTaskQueue queue,
        Guid recipientUserId,
        Guid? actorUserId,
        NotificationType type,
        string message,
        Guid? postId = null,
        Guid? commentId = null)
    {
        return queue.EnqueueAsync(async (serviceProvider, ct) =>
        {
            var unitOfWork = serviceProvider.GetRequiredService<IUnitOfWork>();

            await unitOfWork.Repository<Notification>().AddAsync(new Notification
            {
                RecipientUserId = recipientUserId,
                ActorUserId = actorUserId,
                Type = type,
                Message = message,
                PostId = postId,
                CommentId = commentId
            }, ct);

            await unitOfWork.SaveChangesAsync(ct);
        }, CancellationToken.None);
    }
}
