import { Star, GitFork, Clock } from 'lucide-react';
import { formatNumber, formatRelativeTime } from '../utils/format';

const badge =
  'rounded-full border border-slate-200 px-2 py-0.5 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400';

/**
 * One repository card.
 * @param {object} repo  a slimmed repo object from our backend
 */
export default function RepoCard({ repo }) {
  const updated = formatRelativeTime(repo.updated_at);
  const topics = repo.topics.slice(0, 5); // keep the card tidy

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="min-w-0 break-words text-lg font-semibold">
          <a
            href={repo.html_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-600 hover:underline dark:text-indigo-400"
          >
            {repo.name}
          </a>
        </h3>
        {repo.fork && <span className={badge}>Fork</span>}
        {repo.archived && <span className={badge}>Archived</span>}
      </div>

      {/* description is null for many repos: show a fallback instead of a blank gap */}
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        {repo.description || 'No description provided'}
      </p>

      {topics.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {topics.map((topic) => (
            <li
              key={topic}
              className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
            >
              {topic}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500 dark:text-slate-400">
        <span>{repo.language || 'Plain Text / Other'}</span>
        <span className="inline-flex items-center gap-1" title="Stars">
          <Star size={14} aria-hidden="true" />
          {formatNumber(repo.stargazers_count)}
        </span>
        <span className="inline-flex items-center gap-1" title="Forks">
          <GitFork size={14} aria-hidden="true" />
          {formatNumber(repo.forks_count)}
        </span>
        {updated && (
          <span className="inline-flex items-center gap-1">
            <Clock size={14} aria-hidden="true" />
            Updated {updated}
          </span>
        )}
      </div>
    </article>
  );
}