import { BookMarked, FileCode, Users, UserPlus } from 'lucide-react';
import { formatNumber } from '../utils/format';

/**
 * Four headline counters for a GitHub account.
 * @param {object} user  the GitHub user object (the `data` field of our envelope)
 */
export default function StatsBar({ user }) {
  // Data-driven: one array describes the four tiles, and .map() renders them.
  // Adding a fifth stat later means adding one line here, not copying markup.
  const stats = [
    { label: 'Repositories', value: user.public_repos, icon: BookMarked },
    { label: 'Gists', value: user.public_gists, icon: FileCode },
    { label: 'Followers', value: user.followers, icon: Users },
    { label: 'Following', value: user.following, icon: UserPlus },
  ];

  return (
    // <dl> is a "description list": semantically a set of label/value pairs,
    // which is what screen readers expect for statistics.
    <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {stats.map(({ label, value, icon: Icon }) => (
        <div
          key={label}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <Icon size={20} className="mx-auto text-indigo-500" aria-hidden="true" />
          {/* formatNumber turns 25565 into "25,565" and null/undefined into "0" */}
          <dd className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumber(value)}
          </dd>
          <dt className="text-sm text-slate-500 dark:text-slate-400">{label}</dt>
        </div>
      ))}
    </dl>
  );
}