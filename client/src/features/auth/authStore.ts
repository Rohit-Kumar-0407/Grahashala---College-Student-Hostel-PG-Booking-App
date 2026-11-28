import { create } from 'zustand';
import { setAccessToken } from '@/lib/api';

export type AuthUser = { id: string; name?: string; email?: string; role: 'student' | 'owner' | 'admin'; emailVerified?: boolean };

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  setSession: (user: AuthUser | null, accessToken: string | null) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  setSession: (user, accessToken) => {
    setAccessToken(accessToken);
    set({ user, accessToken });
  },
  clear: () => {
    setAccessToken(null);
    set({ user: null, accessToken: null });
  },
}));