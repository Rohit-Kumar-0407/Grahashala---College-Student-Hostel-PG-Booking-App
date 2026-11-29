import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api.js';
import { getSocket } from '@/lib/realtime.js';
import { useAuthStore } from '@/features/auth/authStore.js';

export function PropertyDetailPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const q = useQuery({ queryKey: ['property', id], queryFn: () => api.get(`/properties/${id}`), enabled: !!id, refetchInterval: 15000 });
  useEffect(() => {
    const s = getSocket();
    if (!s || !id) return;
    s.emit('property:join', id);
    return () => { s.emit('property:leave', id); };
  }, [id, user]);
  const book = useMutation({
    mutationFn: (bedId) => api.post('/bookings', { bedId, moveInDate: new Date().toISOString().slice(0, 10), durationMonths: q.data?.data?.minStayMonths || 1 }, { auth: true }),
    onSuccess: (res) => { toast.success(`Booking created: ${res.data.code}`); qc.invalidateQueries({ queryKey: ['property', id] }); nav(`/bookings/${res.data.id}`); },
    onError: (e) => toast.error(e.message || 'Booking failed'),
  });
  const p = q.data?.data;
  if (q.isLoading) return <main className="p-6 text-sm">Loading...</main>;
  if (!p) return <main className="p-6 text-sm">Property not found.</main>;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      <div>
        <div className="text-sm text-[hsl(var(--muted))]">{p.type} · {p.category}</div>
        <h1 className="text-2xl font-semibold">{p.name}</h1>
        <div className="text-sm text-[hsl(var(--muted))]">{p.locality}{p.city ? `, ${p.city}` : ''}</div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded border bg-white p-4"><div className="text-xs text-[hsl(var(--muted))]">Rent range</div><div className="font-medium">₹{p.priceRange?.minRent ?? 0} - ₹{p.priceRange?.maxRent ?? 0}</div></div>
        <div className="rounded border bg-white p-4"><div className="text-xs text-[hsl(var(--muted))]">Beds available</div><div className="font-medium">{p.bedStats?.available ?? 0} / {p.bedStats?.total ?? 0}</div></div>
        <div className="rounded border bg-white p-4"><div className="text-xs text-[hsl(var(--muted))]">Booking amount</div><div className="font-medium">₹{p.bookingAmount ?? 0}</div></div>
      </div>
      <section className="rounded border bg-white p-4">
        <h2 className="font-medium">Rooms & beds</h2>
        <p className="text-xs text-[hsl(var(--muted))] mt-1">Students can book an available bed to start a hold. Updates refresh automatically.</p>
        <div className="mt-3 space-y-3">
          {(p.rooms || []).map((r) => (
            <div key={r.id} className="rounded border p-3">
              <div className="text-sm font-medium">{r.name} · {r.sharingType} · ₹{r.rentPerBed}/bed</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {(r.beds || []).map((b) => (
                  <button key={b.id} disabled={b.status !== 'available' || user?.role !== 'student' || book.isPending} onClick={() => book.mutate(b.id)}
                    className={`rounded border px-2 py-1 text-xs ${b.status==='available'?'bg-green-50':b.status==='held'?'bg-amber-50':b.status==='booked'?'bg-red-50':'bg-gray-100 opacity-70'} disabled:cursor-not-allowed`}>
                    {b.label} ({b.status}){b.status === 'available' && user?.role === 'student' ? ' · Book' : ''}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {!p.rooms?.length && <p className="text-sm text-[hsl(var(--muted))]">Rooms not configured yet.</p>}
        </div>
      </section>
      <section className="rounded border bg-white p-4 text-sm">
        <h2 className="font-medium">Details</h2>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 text-[hsl(var(--muted))]">
          <div>Food: {p.foodIncluded ? 'Included' : 'Not included'}</div>
          <div>Parking: {p.parking || 'none'}</div>
          <div>Min stay: {p.minStayMonths || 1} month(s)</div>
          <div>Address: {p.address || '—'}</div>
        </div>
        <p className="mt-3 whitespace-pre-wrap text-[hsl(var(--text))]">{p.description}</p>
      </section>
    </main>
  );
}
