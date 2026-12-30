using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Users;
using BlogApplication.Application.Interfaces.Persistence;
using BlogApplication.Application.Interfaces.Services;
using BlogApplication.Domain.Entities;
using BlogApplication.Domain.Enums;
using BlogApplication.Infrastructure.Analytics;
using BlogApplication.Infrastructure.BackgroundJobs;
using Microsoft.AspNetCore.Identity;
using SocialAnalytics.Contracts.Constants;
using SocialAnalytics.Contracts.Enums;

namespace BlogApplication.Infrastructure.Identity;

public sealed class UserService(
    UserManager<ApplicationUser> userManager,
    IUnitOfWork unitOfWork,
    IFileStorageService fileStorageService,
    IAnalyticsEventPublisher analyticsEventPublisher,
    IBackgroundTaskQueue backgroundTaskQueue) : IUserService
{
    public async Task<UserProfileDto> GetProfileByIdAsync(
        Guid userId,
        Guid? viewerUserId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        var includeEmail = isAdmin || (viewerUserId.HasValue && viewerUserId.Value == userId);
        var profile = await unitOfWork.Users.GetProfileByIdAsync(userId, viewerUserId, includeEmail, cancellationToken);

        return profile ?? throw new NotFoundException("User not found.");
    }

    public async Task<UserProfileDto> GetProfileByUserNameAsync(
        string userName,
        Guid? viewerUserId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        var profile = await unitOfWork.Users.GetProfileByUserNameAsync(userName, viewerUserId, includeEmail: false, cancellationToken)
            ?? throw new NotFoundException("User not found.");

        if (isAdmin || (viewerUserId.HasValue && viewerUserId.Value == profile.Id))
        {
            var fullProfile = await unitOfWork.Users.GetProfileByIdAsync(profile.Id, viewerUserId, includeEmail: true, cancellationToken);
            if (fullProfile is not null)
            {
                return fullProfile;
            }
        }

        return profile;
    }

    public async Task<UserProfileDto> UpdateProfileAsync(
        Guid userId,
        UpdateUserProfileRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var user = await userManager.FindByIdAsync(userId.ToString())
            ?? throw new NotFoundException("User not found.");

        user.DisplayName = request.DisplayName.Trim();
        user.Bio = string.IsNullOrWhiteSpace(request.Bio) ? null : request.Bio.Trim();

        var result = await userManager.UpdateAsync(user);
        if (!result.Succeeded)
        {
            throw new BusinessRuleException(
                "Failed to update user profile.",
                result.Errors.Select(e => e.Description));
        }

        return await GetProfileByIdAsync(userId, userId, isAdmin: false, cancellationToken);
    }

    public async Task<UploadProfileImageResponseDto> UploadProfileImageAsync(
        Guid userId,
        FileUploadInput file,
        CancellationToken cancellationToken = default)
    {
        var user = await userManager.FindByIdAsync(userId.ToString())
            ?? throw new NotFoundException("User not found.");

        var previousStorageKey = user.ProfileImageStorageKey;
        var uploadResult = await fileStorageService.SaveImageAsync(file, "profiles", cancellationToken);

        user.ProfileImageUrl = uploadResult.PublicUrl;
        user.ProfileImageStorageKey = uploadResult.StorageKey;

        var updateResult = await userManager.UpdateAsync(user);
        if (!updateResult.Succeeded)
        {
            await fileStorageService.DeleteFileAsync(uploadResult.StorageKey, cancellationToken);
            throw new BusinessRuleException(
                "Failed to save profile image.",
                updateResult.Errors.Select(e => e.Description));
        }

        if (!string.IsNullOrWhiteSpace(previousStorageKey))
        {
            await fileStorageService.DeleteFileAsync(previousStorageKey, cancellationToken);
        }

        return new UploadProfileImageResponseDto(uploadResult.PublicUrl);
    }

    public async Task FollowUserAsync(
        Guid followerId,
        Guid targetUserId,
        CancellationToken cancellationToken = default)
    {
        if (followerId == targetUserId)
        {
            throw new BusinessRuleException("You cannot follow yourself.");
        }

        if (!await unitOfWork.Users.ExistsAsync(targetUserId, cancellationToken))
        {
            throw new NotFoundException("Target user not found.");
        }

        if (await unitOfWork.Users.IsFollowingAsync(followerId, targetUserId, cancellationToken))
        {
            throw new ConflictException("You are already following this user.");
        }

        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            await unitOfWork.Users.AddFollowAsync(followerId, targetUserId, ct);
            await unitOfWork.Users.AdjustFollowCountsAsync(followerId, targetUserId, +1, ct);
        }, cancellationToken);

        await backgroundTaskQueue.EnqueueNotificationAsync(
            targetUserId,
            followerId,
            NotificationType.UserFollowed,
            "started following you.");

        await analyticsEventPublisher.PublishAsync(
            EventTypes.Engagement.UserFollowed,
            EntityType.User,
            targetUserId,
            followerId);
    }

    public async Task UnfollowUserAsync(
        Guid followerId,
        Guid targetUserId,
        CancellationToken cancellationToken = default)
    {
        if (followerId == targetUserId)
        {
            throw new BusinessRuleException("You cannot unfollow yourself.");
        }

        if (!await unitOfWork.Users.ExistsAsync(targetUserId, cancellationToken))
        {
            throw new NotFoundException("Target user not found.");
        }

        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var removed = await unitOfWork.Users.RemoveFollowAsync(followerId, targetUserId, ct);
            if (!removed)
            {
                throw new NotFoundException("You are not following this user.");
            }

            await unitOfWork.Users.AdjustFollowCountsAsync(followerId, targetUserId, -1, ct);
        }, cancellationToken);

        await analyticsEventPublisher.PublishAsync(
            EventTypes.Engagement.UserUnfollowed,
            EntityType.User,
            targetUserId,
            followerId);

    }

    public async Task<PagedResult<UserSummaryDto>> GetFollowersAsync(
        Guid userId,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        if (!await unitOfWork.Users.ExistsAsync(userId, cancellationToken))
        {
            throw new NotFoundException("User not found.");
        }

        return await unitOfWork.Users.GetFollowersAsync(userId, viewerUserId, pagination, cancellationToken);
    }

    public async Task<PagedResult<UserSummaryDto>> GetFollowingAsync(
        Guid userId,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        if (!await unitOfWork.Users.ExistsAsync(userId, cancellationToken))
        {
            throw new NotFoundException("User not found.");
        }

        return await unitOfWork.Users.GetFollowingAsync(userId, viewerUserId, pagination, cancellationToken);
    }
}
