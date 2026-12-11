// Grey placeholder shapes that mimic the real layout while data loads.
// animate-pulse is a built-in Tailwind animation (a gentle fade in and out).

// Small helper so we don't repeat the grey-block classes everywhere.
function Block({ className = '' }) {
  return (
    <div className={`animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800 ${className}`} />
  );
}

const cardClass =
  'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900';

export default function ProfileSkeleton() {
  return (
    // role="status" + sr-only text: screen reader users hear "Loading profile"
    // instead of silence while the grey shapes are on screen.
    <div className="space-y-4" role="status" aria-busy="true">
      <span className="sr-only">Loading profile…</span>

      {/* Header card: avatar circle + name, handle, bio lines */}
      <div className={`${cardClass} flex items-center gap-6`}>
        <Block className="h-32 w-32 shrink-0 rounded-full" />
        <div className="flex-1 space-y-3">
          <Block className="h-7 w-1/2" />
          <Block className="h-4 w-1/4" />
          <Block className="h-4 w-3/4" />
        </div>
      </div>

      {/* Stats row: four tiles */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Block key={i} className="h-24 rounded-2xl" />
        ))}
      </div>

      {/* Metadata card: a few rows */}
      <div className={`${cardClass} space-y-3`}>
        <Block className="h-4 w-1/3" />
        <Block className="h-4 w-1/2" />
        <Block className="h-4 w-2/5" />
      </div>
    </div>
  );
}