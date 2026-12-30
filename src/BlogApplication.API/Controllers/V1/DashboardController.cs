using Asp.Versioning;
using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Dashboard;
using BlogApplication.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BlogApplication.API.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Authorize]
[Route("api/v{version:apiVersion}/dashboard")]
public sealed class DashboardController(
    IDashboardService dashboardService,
    ICurrentUserService currentUserService) : ControllerBase
{
    //[HttpGet("me")]
    //[ProducesResponseType(typeof(ApiResponse<UserDashboardDto>), StatusCodes.Status200OK)]
    //[ProducesResponseType(typeof(ApiResponse<UserDashboardDto>), StatusCodes.Status400BadRequest)]
    //[Authorize]
    //public async Task<IActionResult> GetMyDashboard(
    //    [FromQuery] DashboardDateRangeQuery query,
    //    CancellationToken cancellationToken)
    //{
    //    var userId = currentUserService.UserId ?? throw new UnauthorizedException();
    //    var dashboard = await dashboardService.GetMyDashboardAsync(
    //        userId,
    //        query.FromUtc,
    //        query.ToUtc,
    //        cancellationToken);

    //    return Ok(ApiResponse<UserDashboardDto>.Ok(dashboard, "Dashboard retrieved successfully."));
    //}
}