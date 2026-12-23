using BlogApplication.Application.DTOs.Users;
using FluentValidation;

namespace BlogApplication.Application.Validators.Users;

public sealed class UpdateUserProfileRequestValidator : AbstractValidator<UpdateUserProfileRequestDto>
{
    public UpdateUserProfileRequestValidator()
    {
        RuleFor(x => x.DisplayName)
            .NotEmpty().WithMessage("Display name is required.")
            .MaximumLength(100).WithMessage("Display name cannot exceed 100 characters.");

        RuleFor(x => x.Bio)
            .MaximumLength(500).WithMessage("Bio cannot exceed 500 characters.");
    }
}
