using BlogApplication.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace BlogApplication.Infrastructure.Persistence.Configurations;

public sealed class HashtagConfiguration : IEntityTypeConfiguration<Hashtag>
{
    public void Configure(EntityTypeBuilder<Hashtag> builder)
    {
        builder.ToTable("Hashtags");
        builder.HasKey(h => h.Id);

        builder.Property(h => h.Name)
            .HasMaxLength(80)
            .IsRequired();

        builder.Property(h => h.NormalizedName)
            .HasMaxLength(80)
            .IsRequired();

        builder.HasIndex(h => h.NormalizedName)
            .IsUnique();
    }
}
