import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export function ResetPasswordPage() {
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-2xl font-semibold">Reset password</h1>
      <form className="mt-6 space-y-4" onSubmit={async (e) => { e.preventDefault(); try { await api.post('/auth/reset-password', { token, password }); toast.success('Password reset'); } catch (err: unknown) { toast.error(err instanceof Error ? err.message : 'Reset failed'); } }}>
        <input className="w-full rounded border px-3 py-2" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Reset token" />
        <input className="w-full rounded border px-3 py-2" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" />
        <button className="w-full rounded bg-[hsl(var(--primary))] px-4 py-2 text-white">Reset password</button>
      </form>
    </main>
  );
}