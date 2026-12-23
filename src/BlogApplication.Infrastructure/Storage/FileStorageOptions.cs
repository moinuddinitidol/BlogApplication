namespace BlogApplication.Infrastructure.Storage;

public sealed class FileStorageOptions
{
    public const string SectionName = "FileStorage";

    public string BasePath { get; set; } = "wwwroot/uploads";
    public string RequestPath { get; set; } = "/uploads";
    public long MaxImageSizeBytes { get; set; } = 5 * 1024 * 1024;
    public string[] AllowedImageExtensions { get; set; } = [".jpg", ".jpeg", ".png", ".webp"];
    public string[] AllowedImageContentTypes { get; set; } = ["image/jpeg", "image/png", "image/webp"];
    public long MaxVideoSizeBytes { get; set; } = 50 * 1024 * 1024;
    public string[] AllowedVideoExtensions { get; set; } = [".mp4", ".webm", ".mov"];
    public string[] AllowedVideoContentTypes { get; set; } = ["video/mp4", "video/webm", "video/quicktime"];
}
