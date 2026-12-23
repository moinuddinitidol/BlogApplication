using BlogApplication.Domain.Common;

namespace BlogApplication.Domain.Entities;

/// <summary>
/// Tracks deduplicated post views. Views are deduplicated per UTC day
/// by authenticated UserId (when present) or ViewerIpAddress (for anonymous visitors).
/// </summary>
public class PostView : BaseEntity
{
    public Guid PostId { get; set; }
    public Guid? UserId { get; set; }
    public string? ViewerIpAddress { get; set; }
    public string? UserAgent { get; set; }
    public DateOnly ViewedDate { get; set; } = DateOnly.FromDateTime(DateTime.UtcNow);
    public DateTime ViewedAt { get; set; } = DateTime.UtcNow;

    public Post Post { get; set; } = null!;
}
