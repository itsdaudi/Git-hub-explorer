import { useEffect, useState } from 'react';
import { Gauge } from 'lucide-react';
import useRateLimit from '../hooks/useRateLimit';
import useOwnToken from '../hooks/useOwnToken';
import { getRateLevel, formatCountdown } from '../utils/rateLimit';
import { formatNumber } from '../utils/format';

// Colour AND words carry the meaning, so it works without seeing colour.
const COLOR = {
  ok: 'text-slate-500 dark:text-slate-400',
  low: 'text-amber-700 dark:text-amber-400',
  empty: 'text-red-700 dark:text-red-400',
};

export default function RateLimitBadge() {
  // All hooks first, before the early return below.
  const rateLimit = useRateLimit();
  const ownToken = useOwnToken(); // true while the visitor has saved their own token

  // `now` ticks every 10 seconds so the countdown stays current.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!rateLimit) return undefined; // nothing to count down yet
    const id = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(id); // stop the timer on unmount or change
  }, [rateLimit]);

  if (!rateLimit) return null; // no response yet: show nothing

  const msLeft = rateLimit.reset * 1000 - now;
  const expired = msLeft <= 0;
  // After the reset time the old numbers are out of date, so don't show them.
  const level = expired ? 'ok' : getRateLevel(rateLimit);

  return (
    <p className={`mt-3 flex items-center justify-center gap-2 text-sm ${COLOR[level]}`}>
      <Gauge size={16} aria-hidden="true" />
      {expired ? (
        <span>GitHub API limit has refreshed</span>
      ) : (
        <span>
          GitHub API{ownToken ? ' (your token)' : ''}: {formatNumber(rateLimit.remaining)} /{' '}
          {formatNumber(rateLimit.limit)} left
          {level === 'low' && ' (running low)'}
          {level === 'empty' && ' (limit reached)'}
          {' · '}resets in {formatCountdown(msLeft)}
        </span>
      )}
    </p>
  );
}