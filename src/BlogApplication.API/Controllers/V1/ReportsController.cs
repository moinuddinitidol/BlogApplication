using Asp.Versioning;
using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.Common.Models;
using BlogApplication.Application.DTOs.Admin;
using BlogApplication.Application.Interfaces.Services;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BlogApplication.API.Controllers.V1;

[ApiController]
[ApiVersion("1.0")]
[Authorize]
[Route("api/v{version:apiVersion}/reports")]
public sealed class ReportsController(
    IAdminService adminService,
    ICurrentUserService currentUserService) : ControllerBase
{
    [HttpPost]
    [ProducesResponseType(typeof(ApiResponse<ReportDto>), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ApiResponse<object?>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreateReport(
        [FromBody] CreateReportRequestDto request,
        [FromServices] IValidator<CreateReportRequestDto> validator,
        CancellationToken cancellationToken)
    {
        await validator.ValidateAndThrowAsync(request, cancellationToken);
        var userId = currentUserService.UserId ?? throw new UnauthorizedException();
        var report = await adminService.CreateReportAsync(userId, request, cancellationToken);
        return StatusCode(
            StatusCodes.Status201Created,
            ApiResponse<ReportDto>.Ok(report, "Report submitted successfully."));
    }
}
