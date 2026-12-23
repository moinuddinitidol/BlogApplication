using BlogApplication.Domain.Common;

namespace BlogApplication.Domain.Entities;

public class Comment : BaseEntity
{
    /// <summary>
    /// Maximum 5 nesting levels including top-level comments (depths 0..4).
    /// </summary>
    public const int MaxDepth = 4;

    public Guid PostId { get; set; }
    public Guid UserId { get; set; }
    public Guid? ParentCommentId { get; set; }
    public string Content { get; set; } = string.Empty;
    public int Depth { get; set; }
    public int LikeCount { get; set; }

    public Post Post { get; set; } = null!;
    public Comment? ParentComment { get; set; }
    public ICollection<Comment> Replies { get; set; } = [];
    public ICollection<CommentLike> Likes { get; set; } = [];
}
