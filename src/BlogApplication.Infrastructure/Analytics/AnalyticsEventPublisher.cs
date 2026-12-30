using SocialAnalytics.Contracts.Common;
using SocialAnalytics.Contracts.Enums;
using SocialAnalytics.EfCore.Infrastructure;

namespace BlogApplication.Infrastructure.Analytics;

public sealed class AnalyticsEventPublisher(EventQueue eventQueue) : IAnalyticsEventPublisher
{
    private const int CurrentSchemaVersion = 1;

    public async Task PublishAsync(
        string eventType,
        EntityType entityType,
        Guid entityId,
        Guid? actorId = null,
        CancellationToken cancellationToken = default)
    {
        var envelope = new EventEnvelope
        {
            EventId = Guid.NewGuid().ToString("N"),
            EventType = eventType,
            OccurredAtUtc = DateTime.UtcNow,
            ActorId = actorId?.ToString(),
            EntityType = entityType.ToString(),
            EntityId = entityId.ToString(),
            SchemaVersion = CurrentSchemaVersion
        };

        await eventQueue.EnqueueAsync(envelope, cancellationToken);
    }
}
