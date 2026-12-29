using BlogApplication.Application.DTOs.Analytics;
using SocialAnalytics.Core.Models;
using SocialAnalytics.EfCore.Analytics;

namespace BlogApplication.Infrastructure.Services;

internal static class AnalyticsMapper
{
    public static UserSummaryMetricsDto ToDto(this UserSummaryMetricsResponse source) => new(
        UserId: source.UserId,
        FromUtc: source.FromUtc,
        ToUtc: source.ToUtc,
        PostsCreated: source.PostsCreated,
        LikesGiven: source.LikesGiven,
        CommentsWritten: source.CommentsWritten,
        SharesMade: source.SharesMade,
        SavesMade: source.SavesMade,
        PostsViewed: source.PostsViewed,
        ProfileImpressions: source.ProfileImpressions,
        ProfileReach: source.ProfileReach,
        FollowersGained: source.FollowersGained,
        FollowersLost: source.FollowersLost,
        NetFollowers: source.NetFollowers);

    public static EngagementMetricsDto ToDto(this EngagementMetricsResponse source) => new(
        ActorId: source.ActorId,
        EntityId: source.EntityId,
        FromUtc: source.FromUtc,
        ToUtc: source.ToUtc,
        PostLikes: source.PostLikes,
        PostUnlikes: source.PostUnlikes,
        NetPostLikes: source.NetPostLikes,
        CommentsCreated: source.CommentsCreated,
        CommentLikes: source.CommentLikes,
        ContentShared: source.ContentShared,
        ContentSaved: source.ContentSaved,
        TotalEngagements: source.TotalEngagements,
        UniqueEngagedUsers: source.UniqueEngagedUsers);

    public static VisibilityMetricsDto ToDto(this VisibilityMetricsResponse source) => new(
        EntityId: source.EntityId,
        FromUtc: source.FromUtc,
        ToUtc: source.ToUtc,
        Impressions: source.Impressions,
        Reach: source.Reach,
        QualifiedViews: source.QualifiedViews,
        UniqueQualifiedViewers: source.UniqueQualifiedViewers,
        Frequency: source.Frequency,
        QualifiedViewRatePercent: source.QualifiedViewRatePercent);

    public static VisibilityTillNowDto ToDto(this VisibilityTillNowResult source) => new(
        FromUtc: source.FromUtc,
        ToUtc: source.ToUtc,
        TotalImpressions: source.TotalImpressions,
        TotalQualifiedViews: source.TotalQualifiedViews,
        TodayImpressions: source.TodayImpressions,
        TodayQualifiedViews: source.TodayQualifiedViews);

    public static UserDailyActivityDto ToDto(this UserDailyReportRow source) => new(
        DateUtc: source.DateUtc,
        ActorId: source.ActorId,
        EventType: source.EventType,
        EventCount: source.EventCount,
        ComputedAtUtc: source.ComputedAtUtc);
}
