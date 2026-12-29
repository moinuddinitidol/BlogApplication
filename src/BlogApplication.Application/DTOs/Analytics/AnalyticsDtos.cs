namespace BlogApplication.Application.DTOs.Analytics;

/// <summary>
/// Outbound user activity (as actor) and inbound profile metrics (as target) over a UTC range.
/// </summary>
public sealed record UserSummaryMetricsDto(
    string UserId,
    DateTime FromUtc,
    DateTime ToUtc,
    int PostsCreated,
    int LikesGiven,
    int CommentsWritten,
    int SharesMade,
    int SavesMade,
    int PostsViewed,
    int ProfileImpressions,
    int ProfileReach,
    int FollowersGained,
    int FollowersLost,
    int NetFollowers);

/// <summary>
/// Engagement counts for a given UTC range and optional entity/actor scope.
/// </summary>
public sealed record EngagementMetricsDto(
    string? ActorId,
    string? EntityId,
    DateTime FromUtc,
    DateTime ToUtc,
    int PostLikes,
    int PostUnlikes,
    int NetPostLikes,
    int CommentsCreated,
    int CommentLikes,
    int ContentShared,
    int ContentSaved,
    int TotalEngagements,
    int UniqueEngagedUsers);

/// <summary>
/// Impression, reach, and qualified view metrics for a given UTC range and optional scope.
/// </summary>
public sealed record VisibilityMetricsDto(
    string? EntityId,
    DateTime FromUtc,
    DateTime ToUtc,
    int Impressions,
    int Reach,
    int QualifiedViews,
    int UniqueQualifiedViewers,
    double Frequency,
    double QualifiedViewRatePercent);

/// <summary>
/// Hybrid rollup (past days) plus live raw event (today) visibility totals.
/// </summary>
public sealed record VisibilityTillNowDto(
    DateTime FromUtc,
    DateTime ToUtc,
    long TotalImpressions,
    long TotalQualifiedViews,
    long TodayImpressions,
    long TodayQualifiedViews);

/// <summary>
/// Single daily rollup row for a user's activity by event type.
/// </summary>
public sealed record UserDailyActivityDto(
    DateOnly DateUtc,
    string ActorId,
    string EventType,
    int EventCount,
    DateTime ComputedAtUtc);
