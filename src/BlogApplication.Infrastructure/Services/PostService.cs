using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Posts;
using BlogApplication.Application.Interfaces.Persistence;
using BlogApplication.Application.Interfaces.Services;
using BlogApplication.Domain.Entities;
using SocialAnalytics.Contracts.Common;
using SocialAnalytics.Contracts.Constants;
using SocialAnalytics.Contracts.Enums;
using SocialAnalytics.EfCore.Analytics;
using SocialAnalytics.EfCore.Infrastructure;


namespace BlogApplication.Infrastructure.Services;

public sealed class PostService(
    IUnitOfWork unitOfWork,
    IFileStorageService fileStorageService,
    EventQueue eventQueue,
    EngagementAnalyticsService engagementAnalytics,
    VisibilityAnalyticsService visibilityAnalytics,
    ReportingService reportingService) : IPostService
{
    private const int MaxImagesPerPost = 10;

    public async Task<PostDto> CreatePostAsync(
        Guid authorId,
        CreatePostRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var post = new Post
        {
            UserId = authorId,
            Title = request.Title.Trim(),
            Content = request.Content.Trim()
        };

        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            await unitOfWork.Posts.AddAsync(post, ct);
            await AttachCategoriesAsync(post, request.CategoryIds, ct);
            await AttachHashtagsAsync(post, request.Hashtags, ct);
            await unitOfWork.Posts.AdjustUserPostCountAsync(authorId, +1, ct);
        }, cancellationToken);

        await eventQueue.EnqueueAsync(new EventEnvelope
        {
            EventId = Guid.NewGuid().ToString("N"),
            EventType = EventTypes.Content.PostCreated,
            OccurredAtUtc = DateTime.UtcNow,
            ActorId = authorId.ToString(),
            EntityType = nameof(EntityType.Post),
            EntityId = post.Id.ToString(),
            SchemaVersion = 1
        }, CancellationToken.None);

        return await unitOfWork.Posts.GetPostDtoByIdAsync(post.Id, authorId, cancellationToken)
            ?? throw new NotFoundException("Created post could not be retrieved.");
    }

    public async Task<PostDto> UpdatePostAsync(
        Guid postId,
        Guid currentUserId,
        bool isAdmin,
        UpdatePostRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var post = await unitOfWork.Posts.GetPostWithDetailsAsync(postId, trackChanges: true, cancellationToken)
            ?? throw new NotFoundException("Post not found.");

        EnsureCanModify(post.UserId, currentUserId, isAdmin);

        post.Title = request.Title.Trim();
        post.Content = request.Content.Trim();

        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            if (request.CategoryIds is not null)
            {
                post.PostCategories.Clear();
                await AttachCategoriesAsync(post, request.CategoryIds, ct);
            }

            if (request.Hashtags is not null)
            {
                post.PostHashtags.Clear();
                await AttachHashtagsAsync(post, request.Hashtags, ct);
            }

            unitOfWork.Posts.Update(post);
        }, cancellationToken);

        await eventQueue.EnqueueAsync(new EventEnvelope
        {
            EventId = Guid.NewGuid().ToString("N"),
            EventType = EventTypes.Content.PostUpdated,
            OccurredAtUtc = DateTime.UtcNow,
            ActorId = currentUserId.ToString(),
            EntityType = nameof(EntityType.Post),
            EntityId = post.Id.ToString(),
            SchemaVersion = 1
        }, CancellationToken.None);

        return await unitOfWork.Posts.GetPostDtoByIdAsync(post.Id, currentUserId, cancellationToken)
            ?? throw new NotFoundException("Post not found.");
    }

    public async Task DeletePostAsync(
        Guid postId,
        Guid currentUserId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        var post = await unitOfWork.Posts.GetByIdAsync(postId, trackChanges: true, cancellationToken)
            ?? throw new NotFoundException("Post not found.");

        EnsureCanModify(post.UserId, currentUserId, isAdmin);

        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            unitOfWork.Posts.SoftDelete(post);
            await unitOfWork.Posts.AdjustUserPostCountAsync(post.UserId, -1, ct);
        }, cancellationToken);

        await eventQueue.EnqueueAsync(new EventEnvelope
        {
            EventId = Guid.NewGuid().ToString("N"),
            EventType = EventTypes.Content.PostDeleted,
            OccurredAtUtc = DateTime.UtcNow,
            ActorId = currentUserId.ToString(),
            EntityType = nameof(EntityType.Post),
            EntityId = post.Id.ToString(),
            SchemaVersion = 1
        }, CancellationToken.None);
    }

    public async Task<PostDto> GetPostByIdAsync(
        Guid postId,
        Guid? viewerUserId,
        CancellationToken cancellationToken = default)
    {
        return await unitOfWork.Posts.GetPostDtoByIdAsync(postId, viewerUserId, cancellationToken)
            ?? throw new NotFoundException("Post not found.");
    }

    public Task<PagedResult<PostListItemDto>> GetPostsAsync(
        PostQueryParams queryParams,
        Guid? viewerUserId,
        CancellationToken cancellationToken = default)
    {
        return unitOfWork.Posts.SearchPostsAsync(queryParams, viewerUserId, cancellationToken);
    }

    public Task<PagedResult<PostListItemDto>> GetPostsByUserAsync(
        Guid userId,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        var queryParams = new PostQueryParams
        {
            AuthorId = userId,
            PageNumber = pagination.PageNumber,
            PageSize = pagination.PageSize,
            SortBy = pagination.SortBy ?? "newest",
            SortDirection = pagination.SortDirection
        };

        return unitOfWork.Posts.SearchPostsAsync(queryParams, viewerUserId, cancellationToken);
    }

    public Task<PagedResult<PostListItemDto>> GetPostsByCategorySlugAsync(
        string slug,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        var queryParams = new PostQueryParams
        {
            CategorySlug = slug,
            PageNumber = pagination.PageNumber,
            PageSize = pagination.PageSize,
            SortBy = pagination.SortBy ?? "newest",
            SortDirection = pagination.SortDirection
        };

        return unitOfWork.Posts.SearchPostsAsync(queryParams, viewerUserId, cancellationToken);
    }

    public Task<PagedResult<PostListItemDto>> GetPostsByHashtagAsync(
        string hashtag,
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        var queryParams = new PostQueryParams
        {
            Hashtag = hashtag,
            PageNumber = pagination.PageNumber,
            PageSize = pagination.PageSize,
            SortBy = pagination.SortBy ?? "newest",
            SortDirection = pagination.SortDirection
        };

        return unitOfWork.Posts.SearchPostsAsync(queryParams, viewerUserId, cancellationToken);
    }

    public Task<PagedResult<PostListItemDto>> GetFollowingFeedAsync(
        Guid userId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        return unitOfWork.Posts.GetFollowingFeedAsync(userId, pagination, cancellationToken);
    }

    public Task<PagedResult<PostListItemDto>> GetLatestPostsAsync(
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        var queryParams = new PostQueryParams
        {
            PageNumber = pagination.PageNumber,
            PageSize = pagination.PageSize,
            SortBy = "newest",
            SortDirection = "desc"
        };

        return unitOfWork.Posts.SearchPostsAsync(queryParams, viewerUserId, cancellationToken);
    }

    public Task<PagedResult<PostListItemDto>> GetPopularPostsAsync(
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        return unitOfWork.Posts.GetPopularPostsAsync(viewerUserId, pagination, cancellationToken);
    }

    public Task<PagedResult<PostListItemDto>> GetTrendingPostsAsync(
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        return unitOfWork.Posts.GetTrendingPostsAsync(viewerUserId, pagination, lookbackDays: 7, cancellationToken);
    }

    public Task<PagedResult<PostListItemDto>> GetMostViewedPostsAsync(
        Guid? viewerUserId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        return unitOfWork.Posts.GetMostViewedPostsAsync(viewerUserId, pagination, cancellationToken);
    }

    public async Task<IReadOnlyList<PostImageDto>> UploadPostImagesAsync(
        Guid postId,
        Guid currentUserId,
        bool isAdmin,
        IReadOnlyList<FileUploadInput> files,
        CancellationToken cancellationToken = default)
    {
        if (files.Count == 0)
        {
            throw new BusinessRuleException("Please provide at least one image or video file.");
        }

        var post = await unitOfWork.Posts.GetPostWithDetailsAsync(postId, trackChanges: true, cancellationToken)
            ?? throw new NotFoundException("Post not found.");

        EnsureCanModify(post.UserId, currentUserId, isAdmin);

        if (post.Images.Count + files.Count > MaxImagesPerPost)
        {
            throw new BusinessRuleException($"A post can contain at most {MaxImagesPerPost} images or videos.");
        }

        var uploadedKeys = new List<string>();
        var createdImages = new List<PostImage>();
        var nextOrder = post.Images.Count == 0 ? 0 : post.Images.Max(i => i.DisplayOrder) + 1;

        try
        {
            foreach (var file in files)
            {
                var result = await fileStorageService.SaveMediaAsync(file, $"posts/{post.Id:N}", cancellationToken);
                uploadedKeys.Add(result.StorageKey);

                createdImages.Add(new PostImage
                {
                    PostId = post.Id,
                    ImageUrl = result.PublicUrl,
                    StorageKey = result.StorageKey,
                    DisplayOrder = nextOrder++
                });
            }

            await unitOfWork.Repository<PostImage>().AddRangeAsync(createdImages, cancellationToken);
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
        catch
        {
            foreach (var key in uploadedKeys)
            {
                await fileStorageService.DeleteFileAsync(key, cancellationToken);
            }

            throw;
        }

        return createdImages
            .Select(i => new PostImageDto(i.Id, i.ImageUrl, i.AltText, i.DisplayOrder))
            .ToList();
    }

    public async Task DeletePostImageAsync(
        Guid postId,
        Guid imageId,
        Guid currentUserId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        var post = await unitOfWork.Posts.GetPostWithDetailsAsync(postId, trackChanges: false, cancellationToken)
            ?? throw new NotFoundException("Post not found.");

        EnsureCanModify(post.UserId, currentUserId, isAdmin);

        var imageRepo = unitOfWork.Repository<PostImage>();
        var image = await imageRepo.FirstOrDefaultAsync(
            i => i.Id == imageId && i.PostId == postId,
            trackChanges: true,
            cancellationToken) ?? throw new NotFoundException("Post image not found.");

        imageRepo.SoftDelete(image);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        await fileStorageService.DeleteFileAsync(image.StorageKey, cancellationToken);
    }

    public async Task<PostViewCountDto> RecordPostViewAsync(
        Guid postId,
        Guid? userId,
        string? ipAddress,
        string? userAgent,
        CancellationToken cancellationToken = default)
    {
        var post = await unitOfWork.Posts.GetByIdAsync(postId, trackChanges: false, cancellationToken)
            ?? throw new NotFoundException("Post not found.");

        var counted = false;
        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            counted = await unitOfWork.Posts.TryRecordViewAsync(postId, userId, ipAddress, userAgent, ct);
        }, cancellationToken);

        if (counted)
        {
            await eventQueue.EnqueueAsync(new EventEnvelope
            {
                EventId = Guid.NewGuid().ToString("N"),
                EventType = EventTypes.Visibility.PostViewQualified, 
                OccurredAtUtc = DateTime.UtcNow,
                ActorId = userId?.ToString(),
                EntityType = nameof(EntityType.Post),
                EntityId = postId.ToString(),
                SchemaVersion = 1
            }, CancellationToken.None);
        }

        return new PostViewCountDto(postId, counted ? post.ViewCount + 1 : post.ViewCount, counted);
    }

    public async Task<PostViewCountDto> GetPostViewCountAsync(
        Guid postId,
        CancellationToken cancellationToken = default)
    {
        var post = await unitOfWork.Posts.GetByIdAsync(postId, trackChanges: false, cancellationToken)
            ?? throw new NotFoundException("Post not found.");

        return new PostViewCountDto(postId, post.ViewCount, false);
    }

    public async Task<PostAnalyticsDto> GetPostAnalyticsAsync(
        Guid postId,
        Guid currentUserId,
        bool isAdmin,
        DateTime? fromUtc,
        DateTime? toUtc,
        CancellationToken cancellationToken = default)
    {
        var post = await unitOfWork.Posts.GetByIdAsync(postId, trackChanges: false, cancellationToken)
            ?? throw new NotFoundException("Post not found.");

        EnsureCanModify(post.UserId, currentUserId, isAdmin);

        var endUtc = NormalizeUtc(toUtc) ?? DateTime.UtcNow;
        var startUtc = NormalizeUtc(fromUtc) ?? DateTime.UnixEpoch; // all-time by default

        if (startUtc > endUtc)
        {
            throw new BusinessRuleException("fromUtc cannot be later than toUtc.");
        }

        var entityId = postId.ToString();

        var engagement = await engagementAnalytics.GetEngagementMetricsAsync(
            fromUtc: startUtc,
            toUtc: endUtc,
            entityId: entityId,
            actorId: null,
            ct: cancellationToken);

        var visibility = await visibilityAnalytics.GetVisibilityMetricsAsync(
            fromUtc: startUtc,
            toUtc: endUtc,
            entityId: entityId,
            actorId: null,
            ct: cancellationToken);

        var visibilityTillNow = await reportingService.GetVisibilityTillNowAsync(
            fromUtc: startUtc,
            entityId: entityId,
            actorId: null,
            ct: cancellationToken);

        return new PostAnalyticsDto(
            PostId: postId,
            FromUtc: startUtc,
            ToUtc: endUtc,
            Engagement: engagement.ToDto(),
            Visibility: visibility.ToDto(),
            VisibilityTillNow: visibilityTillNow.ToDto());
    }

    private static DateTime? NormalizeUtc(DateTime? value) => value switch
    {
        null => null,
        { Kind: DateTimeKind.Utc } dt => dt,
        { Kind: DateTimeKind.Local } dt => dt.ToUniversalTime(),
        var dt => DateTime.SpecifyKind(dt.Value, DateTimeKind.Utc)
    };

    private async Task AttachCategoriesAsync(
        Post post,
        IReadOnlyList<Guid>? categoryIds,
        CancellationToken cancellationToken)
    {
        if (categoryIds is null || categoryIds.Count == 0)
        {
            return;
        }

        var distinctIds = categoryIds.Distinct().ToList();
        var existingCategories = await unitOfWork.Repository<Category>().FindAsync(
            c => distinctIds.Contains(c.Id),
            trackChanges: false,
            cancellationToken);

        if (existingCategories.Count != distinctIds.Count)
        {
            throw new BusinessRuleException("One or more specified categories do not exist.");
        }

        foreach (var categoryId in distinctIds)
        {
            post.PostCategories.Add(new PostCategory
            {
                PostId = post.Id,
                CategoryId = categoryId
            });
        }
    }

    private async Task AttachHashtagsAsync(
        Post post,
        IReadOnlyList<string>? rawHashtags,
        CancellationToken cancellationToken)
    {
        if (rawHashtags is null || rawHashtags.Count == 0)
        {
            return;
        }

        var normalizedTags = rawHashtags
            .Select(t => t.Trim().TrimStart('#'))
            .Where(t => !string.IsNullOrWhiteSpace(t))
            .GroupBy(t => t.ToLowerInvariant())
            .Select(g => new { Normalized = g.Key, Name = g.First() })
            .ToList();

        if (normalizedTags.Count == 0)
        {
            return;
        }

        var hashtagRepo = unitOfWork.Repository<Hashtag>();
        var normalizedNames = normalizedTags.Select(t => t.Normalized).ToList();
        var existing = await hashtagRepo.FindAsync(
            h => normalizedNames.Contains(h.NormalizedName),
            trackChanges: true,
            cancellationToken);

        var existingMap = existing.ToDictionary(h => h.NormalizedName);

        foreach (var tag in normalizedTags)
        {
            if (!existingMap.TryGetValue(tag.Normalized, out var hashtag))
            {
                hashtag = new Hashtag
                {
                    Name = tag.Name,
                    NormalizedName = tag.Normalized
                };
                await hashtagRepo.AddAsync(hashtag, cancellationToken);
                existingMap[tag.Normalized] = hashtag;
            }

            post.PostHashtags.Add(new PostHashtag
            {
                PostId = post.Id,
                HashtagId = hashtag.Id
            });
        }
    }

    private static void EnsureCanModify(Guid ownerUserId, Guid currentUserId, bool isAdmin)
    {
        if (ownerUserId != currentUserId && !isAdmin)
        {
            throw new ForbiddenException("You do not have permission to modify this post.");
        }
    }
}
