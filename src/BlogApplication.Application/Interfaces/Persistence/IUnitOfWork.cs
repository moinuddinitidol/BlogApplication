using BlogApplication.Application.Interfaces.Repositories;
using BlogApplication.Domain.Common;

namespace BlogApplication.Application.Interfaces.Persistence;

public interface IUnitOfWork : IAsyncDisposable
{
    IPostRepository Posts { get; }
    ICommentRepository Comments { get; }
    IUserRepository Users { get; }
    ILikeRepository Likes { get; }

    IGenericRepository<TEntity> Repository<TEntity>() where TEntity : BaseEntity;

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);

    /// <summary>
    /// Executes the supplied delegate inside a single database transaction using
    /// the configured EF Core execution strategy (safe with retry-on-failure).
    /// </summary>
    Task ExecuteInTransactionAsync(
        Func<CancellationToken, Task> operation,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Executes the supplied delegate inside a single database transaction using
    /// the configured EF Core execution strategy (safe with retry-on-failure).
    /// </summary>
    Task<TResult> ExecuteInTransactionAsync<TResult>(
        Func<CancellationToken, Task<TResult>> operation,
        CancellationToken cancellationToken = default);

    Task BeginTransactionAsync(CancellationToken cancellationToken = default);

    Task CommitTransactionAsync(CancellationToken cancellationToken = default);

    Task RollbackTransactionAsync(CancellationToken cancellationToken = default);
}
