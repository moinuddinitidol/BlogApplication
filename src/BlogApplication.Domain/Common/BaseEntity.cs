namespace BlogApplication.Domain.Common;

public abstract class BaseEntity<TKey> where TKey : notnull
{
    public TKey Id { get; protected set; } = default!;
}

public abstract class BaseEntity : BaseEntity<Guid>, IAuditableEntity, ISoftDeletable
{
    protected BaseEntity()
    {
        Id = Guid.CreateVersion7();
    }

    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public bool IsDeleted { get; set; }
    public DateTime? DeletedAt { get; set; }

    public virtual void MarkAsDeleted(DateTime utcNow)
    {
        if (IsDeleted)
        {
            return;
        }

        IsDeleted = true;
        DeletedAt = utcNow;
    }

    public virtual void Restore()
    {
        if (!IsDeleted)
        {
            return;
        }

        IsDeleted = false;
        DeletedAt = null;
    }
}
