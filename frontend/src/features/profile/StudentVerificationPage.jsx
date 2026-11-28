import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api.js';

export function StudentVerificationPage() {
  const [method, setMethod] = useState('college_email');
  const [collegeEmail, setCollegeEmail] = useState('');
  const [idCardUrl, setIdCardUrl] = useState('');
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-2xl font-semibold">Student verification</h1>
      <p className="mt-2 text-sm text-[hsl(var(--muted))]">Admin approval is required. Booking may require verification.</p>
      <form className="mt-6 space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        try { await api.post('/me/student-verification', { method, collegeEmail: method === 'college_email' ? collegeEmail : undefined, idCardUrl: method === 'id_card' ? idCardUrl : undefined }, { auth: true }); toast.success('Verification submitted'); }
        catch (err) { toast.error(err.message || 'Submission failed'); }
      }}>
        <label className="block text-sm">Method<select className="input" value={method} onChange={(e) => setMethod(e.target.value)}><option value="college_email">College email code</option><option value="id_card">ID card upload</option></select></label>
        {method === 'college_email' && <input className="input" value={collegeEmail} onChange={(e) => setCollegeEmail(e.target.value)} placeholder="College email" />}
        {method === 'id_card' && <div className="space-y-2"><input className="input" value={idCardUrl} onChange={(e) => setIdCardUrl(e.target.value)} placeholder="ID card URL (if uploaded)" /><p className="text-xs text-[hsl(var(--muted))]">If Cloudinary is not configured, server returns FEATURE_DISABLED.</p></div>}
        <button className="w-full rounded bg-[hsl(var(--primary))] px-4 py-2 text-white">Submit for review</button>
      </form>
    </main>
  );
}
