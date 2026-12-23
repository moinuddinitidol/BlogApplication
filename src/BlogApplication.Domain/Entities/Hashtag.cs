using BlogApplication.Domain.Common;

namespace BlogApplication.Domain.Entities;

public class Hashtag : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string NormalizedName { get; set; } = string.Empty;

    public ICollection<PostHashtag> PostHashtags { get; set; } = [];
}
