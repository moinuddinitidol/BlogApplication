using BlogApplication.Domain.Entities;
using BlogApplication.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace BlogApplication.Infrastructure.Persistence.Configurations;

public sealed class PostViewConfiguration : IEntityTypeConfiguration<PostView>
{
    public void Configure(EntityTypeBuilder<PostView> builder)
    {
        builder.ToTable("PostViews");
        builder.HasKey(pv => pv.Id);

        builder.Property(pv => pv.ViewerIpAddress)
            .HasMaxLength(64);

        builder.Property(pv => pv.UserAgent)
            .HasMaxLength(512);

        builder.HasIndex(pv => new { pv.PostId, pv.UserId, pv.ViewedDate })
            .IsUnique()
            .HasFilter("[UserId] IS NOT NULL");

        builder.HasIndex(pv => new { pv.PostId, pv.ViewerIpAddress, pv.ViewedDate })
            .IsUnique()
            .HasFilter("[UserId] IS NULL AND [ViewerIpAddress] IS NOT NULL");

        builder.HasOne(pv => pv.Post)
            .WithMany(p => p.Views)
            .HasForeignKey(pv => pv.PostId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(pv => pv.UserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
