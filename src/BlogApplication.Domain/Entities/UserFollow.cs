using BlogApplication.Domain.Common;

namespace BlogApplication.Domain.Entities;

public class UserFollow : ISoftDeletable
{
    public Guid FollowerId { get; set; }
    public Guid FollowingId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }
}
