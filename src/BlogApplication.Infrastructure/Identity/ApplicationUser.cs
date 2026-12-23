using BlogApplication.Domain.Common;
using Microsoft.AspNetCore.Identity;

namespace BlogApplication.Infrastructure.Identity;

public class ApplicationUser : IdentityUser<Guid>, IAuditableEntity, ISoftDeletable
{
    public ApplicationUser()
    {
        Id = Guid.CreateVersion7();
    }

    public string DisplayName { get; set; } = string.Empty;
    public string? Bio { get; set; }
    public string? ProfileImageUrl { get; set; }
    public string? ProfileImageStorageKey { get; set; }

    public int FollowersCount { get; set; }
    public int FollowingCount { get; set; }
    public int PostsCount { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }
}
