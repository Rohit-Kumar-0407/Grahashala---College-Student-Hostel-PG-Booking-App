import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-2xl font-semibold">Forgot password</h1>
      <form className="mt-6 space-y-4" onSubmit={async (e) => { e.preventDefault(); try { await api.post('/auth/forgot-password', { email }); toast.success('If the email exists, a reset token was sent.'); } catch (err: unknown) { toast.error(err instanceof Error ? err.message : 'Request failed'); } }}>
        <input className="w-full rounded border px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
        <button className="w-full rounded bg-[hsl(var(--primary))] px-4 py-2 text-white">Send reset</button>
      </form>
    </main>
  );
}