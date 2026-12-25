import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, BOOTSTRAP_ADMIN_EMAIL, db, googleProvider, testConnection } from '../lib/firebase';
import { ensureUserProfile, loadPrivateInfo, loadSeller } from '../lib/firestoreService';
import type { SellerStore, UserPrivateInfo, UserProfile } from '../lib/types';

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  sellerStore: SellerStore | null;
  isAdmin: boolean;
  authBusy: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshPrivateInfo: () => Promise<void>;
  refreshSellerStore: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [sellerStore, setSellerStore] = useState<SellerStore | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const hydrateUser = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setPrivateInfo(null);
      setSellerStore(null);
      setIsAdmin(false);
      return;
    }

    const email = firebaseUser.email ?? '';
    const isBootstrap =
      Boolean(firebaseUser.emailVerified) &&
      email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

    try {
      const [prof, priv, store, adminDoc] = await Promise.all([
        ensureUserProfile(
          firebaseUser.uid,
          firebaseUser.displayName || email.split('@')[0] || 'BV Shop Member',
          email,
          firebaseUser.photoURL || '',
          isBootstrap
        ),
        loadPrivateInfo(firebaseUser.uid).catch(() => null),
        loadSeller(firebaseUser.uid).catch(() => null),
        isBootstrap
          ? Promise.resolve({ exists: () => true })
          : getDoc(doc(db, 'admins', firebaseUser.uid)).catch(() => ({ exists: () => false })),
      ]);

      setProfile(prof);
      setPrivateInfo(priv);
      setSellerStore(store);
      setIsAdmin(isBootstrap || adminDoc.exists());
    } catch (err) {
      console.error('Auth hydration error:', err);
      setIsAdmin(isBootstrap);
    }
  }, []);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      await hydrateUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, [hydrateUser]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to complete sign-in. Please try again.';
      if (!message.includes('popup-closed-by-user')) {
        setAuthError(
          message.includes('unauthorized-domain')
            ? 'This domain is not yet allowlisted in Firebase Authentication.'
            : 'Sign-in could not be completed. Please allow popups and try again.'
        );
      }
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const formatEmailAuthError = (err: unknown): string => {
    const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: unknown }).code) : '';
    if (code === 'auth/operation-not-allowed') {
      return 'Email/Password sign-in is not enabled yet in Firebase Console. Use "Continue with Google" to access all 3 panels right now.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Invalid email or password. Try again or continue with Google.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account already exists with this email. Sign in instead or use Google.';
    }
    if (code === 'auth/weak-password') {
      return 'Please choose a stronger password (at least 6 characters).';
    }
    if (code === 'auth/invalid-email') {
      return 'Please enter a valid email address.';
    }
    return 'Unable to authenticate with email right now. Please continue with Google.';
  };

  const signInWithEmail = useCallback(async (email: string, password: string): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      return true;
    } catch (err) {
      setAuthError(formatEmailAuthError(err));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string): Promise<boolean> => {
      setAuthBusy(true);
      setAuthError(null);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim() });
        }
        return true;
      } catch (err) {
        setAuthError(formatEmailAuthError(err));
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return true;
    } catch (err) {
      setAuthError(formatEmailAuthError(err));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      setProfile(null);
      setPrivateInfo(null);
      setSellerStore(null);
      setIsAdmin(false);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    await hydrateUser(user);
  }, [user, hydrateUser]);

  const refreshPrivateInfo = useCallback(async () => {
    if (!user) return;
    const priv = await loadPrivateInfo(user.uid).catch(() => null);
    setPrivateInfo(priv);
  }, [user]);

  const refreshSellerStore = useCallback(async () => {
    if (!user) return;
    const store = await loadSeller(user.uid).catch(() => null);
    setSellerStore(store);
  }, [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      authReady,
      user,
      profile,
      privateInfo,
      sellerStore,
      isAdmin,
      authBusy,
      authError,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      sendPasswordReset,
      signOutUser,
      refreshProfile,
      refreshPrivateInfo,
      refreshSellerStore,
    }),
    [
      authReady,
      user,
      profile,
      privateInfo,
      sellerStore,
      isAdmin,
      authBusy,
      authError,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      sendPasswordReset,
      signOutUser,
      refreshProfile,
      refreshPrivateInfo,
      refreshSellerStore,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
