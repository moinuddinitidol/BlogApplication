using Asp.Versioning;
using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Comments;
using BlogApplication.Application.Interfaces.Services;
using BlogApplication.Domain.Constants;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BlogApplication.API.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Authorize]
[Route("api/v{version:apiVersion}/comments")]
public sealed class CommentsController(
    ICommentService commentService,
    ICurrentUserService currentUserService) : ControllerBase
{
    [HttpPost]
    [Authorize]
    [ProducesResponseType(typeof(ApiResponse<CommentDto>), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Create(
        [FromBody] CreateCommentRequestDto request,
        [FromServices] IValidator<CreateCommentRequestDto> validator,
        CancellationToken cancellationToken)
    {
        await validator.ValidateAndThrowAsync(request, cancellationToken);
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var comment = await commentService.CreateCommentAsync(userId, request, cancellationToken);
        return StatusCode(
            StatusCodes.Status201Created,
            ApiResponse<CommentDto>.Ok(comment, "Comment created successfully."));
    }

    [HttpPut("{id:guid}")]
    [Authorize]
    [ProducesResponseType(typeof(ApiResponse<CommentDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Update(
        Guid id,
        [FromBody] UpdateCommentRequestDto request,
        [FromServices] IValidator<UpdateCommentRequestDto> validator,
        CancellationToken cancellationToken)
    {
        await validator.ValidateAndThrowAsync(request, cancellationToken);
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var isAdmin = currentUserService.IsInRole(AppRoles.Admin);
        var comment = await commentService.UpdateCommentAsync(id, userId, isAdmin, request, cancellationToken);
        return Ok(ApiResponse<CommentDto>.Ok(comment, "Comment updated successfully."));
    }

    [HttpDelete("{id:guid}")]
    [Authorize]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var isAdmin = currentUserService.IsInRole(AppRoles.Admin);
        await commentService.DeleteCommentAsync(id, userId, isAdmin, cancellationToken);
        return Ok(ApiResponse.Ok("Comment deleted successfully."));
    }

    [HttpGet("post/{postId:guid}")]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<CommentDto>>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetByPost(
        Guid postId,
        [FromQuery] PaginationParams pagination,
        CancellationToken cancellationToken)
    {
        var result = await commentService.GetCommentsByPostAsync(
            postId,
            currentUserService.UserId,
            pagination,
            cancellationToken);

        return Ok(ApiResponse<PagedResult<CommentDto>>.Ok(result, "Comments retrieved successfully."));
    }

    [HttpGet("{id:guid}/replies")]
    [ProducesResponseType(typeof(ApiResponse<IReadOnlyList<CommentTreeDto>>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetReplies(Guid id, CancellationToken cancellationToken)
    {
        var replies = await commentService.GetRepliesAsync(id, currentUserService.UserId, cancellationToken);
        return Ok(ApiResponse<IReadOnlyList<CommentTreeDto>>.Ok(replies, "Replies retrieved successfully."));
    }
}
