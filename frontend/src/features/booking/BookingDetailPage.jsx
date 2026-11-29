import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/lib/api.js';

export function BookingDetailPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [utr, setUtr] = useState('');
  const q = useQuery({ queryKey: ['booking', id], queryFn: () => api.get(`/bookings/${id}`, { auth: true }), enabled: !!id });
  const pay = useQuery({ queryKey: ['booking-payment', id], queryFn: () => api.get(`/bookings/${id}/payment`, { auth: true }), enabled: !!id });
  const submit = useMutation({
    mutationFn: () => api.post(`/bookings/${id}/payment`, { utr }, { auth: true }),
    onSuccess: () => { toast.success('UTR submitted'); setUtr(''); qc.invalidateQueries({ queryKey: ['booking', id] }); qc.invalidateQueries({ queryKey: ['booking-payment', id] }); },
    onError: (e) => toast.error(e.message || 'Submission failed'),
  });
  const cancel = useMutation({
    mutationFn: () => api.post(`/bookings/${id}/cancel`, {}, { auth: true }),
    onSuccess: () => { toast.success('Booking cancelled'); qc.invalidateQueries({ queryKey: ['booking', id] }); qc.invalidateQueries({ queryKey: ['booking-payment', id] }); },
    onError: (e) => toast.error(e.message || 'Cancel failed'),
  });
  const b = q.data?.data;
  const p = pay.data?.data;
  if (q.isLoading) return <main className="p-6 text-sm">Loading...</main>;
  if (!b) return <main className="p-6 text-sm">Booking not found.</main>;
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 space-y-4">
      <div className="rounded border bg-white p-4">
        <div className="text-xs text-[hsl(var(--muted))]">Booking {b.code}</div>
        <h1 className="text-xl font-semibold">Status: {b.status}</h1>
        <div className="mt-2 text-sm text-[hsl(var(--muted))]">Move-in {String(b.moveInDate).slice(0,10)} · {b.durationMonths} month(s)</div>
        <div className="mt-2 text-sm">Rent ₹{b.priceSnapshot?.rentPerBed ?? 0} · Deposit ₹{b.priceSnapshot?.depositPerBed ?? 0} · Booking amount ₹{b.priceSnapshot?.bookingAmount ?? 0}</div>
      </div>
      <div className="rounded border bg-white p-4 space-y-3">
        <h2 className="font-medium">Payment</h2>
        <div className="text-sm text-[hsl(var(--muted))]">Payee: {p?.payee?.payeeName || '—'} {p?.payee?.upiId ? `(${p.payee.upiId})` : ''}</div>
        {p?.upiLink && <a className="text-sm underline" href={p.upiLink}>Open UPI link</a>}
        {b.status === 'pending_payment' || b.status === 'rejected' ? (
          <div className="flex gap-2">
            <input className="rounded border px-3 py-2 text-sm" placeholder="12-digit UTR" value={utr} onChange={(e) => setUtr(e.target.value)} />
            <button disabled={submit.isPending || !/^\d{12}$/.test(utr)} onClick={() => submit.mutate()} className="rounded bg-[hsl(var(--brand))] px-3 py-2 text-sm text-white disabled:opacity-50">Submit UTR</button>
          </div>
        ) : <div className="text-sm">Payment status: {p?.status || b.status}</div>}
        {b.rejectionReason && <div className="text-sm text-red-700">Rejection reason: {b.rejectionReason}</div>}
        {['pending_payment','payment_submitted','rejected'].includes(b.status) && <button disabled={cancel.isPending} onClick={() => cancel.mutate()} className="rounded border px-3 py-2 text-sm">Cancel booking</button>}
      </div>
    </main>
  );
}
