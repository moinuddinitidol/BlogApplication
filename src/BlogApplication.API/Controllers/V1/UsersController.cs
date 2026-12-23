using Asp.Versioning;
using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Users;
using BlogApplication.Application.Interfaces.Services;
using BlogApplication.Domain.Constants;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BlogApplication.API.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Authorize]
[Route("api/v{version:apiVersion}/users")]
public sealed class UsersController(
    IUserService userService,
    ICurrentUserService currentUserService) : ControllerBase
{
    [HttpGet("me")]
    [Authorize]
    [ProducesResponseType(typeof(ApiResponse<UserProfileDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCurrentProfile(CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var isAdmin = currentUserService.IsInRole(AppRoles.Admin);
        var profile = await userService.GetProfileByIdAsync(userId, userId, isAdmin, cancellationToken);
        return Ok(ApiResponse<UserProfileDto>.Ok(profile, "Profile retrieved successfully."));
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(ApiResponse<UserProfileDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetProfileById(Guid id, CancellationToken cancellationToken)
    {
        var profile = await userService.GetProfileByIdAsync(
            id,
            currentUserService.UserId,
            currentUserService.IsInRole(AppRoles.Admin),
            cancellationToken);

        return Ok(ApiResponse<UserProfileDto>.Ok(profile, "Profile retrieved successfully."));
    }

    [HttpGet("by-username/{userName}")]
    [ProducesResponseType(typeof(ApiResponse<UserProfileDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetProfileByUserName(string userName, CancellationToken cancellationToken)
    {
        var profile = await userService.GetProfileByUserNameAsync(
            userName,
            currentUserService.UserId,
            currentUserService.IsInRole(AppRoles.Admin),
            cancellationToken);

        return Ok(ApiResponse<UserProfileDto>.Ok(profile, "Profile retrieved successfully."));
    }

    [HttpPut("me")]
    [Authorize]
    [ProducesResponseType(typeof(ApiResponse<UserProfileDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UpdateProfile(
        [FromBody] UpdateUserProfileRequestDto request,
        [FromServices] IValidator<UpdateUserProfileRequestDto> validator,
        CancellationToken cancellationToken)
    {
        await validator.ValidateAndThrowAsync(request, cancellationToken);
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var profile = await userService.UpdateProfileAsync(userId, request, cancellationToken);
        return Ok(ApiResponse<UserProfileDto>.Ok(profile, "Profile updated successfully."));
    }

    [HttpPost("me/profile-image")]
    [Authorize]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(ApiResponse<UploadProfileImageResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UploadProfileImage(
        IFormFile file,
        CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        if (file is null || file.Length == 0)
        {
            throw new BusinessRuleException("Please provide a valid image file.");
        }

        await using var stream = file.OpenReadStream();
        var input = new FileUploadInput(stream, file.FileName, file.ContentType, file.Length);
        var result = await userService.UploadProfileImageAsync(userId, input, cancellationToken);
        return Ok(ApiResponse<UploadProfileImageResponseDto>.Ok(result, "Profile image uploaded successfully."));
    }

    [HttpPost("{targetUserId:guid}/follow")]
    [Authorize]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> FollowUser(Guid targetUserId, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        await userService.FollowUserAsync(userId, targetUserId, cancellationToken);
        return Ok(ApiResponse.Ok("User followed successfully."));
    }

    [HttpDelete("{targetUserId:guid}/follow")]
    [Authorize]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UnfollowUser(Guid targetUserId, CancellationToken cancellationToken)
    {
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        await userService.UnfollowUserAsync(userId, targetUserId, cancellationToken);
        return Ok(ApiResponse.Ok("User unfollowed successfully."));
    }

    [HttpGet("{userId:guid}/followers")]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<UserSummaryDto>>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetFollowers(
        Guid userId,
        [FromQuery] PaginationParams pagination,
        CancellationToken cancellationToken)
    {
        var result = await userService.GetFollowersAsync(
            userId,
            currentUserService.UserId,
            pagination,
            cancellationToken);

        return Ok(ApiResponse<PagedResult<UserSummaryDto>>.Ok(result, "Followers retrieved successfully."));
    }

    [HttpGet("{userId:guid}/following")]
    [ProducesResponseType(typeof(ApiResponse<PagedResult<UserSummaryDto>>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetFollowing(
        Guid userId,
        [FromQuery] PaginationParams pagination,
        CancellationToken cancellationToken)
    {
        var result = await userService.GetFollowingAsync(
            userId,
            currentUserService.UserId,
            pagination,
            cancellationToken);

        return Ok(ApiResponse<PagedResult<UserSummaryDto>>.Ok(result, "Following list retrieved successfully."));
    }
}
