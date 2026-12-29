using BlogApplication.Application.DTOs.Analytics;

namespace BlogApplication.Application.DTOs.Dashboard;

public sealed record DashboardDateRangeQuery(
    DateTime? FromUtc = null,
    DateTime? ToUtc = null);

/// <summary>
/// Analytics snapshot for the authenticated user.
/// <para>
/// <see cref="Engagement"/>, <see cref="Visibility"/>, and <see cref="VisibilityTillNow"/> are scoped
/// to <c>actorId = UserId</c> (outbound actions performed by this user, including posts they viewed),
/// not inbound engagement/views received on posts they authored.
/// </para>
/// <para>
/// <see cref="DailyActivity"/> is backed by precomputed <c>daily_actor_rollups</c>, refreshed on startup
/// (+15s) and hourly thereafter by <c>RollupSchedulerService</c>.
/// </para>
/// </summary>
public sealed record UserDashboardDto(
    Guid UserId,
    DateTime FromUtc,
    DateTime ToUtc,
    UserSummaryMetricsDto Summary,
    EngagementMetricsDto Engagement,
    VisibilityMetricsDto Visibility,
    VisibilityTillNowDto VisibilityTillNow,
    IReadOnlyList<UserDailyActivityDto> DailyActivity);
