import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  RecaptchaVerifier,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  updateProfile,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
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
  emailVerified: boolean;
  authBusy: boolean;
  authError: string | null;
  otpSent: boolean;
  clearAuthError: () => void;
  setRememberPersistence: (remember: boolean) => Promise<void>;
  signInWithGoogle: () => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<boolean>;
  sendVerificationEmail: () => Promise<boolean>;
  reloadUserAuth: () => Promise<boolean>;
  sendPhoneOtp: (phoneE164: string, containerId: string) => Promise<boolean>;
  confirmPhoneOtp: (code: string) => Promise<boolean>;
  resetOtpState: () => void;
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
  const [emailVerified, setEmailVerified] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);

  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const setRememberPersistence = useCallback(async (remember: boolean) => {
    try {
      await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
    } catch {
      // Ignore storage restriction errors in strict private browsing
    }
  }, []);

  const cleanupRecaptcha = useCallback(() => {
    if (recaptchaRef.current) {
      try {
        recaptchaRef.current.clear();
      } catch {
        // Ignore clear errors if DOM already unmounted
      }
      recaptchaRef.current = null;
    }
  }, []);

  const hydrateUser = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setPrivateInfo(null);
      setSellerStore(null);
      setIsAdmin(false);
      setEmailVerified(false);
      return;
    }
    setEmailVerified(Boolean(firebaseUser.emailVerified));

    const email =
      firebaseUser.email ||
      (firebaseUser.phoneNumber
        ? `${firebaseUser.phoneNumber.replace(/[^0-9]/g, '')}@phone.bvshop.local`
        : '');
    const isBootstrap =
      Boolean(firebaseUser.emailVerified) &&
      (firebaseUser.email || '').toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

    try {
      const [prof, priv, store, adminDoc] = await Promise.all([
        ensureUserProfile(
          firebaseUser.uid,
          firebaseUser.displayName || firebaseUser.phoneNumber || email.split('@')[0] || 'BV Shop Member',
          email,
          firebaseUser.photoURL || '',
          isBootstrap
        ),
        loadPrivateInfo(firebaseUser.uid).catch(() => null),
        loadSeller(firebaseUser.uid).catch(() => null),
        isBootstrap
          ? Promise.resolve({ exists: () => true })
          : firebaseUser.emailVerified
          ? getDoc(doc(db, 'admins', firebaseUser.uid)).catch(() => ({ exists: () => false }))
          : Promise.resolve({ exists: () => false }),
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

  // Real-time sync for the signed-in user's Seller Store approval status & profile role
  useEffect(() => {
    if (!user) return;
    const unsubSeller = onSnapshot(
      doc(db, 'sellers', user.uid),
      (snap) => {
        if (snap.exists()) {
          setSellerStore({ id: snap.id, ...(snap.data() as Omit<SellerStore, 'id'>) });
        } else {
          setSellerStore(null);
        }
      },
      () => {
        // Ignore if seller doc does not exist yet
      }
    );
    const unsubProfile = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }
      },
      () => undefined
    );
    return () => {
      unsubSeller();
      unsubProfile();
    };
  }, [user]);

  const formatGoogleAuthError = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: unknown }).code) : '';
    const host = typeof window !== 'undefined' ? window.location.hostname : '';
    if (code === 'auth/unauthorized-domain') {
      return `Domain "${host}" is not allowlisted in Firebase Authentication (${code}). Add it under Firebase Console → Authentication → Settings → Authorized domains.`;
    }
    if (code === 'auth/popup-blocked') {
      return `Your browser blocked the Google Sign-In popup (${code}). Please allow popups for this site and tap "Continue with Google" again.`;
    }
    if (code === 'auth/popup-closed-by-user') {
      return `Google Sign-In popup was closed before finishing (${code}). If you are inside a preview frame or mobile browser, allow popups / third-party cookies or open the app in a new tab.`;
    }
    if (code === 'auth/cancelled-popup-request') {
      return `Another sign-in popup was already open (${code}). Please close extra popups and try once again.`;
    }
    if (code === 'auth/operation-not-allowed') {
      return `Google Sign-In provider is disabled in Firebase Console (${code}). Enable Google under Authentication → Sign-in method.`;
    }
    if (code === 'auth/account-exists-with-different-credential') {
      return `This email is already linked to another sign-in method (${code}). Please sign in using that method first.`;
    }
    if (code === 'auth/network-request-failed') {
      return `Network error while contacting Google Sign-In (${code}). Check your internet connection or disable strict ad-blockers/VPN and retry.`;
    }
    if (code === 'auth/user-disabled') {
      return `This account has been disabled in Firebase Authentication (${code}).`;
    }
    if (code === 'auth/internal-error') {
      return `Firebase Auth returned an internal error (${code}). Open this app in a full browser tab (not restricted iframe) and check browser console.`;
    }
    return `Google Sign-In failed${code ? ` (${code})` : ''}. Allow popups or open the app in a new browser tab and try again.`;
  };

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      console.error('Google sign-in error:', err);
      setAuthError(formatGoogleAuthError(err));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const formatEmailAuthError = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: unknown }).code) : '';
    const host = typeof window !== 'undefined' ? window.location.hostname : '';
    if (code === 'auth/operation-not-allowed') {
      return `Email/Password sign-in is not enabled in Firebase Console (${code}). Enable Email/Password under Authentication → Sign-in method, or use "Continue with Google".`;
    }
    if (code === 'auth/unauthorized-domain') {
      return `Domain "${host}" is not allowlisted in Firebase Authentication (${code}).`;
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return `Invalid email or password (${code}). If you created this account with Google, click "Continue with Google" instead.`;
    }
    if (code === 'auth/email-already-in-use') {
      return `An account already exists with this email (${code}). Sign in instead or use Google.`;
    }
    if (code === 'auth/weak-password') {
      return `Please choose a stronger password (at least 6 characters) (${code}).`;
    }
    if (code === 'auth/invalid-email') {
      return `Please enter a valid email address (${code}).`;
    }
    if (code === 'auth/too-many-requests') {
      return `Too many failed attempts (${code}). Wait a few minutes or continue with Google.`;
    }
    if (code === 'auth/network-request-failed') {
      return `Network error during email sign-in (${code}). Check your connection and retry.`;
    }
    if (code === 'auth/user-disabled') {
      return `This account has been disabled (${code}).`;
    }
    return `Unable to authenticate with email right now${code ? ` (${code})` : ''}. Please continue with Google.`;
  };

  const formatPhoneAuthError = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: unknown }).code) : '';
    if (code === 'auth/operation-not-allowed') {
      return 'Phone OTP sign-in is not enabled yet in Firebase Console (Authentication → Sign-in method → Phone). Enable Phone provider there, or use "Continue with Google" right now.';
    }
    if (code === 'auth/billing-not-enabled') {
      return 'Real SMS OTP needs Firebase Phone Auth enabled with Blaze plan (or add free test phone numbers under Firebase Console → Authentication → Phone → Phone numbers for testing).';
    }
    if (code === 'auth/invalid-phone-number') {
      return 'Please enter a valid 10-digit Indian mobile number (e.g. +91 9876543210).';
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many OTP attempts. Please wait a minute before trying again.';
    }
    if (code === 'auth/captcha-check-failed') {
      return 'Security verification failed. Please retry OTP or continue with Google.';
    }
    if (code === 'auth/invalid-verification-code') {
      return 'Incorrect 6-digit OTP code. Please check the SMS and try again.';
    }
    if (code === 'auth/code-expired') {
      return 'This OTP has expired. Please tap Resend OTP to get a new code.';
    }
    return 'Could not complete mobile OTP verification right now. Please try again or continue with Google.';
  };

  const sendPhoneOtp = useCallback(
    async (phoneE164: string, containerId: string): Promise<boolean> => {
      setAuthBusy(true);
      setAuthError(null);
      try {
        cleanupRecaptcha();
        const verifier = new RecaptchaVerifier(auth, containerId, {
          size: 'invisible',
        });
        recaptchaRef.current = verifier;
        const result = await signInWithPhoneNumber(auth, phoneE164.trim(), verifier);
        confirmationRef.current = result;
        setOtpSent(true);
        return true;
      } catch (err) {
        cleanupRecaptcha();
        setOtpSent(false);
        setAuthError(formatPhoneAuthError(err));
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    [cleanupRecaptcha]
  );

  const confirmPhoneOtp = useCallback(
    async (code: string): Promise<boolean> => {
      if (!confirmationRef.current) {
        setAuthError('Tap "Send OTP" first to receive a real 6-digit code on your mobile.');
        return false;
      }
      setAuthBusy(true);
      setAuthError(null);
      try {
        await confirmationRef.current.confirm(code.trim());
        confirmationRef.current = null;
        setOtpSent(false);
        cleanupRecaptcha();
        return true;
      } catch (err) {
        setAuthError(formatPhoneAuthError(err));
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    [cleanupRecaptcha]
  );

  const resetOtpState = useCallback(() => {
    confirmationRef.current = null;
    setOtpSent(false);
    cleanupRecaptcha();
  }, [cleanupRecaptcha]);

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
        await sendEmailVerification(cred.user).catch(() => undefined);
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

  const sendVerificationEmail = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await sendEmailVerification(auth.currentUser);
      return true;
    } catch (err) {
      setAuthError(formatEmailAuthError(err));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const reloadUserAuth = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const refreshed = auth.currentUser;
      setUser(refreshed);
      await hydrateUser(refreshed);
      return Boolean(refreshed.emailVerified);
    } catch (err) {
      console.error('Auth reload error:', err);
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, [hydrateUser]);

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
      resetOtpState();
      setProfile(null);
      setPrivateInfo(null);
      setSellerStore(null);
      setIsAdmin(false);
      setEmailVerified(false);
    } finally {
      setAuthBusy(false);
    }
  }, [resetOtpState]);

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
      emailVerified,
      authBusy,
      authError,
      otpSent,
      clearAuthError,
      setRememberPersistence,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      sendVerificationEmail,
      reloadUserAuth,
      sendPhoneOtp,
      confirmPhoneOtp,
      resetOtpState,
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
      emailVerified,
      authBusy,
      authError,
      otpSent,
      clearAuthError,
      setRememberPersistence,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      sendVerificationEmail,
      reloadUserAuth,
      sendPhoneOtp,
      confirmPhoneOtp,
      resetOtpState,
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
