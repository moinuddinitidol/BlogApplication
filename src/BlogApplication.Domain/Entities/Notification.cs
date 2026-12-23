using BlogApplication.Domain.Common;
using BlogApplication.Domain.Enums;

namespace BlogApplication.Domain.Entities;

public class Notification : BaseEntity
{
    public Guid RecipientUserId { get; set; }
    public Guid? ActorUserId { get; set; }
    public NotificationType Type { get; set; }
    public string Message { get; set; } = string.Empty;
    public Guid? PostId { get; set; }
    public Guid? CommentId { get; set; }
    public bool IsRead { get; set; }
    public DateTime? ReadAt { get; set; }
}
