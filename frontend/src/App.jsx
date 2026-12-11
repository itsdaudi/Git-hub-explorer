import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import SearchBar from './components/SearchBar';
import ProfileHeader from './components/ProfileHeader';
import StatsBar from './components/StatsBar';
import { fetchUser } from './services/api';
export default function App() {
  // null = nothing searched yet; a string = the username to fetch.
  const [username, setUsername] = useState(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['user', username],      // one cache entry per username
    queryFn: () => fetchUser(username),
    enabled: !!username,               // don't fetch until the user submits
  });


  return (
    <div className="min-h-screen bg-slate-50 p-6 dark:bg-slate-950">
      <header className="mb-10 text-center">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
          GitHub Explorer
        </h1>
        <p className="mt-2 text-slate-500">Search any public GitHub profile.</p>
      </header>

      <div className="flex justify-center">
        <SearchBar onSearch={setUsername} isLoading={isLoading} />
      </div>

      <div className="mx-auto mt-8 max-w-3xl">
        {/* The message below is written by our Flask backend. */}
        {error && (
          <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-700">
            {error.message}
          </div>
        )}

        {data && (
          <div className="space-y-4">
            <ProfileHeader user={data.data} />
            <StatsBar user={data.data} />
          </div>
        )}

        {/* Day 1 only: dump the raw envelope to prove the pipeline. Removed on Day 2. */}
        {data && (
          <pre className="overflow-auto rounded-xl bg-slate-900 p-4 text-xs text-emerald-300">
            {JSON.stringify(data, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
}