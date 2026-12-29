using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Likes;
using BlogApplication.Application.DTOs.Users;
using BlogApplication.Application.Interfaces.Persistence;
using BlogApplication.Application.Interfaces.Services;
using BlogApplication.Domain.Entities;
using BlogApplication.Domain.Enums;
using SocialAnalytics.Contracts.Common;
using SocialAnalytics.Contracts.Constants;
using SocialAnalytics.Contracts.Enums;
using SocialAnalytics.EfCore.Infrastructure;

namespace BlogApplication.Infrastructure.Services;

public sealed class LikeService(IUnitOfWork unitOfWork,
    EventQueue eventQueue) : ILikeService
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

            if (post.UserId != userId)
            {
                await unitOfWork.Repository<Notification>().AddAsync(new Notification
                {
                    RecipientUserId = post.UserId,
                    ActorUserId = userId,
                    Type = NotificationType.PostLiked,
                    Message = "liked your post.",
                    PostId = postId
                }, ct);
            }
        }, cancellationToken);

        await eventQueue.EnqueueAsync(new EventEnvelope
        {
            EventId = Guid.NewGuid().ToString("N"),
            EventType = EventTypes.Engagement.PostLiked,
            OccurredAtUtc = DateTime.UtcNow,
            ActorId = userId.ToString(),
            EntityType = nameof(EntityType.Post),
            EntityId = postId.ToString(),
            SchemaVersion = 1
        }, CancellationToken.None);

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

        await eventQueue.EnqueueAsync(new EventEnvelope
        {
            EventId = Guid.NewGuid().ToString("N"),
            EventType = EventTypes.Engagement.PostUnliked,
            OccurredAtUtc = DateTime.UtcNow,
            ActorId = userId.ToString(),
            EntityType = nameof(EntityType.Post),
            EntityId = postId.ToString(),
            SchemaVersion = 1
        }, CancellationToken.None);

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

        await eventQueue.EnqueueAsync(new EventEnvelope
        {
            EventId = Guid.NewGuid().ToString("N"),
            EventType = EventTypes.Engagement.CommentLiked,
            OccurredAtUtc = DateTime.UtcNow,
            ActorId = userId.ToString(),
            EntityType = nameof(EntityType.Comment),
            EntityId = commentId.ToString(),
            SchemaVersion = 1
        }, CancellationToken.None);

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
