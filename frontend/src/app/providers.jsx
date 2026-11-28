import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api.js';
import { useAuthStore } from '@/features/auth/authStore.js';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

export function AppProviders({ children }) {
  const [ready, setReady] = useState(false);
  const setSession = useAuthStore((s) => s.setSession);
  const clear = useAuthStore((s) => s.clear);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const refreshed = await api.post('/auth/refresh', {}, { headers: { 'x-grahashala-client': 'web' } });
        if (!mounted) return;
        setSession(refreshed.data.user, refreshed.data.accessToken);
      } catch {
        if (mounted) clear();
      } finally {
        if (mounted) setReady(true);
      }
    })();
    return () => { mounted = false; };
  }, [setSession, clear]);

  if (!ready) return <div className="p-6 text-sm text-[hsl(var(--muted))]">Loading...</div>;
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{children}</BrowserRouter>
      <Toaster richColors position="top-right" />
    </QueryClientProvider>
  );
}
