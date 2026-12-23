using Asp.Versioning;
using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Likes;
using BlogApplication.Application.DTOs.Users;
using BlogApplication.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BlogApplication.API.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Authorize]
[Route("api/v{version:apiVersion}/likes")]
public sealed class LikesController(
    ILikeService likeService,
    ICurrentUserService currentUserService) : ControllerBase
{
    [HttpPost("posts/{postId:guid}")]
    [Authorize]
    [ProducesResponseType(typeof(ApiResponse<LikeStatusDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> LikePost(Guid postId, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var result = await likeService.LikePostAsync(postId, userId, cancellationToken);
        return Ok(ApiResponse<LikeStatusDto>.Ok(result, "Post liked successfully."));
    }

    [HttpDelete("posts/{postId:guid}")]
    [Authorize]
    [ProducesResponseType(typeof(ApiResponse<LikeStatusDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UnlikePost(Guid postId, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var result = await likeService.UnlikePostAsync(postId, userId, cancellationToken);
        return Ok(ApiResponse<LikeStatusDto>.Ok(result, "Post unliked successfully."));
    }

    [HttpGet("posts/{postId:guid}/count")]
    [ProducesResponseType(typeof(ApiResponse<LikeStatusDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPostLikeCount(Guid postId, CancellationToken cancellationToken)
    {
        var result = await likeService.GetPostLikeCountAsync(postId, currentUserService.UserId, cancellationToken);
        return Ok(ApiResponse<LikeStatusDto>.Ok(result, "Post like count retrieved successfully."));
    }

    [HttpGet("posts/{postId:guid}/users")]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<UserSummaryDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetUsersWhoLikedPost(
        Guid postId,
        [FromQuery] PaginationParams pagination,
        CancellationToken cancellationToken)
    {
        var result = await likeService.GetUsersWhoLikedPostAsync(
            postId,
            currentUserService.UserId,
            pagination,
            cancellationToken);

        return Ok(ApiResponse<PagedResult<UserSummaryDto>>.Ok(result, "Users who liked the post retrieved successfully."));
    }

    [HttpPost("comments/{commentId:guid}")]
    [Authorize]
    [ProducesResponseType(typeof(ApiResponse<LikeStatusDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> LikeComment(Guid commentId, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var result = await likeService.LikeCommentAsync(commentId, userId, cancellationToken);
        return Ok(ApiResponse<LikeStatusDto>.Ok(result, "Comment liked successfully."));
    }

    [HttpDelete("comments/{commentId:guid}")]
    [Authorize]
    [ProducesResponseType(typeof(ApiResponse<LikeStatusDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UnlikeComment(Guid commentId, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var result = await likeService.UnlikeCommentAsync(commentId, userId, cancellationToken);
        return Ok(ApiResponse<LikeStatusDto>.Ok(result, "Comment unliked successfully."));
    }

    [HttpGet("comments/{commentId:guid}/count")]
    [ProducesResponseType(typeof(ApiResponse<LikeStatusDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCommentLikeCount(Guid commentId, CancellationToken cancellationToken)
    {
        var result = await likeService.GetCommentLikeCountAsync(commentId, currentUserService.UserId, cancellationToken);
        return Ok(ApiResponse<LikeStatusDto>.Ok(result, "Comment like count retrieved successfully."));
    }
}
