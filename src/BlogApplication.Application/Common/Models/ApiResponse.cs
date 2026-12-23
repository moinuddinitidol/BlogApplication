namespace BlogApplication.Application.Common.Models;

public class ApiResponse<T>
{
    public bool Success { get; init; }
    public string Message { get; init; } = string.Empty;
    public T? Data { get; init; }
    public IReadOnlyList<string> Errors { get; init; } = [];

    public static ApiResponse<T> Ok(T? data, string message = "Request completed successfully.") =>
        new()
        {
            Success = true,
            Message = message,
            Data = data,
            Errors = []
        };

    public static ApiResponse<T> Fail(string message, IEnumerable<string>? errors = null) =>
        new()
        {
            Success = false,
            Message = message,
            Data = default,
            Errors = errors?.ToList() ?? []
        };
}

public static class ApiResponse
{
    public static ApiResponse<object?> Ok(string message = "Request completed successfully.") =>
        new()
        {
            Success = true,
            Message = message,
            Data = null,
            Errors = []
        };

    public static ApiResponse<object?> Fail(string message, IEnumerable<string>? errors = null) =>
        new()
        {
            Success = false,
            Message = message,
            Data = null,
            Errors = errors?.ToList() ?? []
        };
}
