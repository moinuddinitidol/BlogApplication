namespace BlogApplication.API.Models;

public sealed class CreatePostWithImagesFormDto
{
    public string Title { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public List<Guid>? CategoryIds { get; set; }
    public List<string>? Hashtags { get; set; }
    public List<IFormFile>? Files { get; set; }
}
