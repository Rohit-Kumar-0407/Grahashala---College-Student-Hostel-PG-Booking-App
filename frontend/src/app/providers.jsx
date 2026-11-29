import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api.js';
import { closeSocket, getSocket } from '@/lib/realtime.js';
import { useAuthStore } from '@/features/auth/authStore.js';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

function RealtimeBridge() {
  const qc = useQueryClient();
  const token = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (!token || !user) { closeSocket(); return; }
    const s = getSocket();
    if (!s) return;
    const onNotification = () => { qc.invalidateQueries({ queryKey: ['notifications'] }); };
    const onBooking = (p) => {
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
      qc.invalidateQueries({ queryKey: ['owner-bookings'] });
      if (p?.bookingId) qc.invalidateQueries({ queryKey: ['booking', p.bookingId] });
      if (p?.bookingId) qc.invalidateQueries({ queryKey: ['booking-payment', p.bookingId] });
    };
    const onBed = (p) => { if (p?.propertyId) qc.invalidateQueries({ queryKey: ['property', p.propertyId] }); };
    s.on('notification:new', onNotification);
    s.on('booking:updated', onBooking);
    s.on('bed:updated', onBed);
    s.on('connect_error', () => {});
    return () => {
      s.off('notification:new', onNotification);
      s.off('booking:updated', onBooking);
      s.off('bed:updated', onBed);
    };
  }, [token, user, qc]);

  return null;
}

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
      <RealtimeBridge />
      <BrowserRouter>{children}</BrowserRouter>
      <Toaster richColors position="top-right" />
    </QueryClientProvider>
  );
}

