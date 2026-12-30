using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Likes;
using BlogApplication.Application.DTOs.Users;
using BlogApplication.Application.Interfaces.Persistence;
using BlogApplication.Application.Interfaces.Services;
using BlogApplication.Domain.Entities;
using BlogApplication.Domain.Enums;
using BlogApplication.Infrastructure.Analytics;
using BlogApplication.Infrastructure.BackgroundJobs;
using SocialAnalytics.Contracts.Constants;
using SocialAnalytics.Contracts.Enums;

namespace BlogApplication.Infrastructure.Services;

public sealed class LikeService(
    IUnitOfWork unitOfWork,
    IAnalyticsEventPublisher analyticsEventPublisher,
    IBackgroundTaskQueue backgroundTaskQueue) : ILikeService
{
    public async Task<LikeStatusDto> LikePostAsync(
        Guid postId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var post = await unitOfWork.Posts.GetByIdAsync(postId, trackChanges: false, cancellationToken)
            ?? throw new NotFoundException("Post not found.");

        if (await unitOfWork.Likes.HasLikedPostAsync(postId, userId, cancellationToken))
        {
            throw new ConflictException("You have already liked this post.");
        }

        var count = 0;
        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            await unitOfWork.Likes.AddPostLikeAsync(postId, userId, ct);
            count = await unitOfWork.Likes.AdjustPostLikeCountAsync(postId, +1, ct);
        }, cancellationToken);

        if (post.UserId != userId)
        {
            await backgroundTaskQueue.EnqueueNotificationAsync(
                post.UserId,
                userId,
                NotificationType.PostLiked,
                "liked your post.",
                postId: postId);
        }

        await analyticsEventPublisher.PublishAsync(
            EventTypes.Engagement.PostLiked,
            EntityType.Post,
            postId,
            userId);

        return new LikeStatusDto(postId, count, true);
    }

    public async Task<LikeStatusDto> UnlikePostAsync(
        Guid postId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        if (!await unitOfWork.Posts.AnyAsync(p => p.Id == postId, cancellationToken))
        {
            throw new NotFoundException("Post not found.");
        }

        var count = 0;
        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var removed = await unitOfWork.Likes.RemovePostLikeAsync(postId, userId, ct);
            if (!removed)
            {
                throw new NotFoundException("You have not liked this post.");
            }

            count = await unitOfWork.Likes.AdjustPostLikeCountAsync(postId, -1, ct);
        }, cancellationToken);

        await analyticsEventPublisher.PublishAsync(
            EventTypes.Engagement.PostUnliked,
            EntityType.Post,
            postId,
            userId);

        return new LikeStatusDto(postId, count, false);
    }

    public async Task<LikeStatusDto> GetPostLikeCountAsync(
        Guid postId,
        Guid? viewerUserId,
        CancellationToken cancellationToken = default)
    {
        var post = await unitOfWork.Posts.GetByIdAsync(postId, trackChanges: false, cancellationToken)
            ?? throw new NotFoundException("Post not found.");

        var isLiked = viewerUserId.HasValue &&
            await unitOfWork.Likes.HasLikedPostAsync(postId, viewerUserId.Value, cancellationToken);

        return new LikeStatusDto(postId, post.LikeCount, isLiked);
    }

    public async Task<PagedResult<UserSummaryDto>> GetUsersWhoLikedPostAsync(
        Guid postId,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        if (!await unitOfWork.Posts.AnyAsync(p => p.Id == postId, cancellationToken))
        {
            throw new NotFoundException("Post not found.");
        }

        return await unitOfWork.Likes.GetUsersWhoLikedPostAsync(postId, viewerUserId, pagination, cancellationToken);
    }

    public async Task<LikeStatusDto> LikeCommentAsync(
        Guid commentId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        if (!await unitOfWork.Comments.AnyAsync(c => c.Id == commentId, cancellationToken))
        {
            throw new NotFoundException("Comment not found.");
        }

        if (await unitOfWork.Likes.HasLikedCommentAsync(commentId, userId, cancellationToken))
        {
            throw new ConflictException("You have already liked this comment.");
        }

        var count = 0;
        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            await unitOfWork.Likes.AddCommentLikeAsync(commentId, userId, ct);
            count = await unitOfWork.Likes.AdjustCommentLikeCountAsync(commentId, +1, ct);
        }, cancellationToken);

        await analyticsEventPublisher.PublishAsync(
            EventTypes.Engagement.CommentLiked,
            EntityType.Comment,
            commentId,
            userId);

        return new LikeStatusDto(commentId, count, true);
    }

    public async Task<LikeStatusDto> UnlikeCommentAsync(
        Guid commentId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        if (!await unitOfWork.Comments.AnyAsync(c => c.Id == commentId, cancellationToken))
        {
            throw new NotFoundException("Comment not found.");
        }

        var count = 0;
        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var removed = await unitOfWork.Likes.RemoveCommentLikeAsync(commentId, userId, ct);
            if (!removed)
            {
                throw new NotFoundException("You have not liked this comment.");
            }

            count = await unitOfWork.Likes.AdjustCommentLikeCountAsync(commentId, -1, ct);
        }, cancellationToken);

        return new LikeStatusDto(commentId, count, false);
    }

    public async Task<LikeStatusDto> GetCommentLikeCountAsync(
        Guid commentId,
        Guid? viewerUserId,
        CancellationToken cancellationToken = default)
    {
        var comment = await unitOfWork.Comments.GetByIdAsync(commentId, trackChanges: false, cancellationToken)
            ?? throw new NotFoundException("Comment not found.");

        var isLiked = viewerUserId.HasValue &&
            await unitOfWork.Likes.HasLikedCommentAsync(commentId, viewerUserId.Value, cancellationToken);

        return new LikeStatusDto(commentId, comment.LikeCount, isLiked);
    }
}
