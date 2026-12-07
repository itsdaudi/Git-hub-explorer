import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Don't retry client errors (400, 404, ...): they will fail again
      // and each retry wastes rate-limit budget. Retry other errors once.
      retry: (count, error) =>
        !(error.status >= 400 && error.status < 500) && count < 1,
      // Don't refetch just because the browser tab regained focus.
      refetchOnWindowFocus: false,
      // Treat cached data as fresh for 5 minutes.
      staleTime: 5 * 60 * 1000,
    },
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);