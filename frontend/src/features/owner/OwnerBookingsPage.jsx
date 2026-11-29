import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '@/lib/api.js';

export function OwnerBookingsPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['owner-bookings'], queryFn: () => api.get('/owner/bookings', { auth: true }) });
  const confirm = useMutation({ mutationFn: (id) => api.post(`/owner/bookings/${id}/payment/confirm`, {}, { auth: true }), onSuccess: () => { toast.success('Confirmed'); qc.invalidateQueries({ queryKey: ['owner-bookings'] }); }, onError: (e) => toast.error(e.message) });
  const reject = useMutation({ mutationFn: (id) => { const reason = window.prompt('Rejection reason'); if (!reason) throw new Error('Reason required'); return api.post(`/owner/bookings/${id}/payment/reject`, { reason }, { auth: true }); }, onSuccess: () => { toast.success('Rejected'); qc.invalidateQueries({ queryKey: ['owner-bookings'] }); }, onError: (e) => { if (e.message !== 'Reason required') toast.error(e.message); } });
  const items = q.data?.data || [];
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 space-y-4">
      <h1 className="text-2xl font-semibold">Owner bookings</h1>
      {q.isLoading && <p className="text-sm">Loading...</p>}
      <div className="space-y-3">
        {items.map((b) => (
          <div key={b.id} className="rounded border bg-white p-4 text-sm">
            <div className="font-medium">{b.code} · {b.status}</div>
            <div className="text-[hsl(var(--muted))]">Move-in {String(b.moveInDate).slice(0,10)} · ?{b.priceSnapshot?.bookingAmount ?? 0}</div>
            {b.status === 'payment_submitted' && (
              <div className="mt-2 flex gap-2">
                <button disabled={confirm.isPending} onClick={() => confirm.mutate(b.id)} className="rounded bg-green-700 px-3 py-1.5 text-white">Confirm</button>
                <button disabled={reject.isPending} onClick={() => reject.mutate(b.id)} className="rounded border px-3 py-1.5">Reject</button>
              </div>
            )}
          </div>
        ))}
        {!q.isLoading && !items.length && <p className="text-sm text-[hsl(var(--muted))]">No bookings yet.</p>}
      </div>
    </main>
  );
}
