import {
  createContext,
  ReactNode,
  useContext,
  useMemo,
  useState,
} from 'react';
import { api, AuthResponse, RegisterRequest, User } from '../services/api';

type AuthContextValue = {
  user: User | null;
  login(email: string, password: string): Promise<void>;
  register(payload: RegisterRequest): Promise<void>;
  refreshUser(): void;
  setSession(data: AuthResponse): void;
  logout(): void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUser(): User | null {
  const raw = localStorage.getItem('localneeds_user');

  if (!raw) return null;

  try {
    return JSON.parse(raw) as User;
  } catch {
    localStorage.removeItem('localneeds_user');
    localStorage.removeItem('localneeds_token');
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(readStoredUser);

  function setSession(data: AuthResponse) {
    localStorage.setItem('localneeds_token', data.token);
    localStorage.setItem('localneeds_user', JSON.stringify(data.user));
    setUser(data.user);
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      user,

      async login(email, password) {
        const auth = await api.login({
          email,
          password,
        });

        setSession(auth);
      },

      async register(payload) {
        const auth = await api.register(payload);
        setSession(auth);
      },

      refreshUser() {
        const currentUser = api.currentUser();
        setUser(currentUser);
      },

      setSession,

      logout() {
        api.logout();
        setUser(null);
      },
    }),
    [user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return ctx;
}