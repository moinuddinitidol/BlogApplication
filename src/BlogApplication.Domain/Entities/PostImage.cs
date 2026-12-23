using BlogApplication.Domain.Common;

namespace BlogApplication.Domain.Entities;

public class PostImage : BaseEntity
{
    public Guid PostId { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public string StorageKey { get; set; } = string.Empty;
    public string? AltText { get; set; }
    public int DisplayOrder { get; set; }

    public Post Post { get; set; } = null!;
}
