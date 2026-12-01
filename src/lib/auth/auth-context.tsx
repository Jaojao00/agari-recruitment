'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { auth } from '@/lib/firebase/config';
import { useRouter } from 'next/navigation';
import { AdminRole, AppAdminUser, getAdminRole } from '@/lib/auth/roles';

interface AuthContextType {
  user: AppAdminUser | User | null;
  role: AdminRole;
  isConsultant: boolean;
  loading: boolean;
  logout: () => Promise<void>;
  refreshConsultantSession: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  role: 'admin',
  isConsultant: false,
  loading: true,
  logout: async () => {},
  refreshConsultantSession: async () => false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [consultantUser, setConsultantUser] = useState<AppAdminUser | null>(null);
  const [firebaseReady, setFirebaseReady] = useState(false);
  const [consultantReady, setConsultantReady] = useState(false);
  const router = useRouter();

  const refreshConsultantSession = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch('/api/admin/auth/consultant', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data?.authenticated && data.user) {
          setConsultantUser(data.user);
          return true;
        }
      }
      setConsultantUser(null);
      return false;
    } catch {
      setConsultantUser(null);
      return false;
    } finally {
      setConsultantReady(true);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      setFirebaseReady(true);
    });
    void refreshConsultantSession();

    return () => unsubscribe();
  }, [refreshConsultantSession]);

  const activeUser: AppAdminUser | User | null = firebaseUser || consultantUser;
  const role: AdminRole = activeUser
    ? consultantUser && !firebaseUser
      ? 'consultant'
      : getAdminRole(activeUser.email)
    : 'admin';
  const isConsultant = Boolean(activeUser && role === 'consultant');
  const loading = !firebaseReady || !consultantReady;

  const logout = async () => {
    await Promise.all([
      signOut(auth).catch(() => {}),
      fetch('/api/admin/auth/consultant', { method: 'DELETE' }).catch(() => {}),
    ]);
    setFirebaseUser(null);
    setConsultantUser(null);
    router.push('/admin/login');
  };

  return (
    <AuthContext.Provider
      value={{
        user: activeUser,
        role,
        isConsultant,
        loading,
        logout,
        refreshConsultantSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
