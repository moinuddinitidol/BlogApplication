using BlogApplication.Domain.Common;

namespace BlogApplication.Domain.Entities;

public class PostLike : ISoftDeletable
{
    public Guid PostId { get; set; }
    public Guid UserId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }

    public Post Post { get; set; } = null!;
}
