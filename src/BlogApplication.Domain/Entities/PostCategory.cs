namespace BlogApplication.Domain.Entities;

public class PostCategory
{
    public Guid PostId { get; set; }
    public Guid CategoryId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Post Post { get; set; } = null!;
    public Category Category { get; set; } = null!;
}
