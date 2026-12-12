import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import SearchBar from './components/SearchBar';
import ProfileHeader from './components/ProfileHeader';
import StatsBar from './components/StatsBar';
import ProfileMeta from './components/ProfileMeta';
import ProfileSkeleton from './components/ProfileSkeleton';
import RepoList from './components/RepoList';
import RateLimitBadge from './components/RateLimitBadge';
import TokenSettings from './components/TokenSettings';
import ErrorBoundary from './components/ErrorBoundary';
import ErrorMessage from './components/ErrorMessage';
import useSearchHistory from './hooks/useSearchHistory';
import { fetchUser, fetchRepos } from './services/api';

export default function App() {
  // null = nothing searched yet; a string = the username to fetch.
  const [username, setUsername] = useState(null);
  const { history, add: addToHistory, clear: clearHistory } = useSearchHistory();

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['user', username], // one cache entry per username
    queryFn: () => fetchUser(username),
    enabled: !!username, // don't fetch until the user submits
  });

  // Repos load only AFTER the profile loaded successfully, so a nonexistent
  // username shows one error panel instead of two.
  const reposQuery = useQuery({
    queryKey: ['repos', username],
    queryFn: () => fetchRepos(username),
    enabled: !!data?.data,
  });

  // Remember a search only once GitHub confirmed the user exists.
  // We store GitHub's own spelling ("Octocat" rather than "octocat").
  const login = data?.data?.login;
  useEffect(() => {
    if (login) addToHistory(login);
  }, [login, addToHistory]);

  return (
    <div className="min-h-screen bg-slate-50 p-6 dark:bg-slate-950">
      <header className="mb-10 text-center">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
          GitHub Explorer
        </h1>
        <p className="mt-2 text-slate-500">Search any public GitHub profile.</p>
      </header>

      <div className="flex justify-center">
        <SearchBar
          onSearch={setUsername}
          isLoading={isLoading}
          recent={history}
          onClearRecent={clearHistory}
        />
      </div>

      <RateLimitBadge />

      <div className="mt-3 flex justify-center">
        <TokenSettings />
      </div>

      <div className="mx-auto mt-8 max-w-3xl">
        {/* Empty state: shown until the first search. */}
        {!username && (
          <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Enter a GitHub username above to see their profile and public repositories.
            Try <strong>octocat</strong> or <strong>torvalds</strong>.
          </p>
        )}

        {/* () => refetch(): wrapped so the click event isn't passed in as an option. */}
        {error && (
          <ErrorMessage error={error} onRetry={() => refetch()} isRetrying={isFetching} />
        )}

        {isLoading && <ProfileSkeleton />}

        {data?.data && (
          <>
            {/* Two separate boundaries: a crash in one section leaves the other
                working. The key resets a boundary whenever a new user is searched. */}
            <ErrorBoundary key={`profile-${username}`} title="Couldn't display this profile">
              <div className="space-y-4">
                <ProfileHeader user={data.data} />
                <StatsBar user={data.data} />
                <ProfileMeta user={data.data} />
              </div>
            </ErrorBoundary>

            <div className="mt-8">
              <ErrorBoundary key={`repos-${username}`} title="Couldn't display the repositories">
                {reposQuery.error ? (
                  <ErrorMessage
                    error={reposQuery.error}
                    onRetry={() => reposQuery.refetch()}
                    isRetrying={reposQuery.isFetching}
                  />
                ) : (
                  // key={username}: a fresh RepoList per user resets sort, filters and page.
                  <RepoList
                    key={username}
                    result={reposQuery.data?.data}
                    isLoading={reposQuery.isLoading}
                    error={null}
                  />
                )}
              </ErrorBoundary>
            </div>
          </>
        )}
      </div>
    </div>
  );
}