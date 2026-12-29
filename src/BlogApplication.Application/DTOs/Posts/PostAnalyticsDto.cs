using BlogApplication.Application.DTOs.Analytics;

namespace BlogApplication.Application.DTOs.Posts;

public sealed record PostAnalyticsDto(
    Guid PostId,
    DateTime FromUtc,
    DateTime ToUtc,
    EngagementMetricsDto Engagement,
    VisibilityMetricsDto Visibility,
    VisibilityTillNowDto VisibilityTillNow);
