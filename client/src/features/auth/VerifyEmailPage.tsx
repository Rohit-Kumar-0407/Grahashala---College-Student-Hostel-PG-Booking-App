import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export function VerifyEmailPage() {
  const [token, setToken] = useState('');
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-2xl font-semibold">Verify email</h1>
      <p className="mt-2 text-sm text-[hsl(var(--muted))]">Paste the verification token from your email (dev: server console).</p>
      <form className="mt-6 space-y-4" onSubmit={async (e) => { e.preventDefault(); try { await api.post('/auth/verify-email', { token }); toast.success('Email verified'); } catch (err: unknown) { toast.error(err instanceof Error ? err.message : 'Verification failed'); } }}>
        <input className="w-full rounded border px-3 py-2" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Verification token" />
        <button className="w-full rounded bg-[hsl(var(--primary))] px-4 py-2 text-white">Verify</button>
      </form>
    </main>
  );
}