import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import * as AuthService from '@/services/AuthService';
import type { AuthUser, UserRole } from '@/types';

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

async function mapUser(user: User): Promise<AuthUser> {
  let role: UserRole = 'user';
  try {
    role = await AuthService.getUserRole(user.uid);
  } catch {
    console.warn('Failed to fetch user role, defaulting to user');
  }

  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    role,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = AuthService.onAuthStateChanged((firebaseUser) => {
      if (firebaseUser) {
        // Check 7-day session expiry
        if (AuthService.isSessionExpired()) {
          AuthService.signOut().then(() => {
            setUser(null);
            setLoading(false);
          });
          return;
        }
        // Fetch role from database & ensure profile exists
        AuthService.ensureUserProfile(firebaseUser)
          .catch(console.error)
          .finally(() => {
            mapUser(firebaseUser).then((authUser) => {
              setUser(authUser);
              setLoading(false);
            });
          });
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const firebaseUser = await AuthService.signIn(email, password);
    const authUser = await mapUser(firebaseUser);
    setUser(authUser);
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const firebaseUser = await AuthService.signUp(email, password);
    const authUser = await mapUser(firebaseUser);
    setUser(authUser);
  }, []);

  const signOut = useCallback(async () => {
    await AuthService.signOut();
    setUser(null);
  }, []);

  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
