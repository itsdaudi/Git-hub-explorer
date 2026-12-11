import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import SearchBar from './components/SearchBar';
import ProfileHeader from './components/ProfileHeader';
import StatsBar from './components/StatsBar';
import ProfileMeta from './components/ProfileMeta';
import ProfileSkeleton from './components/ProfileSkeleton';
import { fetchUser,fetchRepos } from './services/api';
import ReposList from './components/RepoList';

export default function App() {
  // null = nothing searched yet; a string = the username to fetch.
  const [username, setUsername] = useState(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['user', username],      // one cache entry per username
    queryFn: () => fetchUser(username),
    enabled: !!username,               // don't fetch until the user submits
  });
  const reposQuery = useQuery({
    queryKey: ['repos', username],      // one cache entry per username
    queryFn: () => fetchRepos(username),
    enabled: !!data?.data,               // don't fetch until the user submits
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

        {isLoading && <ProfileSkeleton />}

        {data?.data && (
          <div className="space-y-4">
            <ProfileHeader user={data.data} />
            <StatsBar user={data.data} />
            <ProfileMeta user={data.data} />
          </div>
        )}
        {data?.data && reposQuery.data?.data && (
          <div className="mt-8">
            <ReposList result={reposQuery.data.data} isLoading={reposQuery.isLoading} error={reposQuery.error} />
          </div>
        )}

      </div>
    </div>
  );
}