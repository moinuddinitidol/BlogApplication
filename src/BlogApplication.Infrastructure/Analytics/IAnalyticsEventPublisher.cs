using SocialAnalytics.Contracts.Enums;

namespace BlogApplication.Infrastructure.Analytics;

public interface IAnalyticsEventPublisher
{
    Task PublishAsync(
        string eventType,
        EntityType entityType,
        Guid entityId,
        Guid? actorId = null,
        CancellationToken cancellationToken = default);
}
