import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api.js';

export function StudentBookingsPage() {
  const q = useQuery({ queryKey: ['my-bookings'], queryFn: () => api.get('/bookings/my', { auth: true }) });
  const items = q.data?.data || [];
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 space-y-4">
      <h1 className="text-2xl font-semibold">My bookings</h1>
      {q.isLoading && <p className="text-sm">Loading...</p>}
      <div className="space-y-3">
        {items.map((b) => (
          <Link key={b.id} to={`/bookings/${b.id}`} className="block rounded border bg-white p-4 text-sm hover:bg-gray-50">
            <div className="font-medium">{b.code} · {b.status}</div>
            <div className="text-[hsl(var(--muted))]">Move-in {String(b.moveInDate).slice(0,10)} · ₹{b.priceSnapshot?.bookingAmount ?? 0}</div>
          </Link>
        ))}
        {!q.isLoading && !items.length && <p className="text-sm text-[hsl(var(--muted))]">No bookings yet.</p>}
      </div>
    </main>
  );
}
