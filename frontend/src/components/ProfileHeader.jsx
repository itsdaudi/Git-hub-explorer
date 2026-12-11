import { ExternalLink } from 'lucide-react';

/**
 * Profile header card.
 * @param {object} user  the GitHub user object (the `data` field of our envelope)
 */
export default function ProfileHeader({ user }) {
  // Many accounts have no display name, so fall back to the login.
  const displayName = user.name || user.login;

  return (
    <section className="flex flex-col items-center gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-start dark:border-slate-800 dark:bg-slate-900">
      <img
        src={user.avatar_url}
        alt={`${user.login}'s avatar`}
        width={128}
        height={128}
        className="h-32 w-32 shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700"
      />

      <div className="min-w-0 text-center sm:text-left">
        <h2 className="truncate text-2xl font-bold text-slate-900 dark:text-white">
          {displayName}
        </h2>
        <p className="text-slate-500 dark:text-slate-400">@{user.login}</p>

        {/* bio is null for many users: render nothing rather than "null" */}
        {user.bio && (
          <p className="mt-3 text-slate-700 dark:text-slate-300">{user.bio}</p>
        )}

        {/* target="_blank" opens a new tab; rel="noopener noreferrer" stops
            the new page from getting access to ours (standard safety practice). */}
        <a
          href={user.html_url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
        >
          View on GitHub
          <ExternalLink size={14} />
        </a>
      </div>
    </section>
  );
}