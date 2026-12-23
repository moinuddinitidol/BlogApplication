using System.Net;
using System.Text.Json;
using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.Common.Models;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace BlogApplication.API.Middleware;

public sealed class GlobalExceptionMiddleware(
    RequestDelegate next,
    ILogger<GlobalExceptionMiddleware> logger)
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (Exception ex)
        {
            await HandleExceptionAsync(context, ex);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        var traceId = context.TraceIdentifier;

        var (statusCode, message, errors) = exception switch
        {
            AppException appEx => (
                appEx.StatusCode,
                appEx.Message,
                appEx.Errors),

            ValidationException validationEx => (
                (int)HttpStatusCode.BadRequest,
                "One or more validation errors occurred.",
                (IReadOnlyList<string>)validationEx.Errors
                    .Select(e => e.ErrorMessage)
                    .Distinct()
                    .ToList()),

            DbUpdateConcurrencyException => (
                (int)HttpStatusCode.Conflict,
                "The resource was modified by another request. Please refresh and try again.",
                Array.Empty<string>()),

            DbUpdateException dbEx when IsUniqueConstraintViolation(dbEx) => (
                (int)HttpStatusCode.Conflict,
                "A resource with the same unique value already exists.",
                Array.Empty<string>()),

            DbUpdateException => (
                (int)HttpStatusCode.BadRequest,
                "A database error occurred while processing the request.",
                Array.Empty<string>()),

            OperationCanceledException when context.RequestAborted.IsCancellationRequested => (
                499,
                "The request was cancelled by the client.",
                Array.Empty<string>()),

            _ => (
                (int)HttpStatusCode.InternalServerError,
                $"An unexpected error occurred. Reference ID: {traceId}",
                Array.Empty<string>())
        };

        if (statusCode >= 500)
        {
            logger.LogError(exception, "Unhandled exception occurred. TraceId: {TraceId}", traceId);
        }
        else
        {
            logger.LogWarning(exception, "Handled application exception ({StatusCode}). TraceId: {TraceId}", statusCode, traceId);
        }

        if (context.Response.HasStarted)
        {
            return;
        }

        context.Response.ContentType = "application/json";
        context.Response.StatusCode = statusCode;

        var response = ApiResponse.Fail(message, errors);
        await context.Response.WriteAsync(JsonSerializer.Serialize(response, JsonOptions));
    }

    private static bool IsUniqueConstraintViolation(DbUpdateException exception)
    {
        var inner = exception.InnerException;
        if (inner is null)
        {
            return false;
        }

        var message = inner.Message;
        return message.Contains("UNIQUE KEY", StringComparison.OrdinalIgnoreCase)
            || message.Contains("unique index", StringComparison.OrdinalIgnoreCase)
            || message.Contains("duplicate key", StringComparison.OrdinalIgnoreCase);
    }
}
