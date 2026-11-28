import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema, type RegisterInput } from '@grahashala/shared';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useAuthStore } from './authStore';

export function RegisterPage() {
  const nav = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const form = useForm<RegisterInput>({ resolver: zodResolver(registerSchema), defaultValues: { name: '', email: '', password: '', role: 'student' } });

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-2xl font-semibold">Create account</h1>
      <form className="mt-6 space-y-4" onSubmit={form.handleSubmit(async (values) => {
        try {
          const res = await api.post<{ data: { user: { id: string; role: 'student' | 'owner' | 'admin'; name?: string; email?: string }; accessToken: string } }>('/auth/register', values);
          setSession(res.data.user, res.data.accessToken);
          toast.success('Account created. Check console/email for verification.');
          nav('/profile');
        } catch (e: unknown) { toast.error(e instanceof Error ? e.message : 'Registration failed'); }
      })}>
        <label className="block text-sm">Name<input className="mt-1 w-full rounded border px-3 py-2" {...form.register('name')} /></label>
        <label className="block text-sm">Email<input className="mt-1 w-full rounded border px-3 py-2" {...form.register('email')} /></label>
        <label className="block text-sm">Password<input type="password" className="mt-1 w-full rounded border px-3 py-2" {...form.register('password')} /></label>
        <label className="block text-sm">Role
          <select className="mt-1 w-full rounded border px-3 py-2" {...form.register('role')}>
            <option value="student">Student</option>
            <option value="owner">Owner</option>
          </select>
        </label>
        <button className="w-full rounded bg-[hsl(var(--primary))] px-4 py-2 text-white" disabled={form.formState.isSubmitting}>Register</button>
      </form>
      <p className="mt-4 text-sm"><Link to="/login" className="underline">Already have an account?</Link></p>
    </main>
  );
}