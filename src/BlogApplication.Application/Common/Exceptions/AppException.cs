namespace BlogApplication.Application.Common.Exceptions;

public abstract class AppException(string message, int statusCode, IEnumerable<string>? errors = null)
    : Exception(message)
{
    public int StatusCode { get; } = statusCode;
    public IReadOnlyList<string> Errors { get; } = errors?.ToList() ?? [];
}

public sealed class NotFoundException(string message)
    : AppException(message, 404);

public sealed class BusinessRuleException(string message, IEnumerable<string>? errors = null)
    : AppException(message, 400, errors);

public sealed class UnauthorizedException(string message = "Authentication is required.")
    : AppException(message, 401);

public sealed class ForbiddenException(string message = "You do not have permission to perform this action.")
    : AppException(message, 403);

public sealed class ConflictException(string message)
    : AppException(message, 409);

public sealed class AppValidationException(IEnumerable<string> errors)
    : AppException("One or more validation errors occurred.", 400, errors);
