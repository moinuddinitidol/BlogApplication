using BlogApplication.Domain.Common;

namespace BlogApplication.Domain.Entities;

public class Post : BaseEntity
{
    public Guid UserId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;

    public int LikeCount { get; set; }
    public int CommentCount { get; set; }
    public int ViewCount { get; set; }

    public ICollection<PostImage> Images { get; set; } = [];
    public ICollection<Comment> Comments { get; set; } = [];
    public ICollection<PostLike> Likes { get; set; } = [];
    public ICollection<PostView> Views { get; set; } = [];
    public ICollection<PostCategory> PostCategories { get; set; } = [];
    public ICollection<PostHashtag> PostHashtags { get; set; } = [];
}
