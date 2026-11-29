import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api.js';

export function AdminAttentionPage() {
  const q = useQuery({ queryKey: ['admin-attention'], queryFn: () => api.get('/admin/bookings/attention', { auth: true }), refetchInterval: 30000 });
  const items = q.data?.data || [];
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 space-y-4">
      <h1 className="text-2xl font-semibold">Admin payment attention</h1>
      {q.isLoading && <p className="text-sm">Loading...</p>}
      <div className="space-y-2">
        {items.map((b) => (
          <div key={b.id} className="rounded border bg-white p-3 text-sm">
            <div className="font-medium">{b.code} · {b.status}</div>
            <div className="text-[hsl(var(--muted))]">Owner: {String(b.ownerId)} · Student: {String(b.studentId)}</div>
          </div>
        ))}
        {!q.isLoading && !items.length && <p className="text-sm text-[hsl(var(--muted))]">No items need attention.</p>}
      </div>
    </main>
  );
}
