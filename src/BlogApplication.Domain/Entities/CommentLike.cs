using BlogApplication.Domain.Common;

namespace BlogApplication.Domain.Entities;

public class CommentLike : ISoftDeletable
{
    public Guid CommentId { get; set; }
    public Guid UserId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }

    public Comment Comment { get; set; } = null!;
}
