using BlogApplication.Application.DTOs.Posts;

namespace BlogApplication.Application.Interfaces.Services;

public interface IHashtagService
{
    Task<IReadOnlyList<HashtagDto>> SearchAsync(
        string? query,
        int limit = 20,
        CancellationToken cancellationToken = default);
}
