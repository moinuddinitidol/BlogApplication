using BlogApplication.Application.DTOs.Admin;
using BlogApplication.Application.DTOs.Comments;
using FluentValidation;

namespace BlogApplication.Application.Validators;

public sealed class CreateCommentRequestValidator : AbstractValidator<CreateCommentRequestDto>
{
    public CreateCommentRequestValidator()
    {
        RuleFor(x => x.PostId)
            .NotEmpty().WithMessage("PostId is required.");

        RuleFor(x => x.Content)
            .NotEmpty().WithMessage("Comment content is required.")
            .MaximumLength(2000).WithMessage("Comment content cannot exceed 2000 characters.");
    }
}

public sealed class UpdateCommentRequestValidator : AbstractValidator<UpdateCommentRequestDto>
{
    public UpdateCommentRequestValidator()
    {
        RuleFor(x => x.Content)
            .NotEmpty().WithMessage("Comment content is required.")
            .MaximumLength(2000).WithMessage("Comment content cannot exceed 2000 characters.");
    }
}

public sealed class CreateReportRequestValidator : AbstractValidator<CreateReportRequestDto>
{
    public CreateReportRequestValidator()
    {
        RuleFor(x => x.TargetType)
            .IsInEnum().WithMessage("Invalid report target type.");

        RuleFor(x => x.TargetId)
            .NotEmpty().WithMessage("TargetId is required.");

        RuleFor(x => x.Reason)
            .NotEmpty().WithMessage("Report reason is required.")
            .MaximumLength(1000).WithMessage("Report reason cannot exceed 1000 characters.");
    }
}

public sealed class ReviewReportRequestValidator : AbstractValidator<ReviewReportRequestDto>
{
    public ReviewReportRequestValidator()
    {
        RuleFor(x => x.Status)
            .IsInEnum().WithMessage("Invalid report status.");

        RuleFor(x => x.AdminNotes)
            .MaximumLength(1000).WithMessage("Admin notes cannot exceed 1000 characters.");
    }
}
