import RepoCard from './RepoCard';

const PLACEHOLDER_LIMIT = 10; // temporary: replaced by pagination in Step 4

export default function RepoList({ result, isLoading, error }) {
  if (isLoading) {
    return (
      <div className="space-y-4" role="status" aria-busy="true">
        <span className="sr-only">Loading repositories…</span>
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-700">
        Could not load repositories: {error.message}
      </div>
    );
  }

  if (!result) return null;

  const { repos, truncated } = result;

  if (repos.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500 dark:border-slate-700">
        This user has no public repositories.
      </p>
    );
  }

  return (
    <section>
      <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
        Repositories ({repos.length}{truncated ? '+' : ''})
      </h2>

      {truncated && (
        <p className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          This account has more than 1,000 repositories. Only the first 1,000 are shown.
        </p>
      )}

      <div className="space-y-4">
        {repos.slice(0, PLACEHOLDER_LIMIT).map((repo) => (
          <RepoCard key={repo.id} repo={repo} />
        ))}
      </div>
    </section>
  );
}