using BlogApplication.Application.Common.Exceptions;
using BlogApplication.Application.DTOs.Posts;
using BlogApplication.Application.Interfaces.Persistence;
using BlogApplication.Application.Interfaces.Services;
using BlogApplication.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace BlogApplication.Infrastructure.Services;

public sealed class CategoryService(IUnitOfWork unitOfWork) : ICategoryService
{
    public async Task<IReadOnlyList<CategoryDto>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        return await unitOfWork.Repository<Category>()
            .AsQueryable(trackChanges: false)
            .OrderBy(c => c.Name)
            .Select(c => new CategoryDto(
                c.Id,
                c.Name,
                c.Slug,
                c.Description,
                c.PostCategories.Count))
            .ToListAsync(cancellationToken);
    }

    public async Task<CategoryDto> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var category = await unitOfWork.Repository<Category>()
            .AsQueryable(trackChanges: false)
            .Where(c => c.Id == id)
            .Select(c => new CategoryDto(
                c.Id,
                c.Name,
                c.Slug,
                c.Description,
                c.PostCategories.Count))
            .FirstOrDefaultAsync(cancellationToken);

        return category ?? throw new NotFoundException("Category not found.");
    }

    public async Task<CategoryDto> CreateAsync(
        CreateCategoryRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var name = request.Name.Trim();
        var slug = GenerateSlug(name);
        var repo = unitOfWork.Repository<Category>();

        if (await repo.AnyAsync(c => c.Slug == slug || c.Name == name, cancellationToken))
        {
            throw new ConflictException("A category with this name already exists.");
        }

        var category = new Category
        {
            Name = name,
            Slug = slug,
            Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim()
        };

        await repo.AddAsync(category, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return new CategoryDto(category.Id, category.Name, category.Slug, category.Description, 0);
    }

    public async Task<CategoryDto> UpdateAsync(
        Guid id,
        UpdateCategoryRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var repo = unitOfWork.Repository<Category>();
        var category = await repo.GetByIdAsync(id, trackChanges: true, cancellationToken)
            ?? throw new NotFoundException("Category not found.");

        var name = request.Name.Trim();
        var slug = GenerateSlug(name);

        if (await repo.AnyAsync(c => c.Id != id && (c.Slug == slug || c.Name == name), cancellationToken))
        {
            throw new ConflictException("Another category with this name already exists.");
        }

        category.Name = name;
        category.Slug = slug;
        category.Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim();

        repo.Update(category);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return await GetByIdAsync(id, cancellationToken);
    }

    public async Task DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var repo = unitOfWork.Repository<Category>();
        var category = await repo.GetByIdAsync(id, trackChanges: true, cancellationToken)
            ?? throw new NotFoundException("Category not found.");

        repo.SoftDelete(category);
        await unitOfWork.SaveChangesAsync(cancellationToken);
    }

    private static string GenerateSlug(string name)
    {
        var chars = name
            .ToLowerInvariant()
            .Select(c => char.IsLetterOrDigit(c) ? c : '-')
            .ToArray();

        var slug = new string(chars);
        while (slug.Contains("--"))
        {
            slug = slug.Replace("--", "-");
        }

        return slug.Trim('-');
    }
}
