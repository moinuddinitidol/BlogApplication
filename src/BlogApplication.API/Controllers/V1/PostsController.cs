using Asp.Versioning;
using BlogApplication.API.Models;
using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Posts;
using BlogApplication.Application.Interfaces.Services;
using BlogApplication.Domain.Constants;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BlogApplication.API.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Authorize]
[Route("api/v{version:apiVersion}/posts")]
public sealed class PostsController(
    IPostService postService,
    ICurrentUserService currentUserService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<PostListItemDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPosts(
        [FromQuery] PostQueryParams queryParams,
        CancellationToken cancellationToken)
    {
        var result = await postService.GetPostsAsync(queryParams, currentUserService.UserId, cancellationToken);
        return Ok(ApiResponse<PagedResult<PostListItemDto>>.Ok(result, "Posts retrieved successfully."));
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(ApiResponse<PostDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetPostById(Guid id, CancellationToken cancellationToken)
    {
        var post = await postService.GetPostByIdAsync(id, currentUserService.UserId, cancellationToken);
        return Ok(ApiResponse<PostDto>.Ok(post, "Post retrieved successfully."));
    }

    [HttpPost]
    [Authorize]
    [ProducesResponseType(typeof(ApiResponse<PostDto>), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreatePost(
        [FromBody] CreatePostRequestDto request,
        [FromServices] IValidator<CreatePostRequestDto> validator,
        CancellationToken cancellationToken)
    {
        await validator.ValidateAndThrowAsync(request, cancellationToken);
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var post = await postService.CreatePostAsync(userId, request, cancellationToken);

        return CreatedAtAction(
            nameof(GetPostById),
            new { id = post.Id, version = "1.0" },
            ApiResponse<PostDto>.Ok(post, "Post created successfully."));
    }

    [HttpPost("with-images")]
    [Authorize]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(104_857_600)]
    [RequestFormLimits(MultipartBodyLengthLimit = 104_857_600)]
    [ProducesResponseType(typeof(ApiResponse<PostDto>), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreatePostWithImages(
        [FromForm] CreatePostWithImagesFormDto form,
        [FromServices] IValidator<CreatePostRequestDto> validator,
        CancellationToken cancellationToken)
    {
        var createRequest = new CreatePostRequestDto(
            form.Title,
            form.Content,
            form.CategoryIds,
            form.Hashtags);

        await validator.ValidateAndThrowAsync(createRequest, cancellationToken);

        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var isAdmin = currentUserService.IsInRole(AppRoles.Admin);
        var post = await postService.CreatePostAsync(userId, createRequest, cancellationToken);

        if (form.Files is { Count: > 0 })
        {
            var streams = new List<Stream>(form.Files.Count);
            try
            {
                var inputs = new List<FileUploadInput>(form.Files.Count);
                foreach (var file in form.Files)
                {
                    var stream = file.OpenReadStream();
                    streams.Add(stream);
                    inputs.Add(new FileUploadInput(stream, file.FileName, file.ContentType, file.Length));
                }

                await postService.UploadPostImagesAsync(post.Id, userId, isAdmin, inputs, cancellationToken);
                post = await postService.GetPostByIdAsync(post.Id, userId, cancellationToken);
            }
            catch
            {
                await postService.DeletePostAsync(post.Id, userId, isAdmin, CancellationToken.None);
                throw;
            }
            finally
            {
                foreach (var stream in streams)
                {
                    await stream.DisposeAsync();
                }
            }
        }

        return CreatedAtAction(
            nameof(GetPostById),
            new { id = post.Id, version = "1.0" },
            ApiResponse<PostDto>.Ok(post, "Post created successfully."));
    }

    [HttpPut("{id:guid}")]
    [Authorize]
    [ProducesResponseType(typeof(ApiResponse<PostDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdatePost(
        Guid id,
        [FromBody] UpdatePostRequestDto request,
        [FromServices] IValidator<UpdatePostRequestDto> validator,
        CancellationToken cancellationToken)
    {
        await validator.ValidateAndThrowAsync(request, cancellationToken);
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var isAdmin = currentUserService.IsInRole(AppRoles.Admin);
        var post = await postService.UpdatePostAsync(id, userId, isAdmin, request, cancellationToken);
        return Ok(ApiResponse<PostDto>.Ok(post, "Post updated successfully."));
    }

    [HttpDelete("{id:guid}")]
    [Authorize]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeletePost(Guid id, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var isAdmin = currentUserService.IsInRole(AppRoles.Admin);
        await postService.DeletePostAsync(id, userId, isAdmin, cancellationToken);
        return Ok(ApiResponse.Ok("Post deleted successfully."));
    }

    [HttpPost("{id:guid}/images")]
    [Authorize]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(104_857_600)]
    [RequestFormLimits(MultipartBodyLengthLimit = 104_857_600)]
    [ProducesResponseType(typeof(ApiResponse<IReadOnlyList<PostImageDto>>), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UploadImages(
        Guid id,
        [FromForm] List<IFormFile> files,
        CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var isAdmin = currentUserService.IsInRole(AppRoles.Admin);

        if (files is null || files.Count == 0)
        {
            throw new BusinessRuleException("Please provide at least one image or video file.");
        }

        var streams = new List<Stream>(files.Count);
        try
        {
            var inputs = new List<FileUploadInput>(files.Count);
            foreach (var file in files)
            {
                var stream = file.OpenReadStream();
                streams.Add(stream);
                inputs.Add(new FileUploadInput(stream, file.FileName, file.ContentType, file.Length));
            }

            var result = await postService.UploadPostImagesAsync(id, userId, isAdmin, inputs, cancellationToken);
            return StatusCode(
                StatusCodes.Status201Created,
                ApiResponse<IReadOnlyList<PostImageDto>>.Ok(result, "Post images uploaded successfully."));
        }
        finally
        {
            foreach (var stream in streams)
            {
                await stream.DisposeAsync();
            }
        }
    }

    [HttpDelete("{id:guid}/images/{imageId:guid}")]
    [Authorize]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteImage(
        Guid id,
        Guid imageId,
        CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var isAdmin = currentUserService.IsInRole(AppRoles.Admin);
        await postService.DeletePostImageAsync(id, imageId, userId, isAdmin, cancellationToken);
        return Ok(ApiResponse.Ok("Post image deleted successfully."));
    }

    [HttpGet("user/{userId:guid}")]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<PostListItemDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPostsByUser(
        Guid userId,
        [FromQuery] PaginationParams pagination,
        CancellationToken cancellationToken)
    {
        var result = await postService.GetPostsByUserAsync(userId, currentUserService.UserId, pagination, cancellationToken);
        return Ok(ApiResponse<PagedResult<PostListItemDto>>.Ok(result, "User posts retrieved successfully."));
    }

    [HttpGet("category/{slug}")]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<PostListItemDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPostsByCategory(
        string slug,
        [FromQuery] PaginationParams pagination,
        CancellationToken cancellationToken)
    {
        var result = await postService.GetPostsByCategorySlugAsync(slug, currentUserService.UserId, pagination, cancellationToken);
        return Ok(ApiResponse<PagedResult<PostListItemDto>>.Ok(result, "Category posts retrieved successfully."));
    }

    [HttpGet("hashtag/{tag}")]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<PostListItemDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPostsByHashtag(
        string tag,
        [FromQuery] PaginationParams pagination,
        CancellationToken cancellationToken)
    {
        var result = await postService.GetPostsByHashtagAsync(tag, currentUserService.UserId, pagination, cancellationToken);
        return Ok(ApiResponse<PagedResult<PostListItemDto>>.Ok(result, "Hashtag posts retrieved successfully."));
    }

    [HttpGet("feed")]
    [Authorize]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<PostListItemDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFollowingFeed(
        [FromQuery] PaginationParams pagination,
        CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var result = await postService.GetFollowingFeedAsync(userId, pagination, cancellationToken);
        return Ok(ApiResponse<PagedResult<PostListItemDto>>.Ok(result, "Feed retrieved successfully."));
    }

    [HttpGet("latest")]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<PostListItemDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetLatestPosts(
        [FromQuery] PaginationParams pagination,
        CancellationToken cancellationToken)
    {
        var result = await postService.GetLatestPostsAsync(currentUserService.UserId, pagination, cancellationToken);
        return Ok(ApiResponse<PagedResult<PostListItemDto>>.Ok(result, "Latest posts retrieved successfully."));
    }

    [HttpGet("popular")]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<PostListItemDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPopularPosts(
        [FromQuery] PaginationParams pagination,
        CancellationToken cancellationToken)
    {
        var result = await postService.GetPopularPostsAsync(currentUserService.UserId, pagination, cancellationToken);
        return Ok(ApiResponse<PagedResult<PostListItemDto>>.Ok(result, "Popular posts retrieved successfully."));
    }

    [HttpGet("trending")]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<PostListItemDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTrendingPosts(
        [FromQuery] PaginationParams pagination,
        CancellationToken cancellationToken)
    {
        var result = await postService.GetTrendingPostsAsync(currentUserService.UserId, pagination, cancellationToken);
        return Ok(ApiResponse<PagedResult<PostListItemDto>>.Ok(result, "Trending posts retrieved successfully."));
    }

    [HttpGet("most-viewed")]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<PostListItemDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMostViewedPosts(
        [FromQuery] PaginationParams pagination,
        CancellationToken cancellationToken)
    {
        var result = await postService.GetMostViewedPostsAsync(currentUserService.UserId, pagination, cancellationToken);
        return Ok(ApiResponse<PagedResult<PostListItemDto>>.Ok(result, "Most viewed posts retrieved successfully."));
    }

    [HttpPost("{id:guid}/views")]
    [ProducesResponseType(typeof(ApiResponse<PostViewCountDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RecordView(Guid id, CancellationToken cancellationToken)
    {
        var userAgent = Request.Headers.UserAgent.ToString();
        var result = await postService.RecordPostViewAsync(
            id,
            currentUserService.UserId,
            currentUserService.IpAddress,
            userAgent,
            cancellationToken);

        return Ok(ApiResponse<PostViewCountDto>.Ok(result, "Post view processed."));
    }

    [HttpGet("{id:guid}/views")]
    [ProducesResponseType(typeof(ApiResponse<PostViewCountDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetViewCount(Guid id, CancellationToken cancellationToken)
    {
        var result = await postService.GetPostViewCountAsync(id, cancellationToken);
        return Ok(ApiResponse<PostViewCountDto>.Ok(result, "Post view count retrieved successfully."));
    }

    //[HttpGet("{id:guid}/analytics")]
    //[Authorize]
    //[ProducesResponseType(typeof(ApiResponse<PostAnalyticsDto>), StatusCodes.Status200OK)]
    //[ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status400BadRequest)]
    //[ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status403Forbidden)]
    //[ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    //public async Task<IActionResult> GetPostAnalytics(
    //Guid id,
    //[FromQuery] DateTime? fromUtc,
    //[FromQuery] DateTime? toUtc,
    //CancellationToken cancellationToken)
    //{
    //    var userId = currentUserService.UserId ?? throw new UnauthorizedException();
    //    var isAdmin = currentUserService.IsInRole(AppRoles.Admin);
    //    var result = await postService.GetPostAnalyticsAsync(id, userId, isAdmin, fromUtc, toUtc, cancellationToken);
    //    return Ok(ApiResponse<PostAnalyticsDto>.Ok(result, "Post analytics retrieved successfully."));
    //}
}
