using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.Interfaces.Services;
using Microsoft.Extensions.Options;

namespace BlogApplication.Infrastructure.Storage;

public sealed class LocalFileStorageService(IOptions<FileStorageOptions> options) : IFileStorageService
{
    private readonly FileStorageOptions _options = options.Value;

    public async Task<FileUploadResult> SaveImageAsync(
        FileUploadInput file,
        string folder,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(file);

        if (file.Length <= 0)
        {
            throw new BusinessRuleException("Uploaded file cannot be empty.");
        }

        if (file.Length > _options.MaxImageSizeBytes)
        {
            var maxMb = _options.MaxImageSizeBytes / (1024.0 * 1024.0);
            throw new BusinessRuleException($"Image size cannot exceed {maxMb:0.#} MB.");
        }

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(extension) || !_options.AllowedImageExtensions.Contains(extension, StringComparer.OrdinalIgnoreCase))
        {
            throw new BusinessRuleException(
                $"Unsupported image format. Allowed formats: {string.Join(", ", _options.AllowedImageExtensions)}.");
        }

        if (!_options.AllowedImageContentTypes.Contains(file.ContentType, StringComparer.OrdinalIgnoreCase))
        {
            throw new BusinessRuleException("Invalid image content type.");
        }

        return await WriteFileAsync(file, extension, folder, cancellationToken);
    }

    public async Task<FileUploadResult> SaveMediaAsync(
        FileUploadInput file,
        string folder,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(file);

        if (file.Length <= 0)
        {
            throw new BusinessRuleException("Uploaded file cannot be empty.");
        }

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        var isVideoExtension = !string.IsNullOrWhiteSpace(extension)
            && _options.AllowedVideoExtensions.Contains(extension, StringComparer.OrdinalIgnoreCase);
        var isVideoContentType = file.ContentType.StartsWith("video/", StringComparison.OrdinalIgnoreCase);

        if (isVideoExtension || isVideoContentType)
        {
            if (file.Length > _options.MaxVideoSizeBytes)
            {
                var maxMb = _options.MaxVideoSizeBytes / (1024.0 * 1024.0);
                throw new BusinessRuleException($"Video size cannot exceed {maxMb:0.#} MB.");
            }

            if (!isVideoExtension)
            {
                throw new BusinessRuleException(
                    $"Unsupported video format. Allowed formats: {string.Join(", ", _options.AllowedVideoExtensions)}.");
            }

            if (!_options.AllowedVideoContentTypes.Contains(file.ContentType, StringComparer.OrdinalIgnoreCase))
            {
                throw new BusinessRuleException("Invalid video content type.");
            }

            return await WriteFileAsync(file, extension, folder, cancellationToken);
        }

        if (file.Length > _options.MaxImageSizeBytes)
        {
            var maxMb = _options.MaxImageSizeBytes / (1024.0 * 1024.0);
            throw new BusinessRuleException($"Image size cannot exceed {maxMb:0.#} MB.");
        }

        if (string.IsNullOrWhiteSpace(extension) || !_options.AllowedImageExtensions.Contains(extension, StringComparer.OrdinalIgnoreCase))
        {
            throw new BusinessRuleException(
                $"Unsupported media format. Allowed images: {string.Join(", ", _options.AllowedImageExtensions)}; allowed videos: {string.Join(", ", _options.AllowedVideoExtensions)}.");
        }

        if (!_options.AllowedImageContentTypes.Contains(file.ContentType, StringComparer.OrdinalIgnoreCase))
        {
            throw new BusinessRuleException("Invalid image content type.");
        }

        return await WriteFileAsync(file, extension, folder, cancellationToken);
    }

    private async Task<FileUploadResult> WriteFileAsync(
        FileUploadInput file,
        string extension,
        string folder,
        CancellationToken cancellationToken)
    {
        var sanitizedFolder = SanitizeFolder(folder);
        var rootPath = Path.GetFullPath(_options.BasePath);
        var targetDirectory = Path.GetFullPath(Path.Combine(rootPath, sanitizedFolder));

        if (!targetDirectory.StartsWith(rootPath, StringComparison.OrdinalIgnoreCase))
        {
            throw new BusinessRuleException("Invalid storage destination.");
        }

        Directory.CreateDirectory(targetDirectory);

        var fileName = $"{Guid.CreateVersion7():N}{extension}";
        var fullPath = Path.Combine(targetDirectory, fileName);

        await using (var destination = new FileStream(fullPath, FileMode.CreateNew, FileAccess.Write, FileShare.None))
        {
            await file.Content.CopyToAsync(destination, cancellationToken);
        }

        var storageKey = $"{sanitizedFolder}/{fileName}".Replace('\\', '/');
        var publicUrl = $"{_options.RequestPath.TrimEnd('/')}/{storageKey}";

        return new FileUploadResult(storageKey, publicUrl);
    }

    public Task DeleteFileAsync(string storageKey, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(storageKey))
        {
            return Task.CompletedTask;
        }

        var rootPath = Path.GetFullPath(_options.BasePath);
        var normalizedKey = storageKey.Replace('/', Path.DirectorySeparatorChar);
        var fullPath = Path.GetFullPath(Path.Combine(rootPath, normalizedKey));

        if (!fullPath.StartsWith(rootPath, StringComparison.OrdinalIgnoreCase))
        {
            return Task.CompletedTask;
        }

        if (File.Exists(fullPath))
        {
            File.Delete(fullPath);
        }

        return Task.CompletedTask;
    }

    private static string SanitizeFolder(string folder)
    {
        var cleaned = folder.Trim().Trim('/', '\\').ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(cleaned))
        {
            return "general";
        }

        var invalidChars = Path.GetInvalidFileNameChars();
        var segments = cleaned
            .Split(['/', '\\'], StringSplitOptions.RemoveEmptyEntries)
            .Where(s => s is not "." and not "..")
            .Select(s => new string(s.Where(c => !invalidChars.Contains(c)).ToArray()))
            .Where(s => !string.IsNullOrWhiteSpace(s));

        var result = string.Join(Path.DirectorySeparatorChar, segments);
        return string.IsNullOrWhiteSpace(result) ? "general" : result;
    }
}
