import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api.js';
import { useAuthStore } from '@/features/auth/authStore.js';

export function NotificationsPage() {
  const user = useAuthStore((s) => s.user);
  const q = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get('/notifications', { auth: true }),
    enabled: !!user,
    refetchInterval: 15000,
  });
  const items = q.data?.data || [];
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 space-y-4">
      <h1 className="text-2xl font-semibold">Notifications</h1>
      {q.isLoading && <p className="text-sm">Loading...</p>}
      <div className="space-y-2">
        {items.map((n) => (
          <div key={n.id} className="rounded border bg-white p-3 text-sm">
            <div className="font-medium">{n.title}</div>
            <div className="text-[hsl(var(--muted))]">{n.body}</div>
            <div className="mt-1 text-xs text-[hsl(var(--muted))]">{new Date(n.createdAt).toLocaleString()}</div>
          </div>
        ))}
        {!q.isLoading && !items.length && <p className="text-sm text-[hsl(var(--muted))]">No notifications.</p>}
      </div>
    </main>
  );
}
