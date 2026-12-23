using BlogApplication.Application.DTOs.Posts;
using BlogApplication.Application.Interfaces.Persistence;
using BlogApplication.Application.Interfaces.Services;
using BlogApplication.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace BlogApplication.Infrastructure.Services;

public sealed class HashtagService(IUnitOfWork unitOfWork) : IHashtagService
{
    public async Task<IReadOnlyList<HashtagDto>> SearchAsync(
        string? query,
        int limit = 20,
        CancellationToken cancellationToken = default)
    {
        var safeLimit = Math.Clamp(limit, 1, 100);
        var q = unitOfWork.Repository<Hashtag>().AsQueryable(trackChanges: false);

        if (!string.IsNullOrWhiteSpace(query))
        {
            var normalized = query.Trim().TrimStart('#').ToLowerInvariant();
            q = q.Where(h => h.NormalizedName.Contains(normalized));
        }

        return await q
            .OrderByDescending(h => h.PostHashtags.Count)
            .ThenBy(h => h.Name)
            .Take(safeLimit)
            .Select(h => new HashtagDto(h.Id, h.Name, h.PostHashtags.Count))
            .ToListAsync(cancellationToken);
    }
}
