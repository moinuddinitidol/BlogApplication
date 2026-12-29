using BlogApplication.Application.DTOs.Dashboard;

namespace BlogApplication.Application.Interfaces.Services;

public interface IDashboardService
{
    Task<UserDashboardDto> GetMyDashboardAsync(
        Guid userId,
        DateTime? fromUtc,
        DateTime? toUtc,
        CancellationToken cancellationToken = default);
}