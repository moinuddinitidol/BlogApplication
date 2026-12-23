using BlogApplication.Application.DTOs.Posts;
using FluentValidation;

namespace BlogApplication.Application.Validators.Posts;

public sealed class CreatePostRequestValidator : AbstractValidator<CreatePostRequestDto>
{
    public CreatePostRequestValidator()
    {
        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("Post title is required.")
            .MaximumLength(200).WithMessage("Post title cannot exceed 200 characters.");

        RuleFor(x => x.Content)
            .NotEmpty().WithMessage("Post content is required.")
            .MaximumLength(5000).WithMessage("Post content cannot exceed 5000 characters.");

        RuleFor(x => x.CategoryIds)
            .Must(ids => ids is null || ids.Count <= 5)
            .WithMessage("A post can belong to at most 5 categories.");

        RuleFor(x => x.Hashtags)
            .Must(tags => tags is null || tags.Count <= 15)
            .WithMessage("A post can have at most 15 hashtags.");

        RuleForEach(x => x.Hashtags)
            .MaximumLength(50).WithMessage("Each hashtag cannot exceed 50 characters.");
    }
}

public sealed class UpdatePostRequestValidator : AbstractValidator<UpdatePostRequestDto>
{
    public UpdatePostRequestValidator()
    {
        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("Post title is required.")
            .MaximumLength(200).WithMessage("Post title cannot exceed 200 characters.");

        RuleFor(x => x.Content)
            .NotEmpty().WithMessage("Post content is required.")
            .MaximumLength(5000).WithMessage("Post content cannot exceed 5000 characters.");

        RuleFor(x => x.CategoryIds)
            .Must(ids => ids is null || ids.Count <= 5)
            .WithMessage("A post can belong to at most 5 categories.");

        RuleFor(x => x.Hashtags)
            .Must(tags => tags is null || tags.Count <= 15)
            .WithMessage("A post can have at most 15 hashtags.");

        RuleForEach(x => x.Hashtags)
            .MaximumLength(50).WithMessage("Each hashtag cannot exceed 50 characters.");
    }
}

public sealed class CreateCategoryRequestValidator : AbstractValidator<CreateCategoryRequestDto>
{
    public CreateCategoryRequestValidator()
    {
        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Category name is required.")
            .MaximumLength(100).WithMessage("Category name cannot exceed 100 characters.");

        RuleFor(x => x.Description)
            .MaximumLength(500).WithMessage("Description cannot exceed 500 characters.");
    }
}

public sealed class UpdateCategoryRequestValidator : AbstractValidator<UpdateCategoryRequestDto>
{
    public UpdateCategoryRequestValidator()
    {
        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Category name is required.")
            .MaximumLength(100).WithMessage("Category name cannot exceed 100 characters.");

        RuleFor(x => x.Description)
            .MaximumLength(500).WithMessage("Description cannot exceed 500 characters.");
    }
}
