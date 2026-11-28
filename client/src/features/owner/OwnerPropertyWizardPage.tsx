import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

type Draft = {
  type?: string; category?: string; name?: string; description?: string;
  city?: string; locality?: string; landmark?: string; address?: string;
  location?: { lat: number; lng: number };
  foodIncluded?: boolean; gateClosingTime?: string; minStayMonths?: number;
  amenities?: string[]; services?: string[]; parking?: string; customFacilities?: string[]; houseRules?: string[];
  photos?: string[]; payeeUpiId?: string; payeeName?: string; bookingAmount?: number;
  payee?: { upiId?: string; payeeName?: string };
};

export function OwnerPropertyWizardPage() {
  const [step, setStep] = useState(1);
  const [propertyId, setPropertyId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({ type: 'pg', category: 'boys', city: '', locality: '', address: '', photos: [], amenities: [], services: [], customFacilities: [], houseRules: [], parking: 'none', foodIncluded: false, minStayMonths: 1, bookingAmount: 0 });

  async function save(patch: Draft) {
    const next = { ...draft, ...patch };
    setDraft(next);
    try {
      if (!propertyId) {
        const res = await api.post<{ data: { id: string } }>('/owner/properties', next, { auth: true });
        setPropertyId(res.data.id);
      } else {
        await api.patch<{ data: { id: string } }>(`/owner/properties/${propertyId}`, patch, { auth: true });
      }
      toast.success('Draft saved');
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : 'Save failed'); }
  }

  const input = 'mt-1 w-full rounded border px-3 py-2';
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-semibold">Add property (Phase 3 wizard)</h1>
      <p className="mt-1 text-sm text-[hsl(var(--muted))]">Step {step} of 7. Autosaves draft on save.</p>
      <div className="mt-6 space-y-4 rounded border bg-white p-4">
        {step === 1 && <>
          <label className="block text-sm">Type<select className={input} value={draft.type ?? 'pg'} onChange={(e)=>setDraft({...draft,type:e.target.value})}><option value="pg">PG</option><option value="hostel">Hostel</option><option value="flat">Flat</option></select></label>
          <label className="block text-sm">Category<select className={input} value={draft.category ?? 'boys'} onChange={(e)=>setDraft({...draft,category:e.target.value})}><option value="boys">Boys</option><option value="girls">Girls</option><option value="coliving">Co-living</option></select></label>
          <label className="block text-sm">Name<input className={input} value={draft.name ?? ''} onChange={(e)=>setDraft({...draft,name:e.target.value})} /></label>
          <label className="block text-sm">Description<textarea className={input} value={draft.description ?? ''} onChange={(e)=>setDraft({...draft,description:e.target.value})} /></label>
        </>}
        {step === 2 && <>
          <label className="block text-sm">City<input className={input} value={draft.city ?? ''} onChange={(e)=>setDraft({...draft,city:e.target.value})} /></label>
          <label className="block text-sm">Locality<input className={input} value={draft.locality ?? ''} onChange={(e)=>setDraft({...draft,locality:e.target.value})} /></label>
          <label className="block text-sm">Address<input className={input} value={draft.address ?? ''} onChange={(e)=>setDraft({...draft,address:e.target.value})} /></label>
          <p className="text-xs text-[hsl(var(--muted))]">Maps degrade when keys are empty; use manual lat/lng in dev.</p>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">Lat<input className={input} value={draft.location?.lat ?? ''} onChange={(e)=>setDraft({...draft,location:{lat:Number(e.target.value),lng:draft.location?.lng ?? 0}})} /></label>
            <label className="block text-sm">Lng<input className={input} value={draft.location?.lng ?? ''} onChange={(e)=>setDraft({...draft,location:{lat:draft.location?.lat ?? 0,lng:Number(e.target.value)}})} /></label>
          </div>
        </>}
        {step === 3 && <>
          <label className="block text-sm">Food included<select className={input} value={String(!!draft.foodIncluded)} onChange={(e)=>setDraft({...draft,foodIncluded:e.target.value==='true'})}><option value="false">No</option><option value="true">Yes</option></select></label>
          <label className="block text-sm">Gate closing time<input className={input} value={draft.gateClosingTime ?? ''} onChange={(e)=>setDraft({...draft,gateClosingTime:e.target.value})} placeholder="HH:mm or 24x7" /></label>
          <label className="block text-sm">Minimum stay (months)<input className={input} type="number" value={draft.minStayMonths ?? 1} onChange={(e)=>setDraft({...draft,minStayMonths:Number(e.target.value)})} /></label>
        </>}
        {step === 4 && <p className="text-sm text-[hsl(var(--muted))]">Rooms & beds manager lands in Phase 4.</p>}
        {step === 5 && <>
          <label className="block text-sm">Amenities (comma separated)<input className={input} value={(draft.amenities ?? []).join(', ')} onChange={(e)=>setDraft({...draft,amenities:e.target.value.split(',').map(s=>s.trim()).filter(Boolean)})} /></label>
          <label className="block text-sm">Services (comma separated)<input className={input} value={(draft.services ?? []).join(', ')} onChange={(e)=>setDraft({...draft,services:e.target.value.split(',').map(s=>s.trim()).filter(Boolean)})} /></label>
          <label className="block text-sm">Parking<select className={input} value={draft.parking ?? 'none'} onChange={(e)=>setDraft({...draft,parking:e.target.value})}><option value="none">None</option><option value="bike">Bike</option><option value="car">Car</option><option value="both">Both</option></select></label>
        </>}
        {step === 6 && <>
          <label className="block text-sm">Photo URLs/public IDs (comma separated, min 3 to submit)<textarea className={input} value={(draft.photos ?? []).join(', ')} onChange={(e)=>setDraft({...draft,photos:e.target.value.split(',').map(s=>s.trim()).filter(Boolean)})} /></label>
          <p className="text-xs text-[hsl(var(--muted))]">Signed upload endpoint exists; UI upload widget can be wired when Cloudinary keys are configured.</p>
        </>}
        {step === 7 && <>
          <label className="block text-sm">Payee UPI ID<input className={input} value={draft.payeeUpiId ?? draft.payee?.upiId ?? ''} onChange={(e)=>setDraft({...draft,payeeUpiId:e.target.value})} /></label>
          <label className="block text-sm">Payee name<input className={input} value={draft.payeeName ?? draft.payee?.payeeName ?? ''} onChange={(e)=>setDraft({...draft,payeeName:e.target.value})} /></label>
          <label className="block text-sm">Booking amount (₹)<input className={input} type="number" value={draft.bookingAmount ?? 0} onChange={(e)=>setDraft({...draft,bookingAmount:Number(e.target.value)})} /></label>
        </>}
        <div className="flex gap-2 pt-2">
          <button className="rounded border px-3 py-2 text-sm" disabled={step===1} onClick={()=>setStep(s=>s-1)}>Back</button>
          <button className="rounded border px-3 py-2 text-sm" onClick={()=>save({})}>Save draft</button>
          {step < 7 ? <button className="rounded bg-[hsl(var(--primary))] px-3 py-2 text-sm text-white" onClick={async ()=>{ await save({}); setStep(s=>s+1); }}>Save & next</button>
          : <button className="rounded bg-[hsl(var(--primary))] px-3 py-2 text-sm text-white" onClick={async ()=>{ await save({}); if(!propertyId) return; try { await api.post(`/owner/properties/${propertyId}/submit`, {}, { auth:true }); toast.success('Submitted for review'); } catch(e: unknown){ toast.error(e instanceof Error ? e.message : 'Submit failed'); } }}>Submit for review</button>}
        </div>
      </div>
    </main>
  );
}