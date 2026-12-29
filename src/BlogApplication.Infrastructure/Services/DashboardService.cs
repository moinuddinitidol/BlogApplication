using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.DTOs.Dashboard;
using BlogApplication.Application.Interfaces.Services;
using SocialAnalytics.EfCore.Analytics;

namespace BlogApplication.Infrastructure.Services;

public sealed class DashboardService(
    UserContentAnalyticsService userContentAnalytics,
    EngagementAnalyticsService engagementAnalytics,
    VisibilityAnalyticsService visibilityAnalytics,
    ReportingService reportingService) : IDashboardService
{
    private static readonly DateTime AllTimeStartUtc = DateTime.UnixEpoch; // 1970-01-01T00:00:00Z

    public async Task<UserDashboardDto> GetMyDashboardAsync(
        Guid userId,
        DateTime? fromUtc,
        DateTime? toUtc,
        CancellationToken cancellationToken = default)
    {
        var endUtc = NormalizeUtc(toUtc) ?? DateTime.UtcNow;
        var startUtc = NormalizeUtc(fromUtc) ?? AllTimeStartUtc;

        if (startUtc > endUtc)
        {
            throw new BusinessRuleException("fromUtc cannot be later than toUtc.");
        }

        var actorId = userId.ToString();
        var fromDate = DateOnly.FromDateTime(startUtc);
        var toDate = DateOnly.FromDateTime(endUtc);

        // 1. Outbound activity + inbound profile/follow metrics
        var summary = await userContentAnalytics.GetUserSummaryAsync(
            userId: actorId,
            fromUtc: startUtc,
            toUtc: endUtc,
            ct: cancellationToken);

        // 2. Engagement actions performed by this user
        var engagement = await engagementAnalytics.GetEngagementMetricsAsync(
            fromUtc: startUtc,
            toUtc: endUtc,
            entityId: null,
            actorId: actorId,
            ct: cancellationToken);

        // 3. Visibility metrics (impressions, reach, qualified views) for posts viewed by this user (actorId scope)
        var visibility = await visibilityAnalytics.GetVisibilityMetricsAsync(
            fromUtc: startUtc,
            toUtc: endUtc,
            entityId: null,
            actorId: actorId,
            ct: cancellationToken);

        // 4. Hybrid rollup + live raw_events visibility till now for posts viewed by this user (actorId scope)
        var visibilityTillNow = await reportingService.GetVisibilityTillNowAsync(
            fromUtc: startUtc,
            entityId: null,
            actorId: actorId,
            ct: cancellationToken);

        // 5. Daily activity rows from DailyActorRollups (refreshed on startup +15s and hourly)
        var dailyActivity = await reportingService.GetUserDailyReportAsync(
            userId: actorId,
            fromUtc: fromDate,
            toUtc: toDate,
            eventType: null,
            ct: cancellationToken);

        return new UserDashboardDto(
            UserId: userId,
            FromUtc: startUtc,
            ToUtc: endUtc,
            Summary: summary.ToDto(),
            Engagement: engagement.ToDto(),
            Visibility: visibility.ToDto(),
            VisibilityTillNow: visibilityTillNow.ToDto(),
            DailyActivity: dailyActivity.Select(r => r.ToDto()).ToList());
    }

    private static DateTime? NormalizeUtc(DateTime? value) => value switch
    {
        null => null,
        { Kind: DateTimeKind.Utc } dt => dt,
        { Kind: DateTimeKind.Local } dt => dt.ToUniversalTime(),
        var dt => DateTime.SpecifyKind(dt.Value, DateTimeKind.Utc)
    };
}