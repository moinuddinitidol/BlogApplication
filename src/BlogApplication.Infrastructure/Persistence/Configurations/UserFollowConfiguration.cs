using BlogApplication.Domain.Entities;
using BlogApplication.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace BlogApplication.Infrastructure.Persistence.Configurations;

public sealed class UserFollowConfiguration : IEntityTypeConfiguration<UserFollow>
{
    public void Configure(EntityTypeBuilder<UserFollow> builder)
    {
        builder.ToTable("UserFollows", table =>
            table.HasCheckConstraint("CK_UserFollows_NoSelfFollow", "[FollowerId] <> [FollowingId]"));

        builder.HasKey(uf => new { uf.FollowerId, uf.FollowingId });

        builder.Property(uf => uf.IsDeleted)
            .HasDefaultValue(false);

        builder.HasIndex(uf => uf.FollowingId);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(uf => uf.FollowerId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(uf => uf.FollowingId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
