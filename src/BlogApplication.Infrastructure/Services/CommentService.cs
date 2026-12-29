using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Comments;
using BlogApplication.Application.Interfaces.Persistence;
using BlogApplication.Application.Interfaces.Services;
using BlogApplication.Domain.Entities;
using BlogApplication.Domain.Enums;
using SocialAnalytics.Contracts.Common;
using SocialAnalytics.Contracts.Constants;
using SocialAnalytics.Contracts.Enums;
using SocialAnalytics.EfCore.Infrastructure;

namespace BlogApplication.Infrastructure.Services;

public sealed class CommentService(
    IUnitOfWork unitOfWork,
    EventQueue eventQueue) : ICommentService
{
    public async Task<CommentDto> CreateCommentAsync(
        Guid userId,
        CreateCommentRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var post = await unitOfWork.Posts.GetByIdAsync(request.PostId, trackChanges: false, cancellationToken)
            ?? throw new NotFoundException("Post not found.");

        var depth = 0;
        Guid? notifyRecipientId = null;
        NotificationType notificationType = NotificationType.CommentAdded;
        var notificationMessage = "commented on your post.";

        if (request.ParentCommentId.HasValue)
        {
            var parent = await unitOfWork.Comments.GetByIdIncludingDeletedAsync(
                request.ParentCommentId.Value,
                trackChanges: false,
                cancellationToken) ?? throw new NotFoundException("Parent comment not found.");

            if (parent.IsDeleted)
            {
                throw new BusinessRuleException("Cannot reply to a deleted comment.");
            }

            if (parent.PostId != request.PostId)
            {
                throw new BusinessRuleException("Cannot reply to a comment belonging to a different post.");
            }

            if (parent.Depth >= Comment.MaxDepth)
            {
                throw new BusinessRuleException(
                    $"Maximum comment nesting depth of {Comment.MaxDepth + 1} levels (depth 0 to {Comment.MaxDepth}) has been reached.");
            }

            depth = parent.Depth + 1;
            if (parent.UserId != userId)
            {
                notifyRecipientId = parent.UserId;
                notificationType = NotificationType.CommentReplied;
                notificationMessage = "replied to your comment.";
            }
        }
        else if (post.UserId != userId)
        {
            notifyRecipientId = post.UserId;
        }

        var comment = new Comment
        {
            PostId = request.PostId,
            UserId = userId,
            ParentCommentId = request.ParentCommentId,
            Content = request.Content.Trim(),
            Depth = depth
        };

        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            await unitOfWork.Comments.AddAsync(comment, ct);
            await unitOfWork.Comments.AdjustPostCommentCountAsync(request.PostId, +1, ct);

            if (notifyRecipientId.HasValue)
            {
                await unitOfWork.Repository<Notification>().AddAsync(new Notification
                {
                    RecipientUserId = notifyRecipientId.Value,
                    ActorUserId = userId,
                    Type = notificationType,
                    Message = notificationMessage,
                    PostId = request.PostId,
                    CommentId = comment.Id
                }, ct);
            }
        }, cancellationToken);

        await eventQueue.EnqueueAsync(new EventEnvelope
        {
            EventId = Guid.NewGuid().ToString("N"),
            EventType = EventTypes.Engagement.CommentCreated,
            OccurredAtUtc = DateTime.UtcNow,
            ActorId = userId.ToString(),
            EntityType = nameof(EntityType.Comment),
            EntityId = comment.Id.ToString(),
            SchemaVersion = 1
        }, CancellationToken.None);

        return await unitOfWork.Comments.GetCommentDtoByIdAsync(comment.Id, userId, cancellationToken)
            ?? throw new NotFoundException("Created comment could not be retrieved.");
    }

    public async Task<CommentDto> UpdateCommentAsync(
        Guid commentId,
        Guid currentUserId,
        bool isAdmin,
        UpdateCommentRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var comment = await unitOfWork.Comments.GetByIdAsync(commentId, trackChanges: true, cancellationToken)
            ?? throw new NotFoundException("Comment not found.");

        if (comment.UserId != currentUserId && !isAdmin)
        {
            throw new ForbiddenException("You do not have permission to edit this comment.");
        }

        comment.Content = request.Content.Trim();
        unitOfWork.Comments.Update(comment);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return await unitOfWork.Comments.GetCommentDtoByIdAsync(comment.Id, currentUserId, cancellationToken)
            ?? throw new NotFoundException("Comment not found.");
    }

    public async Task DeleteCommentAsync(
        Guid commentId,
        Guid currentUserId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        var comment = await unitOfWork.Comments.GetByIdAsync(commentId, trackChanges: true, cancellationToken)
            ?? throw new NotFoundException("Comment not found.");

        if (comment.UserId != currentUserId && !isAdmin)
        {
            throw new ForbiddenException("You do not have permission to delete this comment.");
        }

        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            // Soft deletion preserves the self-referencing hierarchy for existing child replies.
            unitOfWork.Comments.SoftDelete(comment);
            await unitOfWork.Comments.AdjustPostCommentCountAsync(comment.PostId, -1, ct);
        }, cancellationToken);
    }

    public async Task<PagedResult<CommentDto>> GetCommentsByPostAsync(
        Guid postId,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        if (!await unitOfWork.Posts.AnyAsync(p => p.Id == postId, cancellationToken))
        {
            throw new NotFoundException("Post not found.");
        }

        return await unitOfWork.Comments.GetTopLevelCommentsByPostAsync(postId, viewerUserId, pagination, cancellationToken);
    }

    public async Task<IReadOnlyList<CommentTreeDto>> GetRepliesAsync(
        Guid commentId,
        Guid? viewerUserId,
        CancellationToken cancellationToken = default)
    {
        var exists = await unitOfWork.Comments.GetByIdIncludingDeletedAsync(commentId, trackChanges: false, cancellationToken);
        if (exists is null)
        {
            throw new NotFoundException("Comment not found.");
        }

        return await unitOfWork.Comments.GetRepliesTreeAsync(commentId, viewerUserId, cancellationToken);
    }
}
