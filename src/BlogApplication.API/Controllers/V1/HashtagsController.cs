using Asp.Versioning;
using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Posts;
using BlogApplication.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BlogApplication.API.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Authorize]
[Route("api/v{version:apiVersion}/hashtags")]
public sealed class HashtagsController(
    IHashtagService hashtagService,
    IPostService postService,
    ICurrentUserService currentUserService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(ApiResponse<IReadOnlyList<HashtagDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> Search(
        [FromQuery] string? query,
        [FromQuery] int limit = 20,
        CancellationToken cancellationToken = default)
    {
        var tags = await hashtagService.SearchAsync(query, limit, cancellationToken);
        return Ok(ApiResponse<IReadOnlyList<HashtagDto>>.Ok(tags, "Hashtags retrieved successfully."));
    }

    [HttpGet("{tag}/posts")]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<PostListItemDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPostsByTag(
        string tag,
        [FromQuery] PaginationParams pagination,
        CancellationToken cancellationToken)
    {
        var result = await postService.GetPostsByHashtagAsync(tag, currentUserService.UserId, pagination, cancellationToken);
        return Ok(ApiResponse<PagedResult<PostListItemDto>>.Ok(result, "Posts retrieved successfully."));
    }
}
