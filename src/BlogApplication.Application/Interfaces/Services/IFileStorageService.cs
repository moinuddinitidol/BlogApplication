namespace BlogApplication.Application.Interfaces.Services;

public sealed record FileUploadInput(
    Stream Content,
    string FileName,
    string ContentType,
    long Length);

public sealed record FileUploadResult(
    string StorageKey,
    string PublicUrl);

public interface IFileStorageService
{
    Task<FileUploadResult> SaveImageAsync(
        FileUploadInput file,
        string folder,
        CancellationToken cancellationToken = default);

    Task<FileUploadResult> SaveMediaAsync(
        FileUploadInput file,
        string folder,
        CancellationToken cancellationToken = default);

    Task DeleteFileAsync(
        string storageKey,
        CancellationToken cancellationToken = default);
}
