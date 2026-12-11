import { Building2, MapPin, Link as LinkIcon, AtSign, CalendarDays } from 'lucide-react';
import { formatDate, normalizeUrl } from '../utils/format';

// X/Twitter handles are 1-15 letters, digits or underscores.
// The field is typed by the profile owner, so we check it before building a link.
const HANDLE_RE = /^[A-Za-z0-9_]{1,15}$/;

/** "https://github.blog/" -> "github.blog" (nicer to read than the full URL) */
function displayUrl(href) {
  return href.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

// One row: an icon plus content. Keeps the markup in one place.
function MetaRow({ icon: Icon, children }) {
  return (
    <li className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
      <Icon size={18} className="shrink-0 text-slate-400" aria-hidden="true" />
      <span className="min-w-0 break-words">{children}</span>
    </li>
  );
}

const linkClass = 'text-indigo-600 hover:underline dark:text-indigo-400';

/**
 * Contact and account metadata.
 * @param {object} user  the GitHub user object (the `data` field of our envelope)
 */
export default function ProfileMeta({ user }) {
  const website = normalizeUrl(user.blog);       // null if empty or unsafe
  const joined = formatDate(user.created_at);    // null if missing or invalid
  const handle = HANDLE_RE.test(user.twitter_username ?? '')
    ? user.twitter_username
    : null;

  // Build only the rows that have data. Falsy entries are filtered out below,
  // so a missing field leaves no empty row behind.
  const rows = [
    user.company && (
      <MetaRow key="company" icon={Building2}>{user.company}</MetaRow>
    ),
    user.location && (
      <MetaRow key="location" icon={MapPin}>{user.location}</MetaRow>
    ),
    website && (
      <MetaRow key="website" icon={LinkIcon}>
        <a href={website} target="_blank" rel="noopener noreferrer" className={linkClass}>
          {displayUrl(website)}
        </a>
      </MetaRow>
    ),
    handle && (
      <MetaRow key="x" icon={AtSign}>
        <a
          href={`https://x.com/${handle}`}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          @{handle} on X
        </a>
      </MetaRow>
    ),
    joined && (
      <MetaRow key="joined" icon={CalendarDays}>Joined {joined}</MetaRow>
    ),
  ].filter(Boolean);

  // Nothing to show: render nothing instead of an empty card.
  if (rows.length === 0) return null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <ul className="space-y-3">{rows}</ul>
    </section>
  );
}