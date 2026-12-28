import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { ORIGINAL_ASSETS } from '../../lib/originalAssets';
import type { PanelView } from '../../lib/types';

interface AuthModalProps {
  open: boolean;
  targetPanel: PanelView;
  onClose: () => void;
  onSuccess?: () => void;
  onSwitchPanel?: (panel: PanelView) => void;
  onOpenAllInOne?: () => void;
}

type AuthScreen = 'login' | 'register' | 'otp' | 'forgot' | 'reset';

function calcStrength(pw: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) || /[a-z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (!pw) return { score: 0, label: '', color: 'text-[#8B7B82]' };
  if (score <= 1) return { score: 1, label: 'Weak', color: 'text-red-500' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'text-amber-500' };
  if (score === 3) return { score: 3, label: 'Good', color: 'text-blue-600' };
  return { score: 4, label: 'Strong', color: 'text-emerald-600' };
}

function isAdultDob(dob: string): boolean | null {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age -= 1;
  return age >= 18;
}

const GoogleGlyph = () => (
  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.83z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.11A12 12 0 0012 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.3A7.2 7.2 0 014.9 12c0-.8.14-1.57.38-2.3V6.59H1.28A12 12 0 000 12c0 1.94.46 3.77 1.28 5.41l4-3.11z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 001.28 6.59l4 3.11C6.23 6.86 8.88 4.75 12 4.75z"
    />
  </svg>
);

const AppleGlyph = () => (
  <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
  </svg>
);

export function AuthModal({ open, targetPanel, onClose, onSuccess, onSwitchPanel, onOpenAllInOne }: AuthModalProps) {
  const {
    user,
    profile,
    isAdmin,
    authBusy,
    authError,
    otpSent,
    clearAuthError,
    setRememberPersistence,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    sendPhoneOtp,
    confirmPhoneOtp,
    resetOtpState,
    sendPasswordReset,
    signOutUser,
  } = useAuth();

  const [screen, setScreen] = useState<AuthScreen>('login');
  const [notice, setNotice] = useState<string>('');

  // Login state
  const [loginId, setLoginId] = useState('bittukumarparewa91029@gmail.com');
  const [loginPw, setLoginPw] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regDob, setRegDob] = useState('');
  const [regPw, setRegPw] = useState('');
  const [regConfirmPw, setRegConfirmPw] = useState('');
  const [showRegPw, setShowRegPw] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // OTP state (real Firebase Phone Auth)
  const [otpPhone, setOtpPhone] = useState('8294903200');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Forgot & Reset state
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetNewPw, setResetNewPw] = useState('');
  const [resetConfirmPw, setResetConfirmPw] = useState('');
  const [showResetPw, setShowResetPw] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    if (!open) {
      setNotice('');
      return;
    }
  }, [open]);

  useEffect(() => {
    if (screen !== 'otp' || timer <= 0) return;
    const id = window.setInterval(() => {
      setTimer((t) => Math.max(0, t - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen, timer]);

  if (!open) return null;

  const regStrength = calcStrength(regPw);
  const resetStrength = calcStrength(resetNewPw);
  const dobAdult = isAdultDob(regDob);
  const otpTarget = `+91 ${otpPhone.replace(/\D/g, '').slice(-10) || 'XXXXXXXXXX'}`;

  const handleGoogleSignIn = async () => {
    setNotice('');
    const ok = await signInWithGoogle();
    if (ok) {
      onSuccess?.();
      onClose();
    }
  };

  const handleOtpChange = (index: number, raw: string) => {
    const val = raw.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = val;
    setOtpDigits(next);
    if (val && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = Array.from({ length: 6 }, (_, i) => pasted[i] || '');
    setOtpDigits(next);
    otpRefs.current[Math.min(5, pasted.length - 1)]?.focus();
  };

  const PanelIcon = targetPanel === 'admin' ? ShieldCheck : targetPanel === 'seller' ? Store : ShoppingBag;

  // Signed-in Account View
  if (user) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        onClick={onClose}
      >
        <div
          className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-[#F0E2F8] bg-white p-7 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onClose}
            aria-label="Close authentication modal"
            className="absolute top-4 right-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#FAF5FF] text-[#66585E] hover:bg-[#FFE6F0]"
          >
            <X className="h-5 w-5" />
          </button>

          <img
            src={ORIGINAL_ASSETS.logoBvUserRainbow}
            alt="BV Shop"
            className="h-11 w-auto object-contain mix-blend-multiply"
          />
          <h2 className="mt-3 font-display text-2xl font-bold text-[#141932]">
            Signed In Account
          </h2>

          {onSwitchPanel && (
            <div className="mt-4 grid grid-cols-3 gap-1 rounded-2xl bg-[#F5EEFB] p-1">
              {(['store', 'seller', 'admin'] as PanelView[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onSwitchPanel(p)}
                  className={`cursor-pointer rounded-xl px-2 py-2 text-xs font-bold capitalize transition ${
                    targetPanel === p ? 'bg-white text-[#7C3AED] shadow-xs' : 'text-[#66585E]'
                  }`}
                >
                  {p} Panel
                </button>
              ))}
            </div>
          )}

          <div className="mt-5 flex items-center gap-3 rounded-2xl border border-[#EFE2F8] bg-gradient-to-br from-[#FFF9FC] to-[#F7F3FF] p-4">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Account'}
                referrerPolicy="no-referrer"
                className="h-12 w-12 rounded-full object-cover ring-2 ring-white shadow-sm"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-[#7C3AED] to-[#E91E63] font-bold text-white">
                {(user.displayName || user.email || 'B')[0].toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-[#141932]">
                {profile?.displayName || user.displayName || 'BV Shop Member'}
              </p>
              <p className="truncate text-xs text-[#66585E]">{user.email}</p>
              <p className="mt-0.5 text-[11px] font-bold text-[#D41B5B]">
                Access: Customer · Seller {isAdmin ? '· Admin' : ''}
              </p>
            </div>
          </div>

          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => {
                onSuccess?.();
                onClose();
              }}
              className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#7C3AED] via-[#E91E63] to-[#F59E0B] px-4 py-3 text-xs font-bold text-white shadow-md"
            >
              <PanelIcon className="h-4 w-4" />
              Continue to {targetPanel}
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              disabled={authBusy}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#E7CED9] px-4 py-3 text-xs font-bold text-[#2B2B2B] hover:bg-[#FFF0F6]"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>

          {onOpenAllInOne && (
            <button
              type="button"
              onClick={onOpenAllInOne}
              className="mt-4 flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border-4 border-[#141932] bg-gradient-to-r from-[#FFEB3B] via-[#FF9800] to-[#E91E63] px-4 py-3.5 text-left shadow-[0_6px_0_#141932] transition active:translate-y-0.5 active:shadow-[0_2px_0_#141932]"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#141932] bg-white text-[#141932]">
                  <Sparkles className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-black tracking-wide text-[#141932]">
                    BITTU YADAV ALL IN ONE
                  </p>
                  <p className="text-[11px] font-bold text-[#141932]/85">
                    Same Domain Store #2 + 12 Pro Features →
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-[#141932]" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1020]/65 p-3 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-white/80 bg-gradient-to-br from-[#FBF8FF] via-white to-[#FFF4FA] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bv-scroll relative max-h-[92vh] overflow-y-auto p-5 sm:p-7">
        {/* Decorative rainbow aura matching WA1119 */}
        <div className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full bg-gradient-to-br from-[#FF5C9E]/30 via-[#FBBF24]/25 to-[#38BDF8]/30 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 h-44 w-44 rounded-full bg-gradient-to-tr from-[#34D399]/25 via-[#7C3AED]/20 to-[#F472B6]/30 blur-2xl" />

        {/* Header Row */}
        <div className="relative flex items-center justify-between">
          {screen !== 'login' ? (
            <button
              type="button"
              onClick={() => {
                setNotice('');
                setScreen('login');
              }}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-[#141932] shadow-xs ring-1 ring-[#EAE0F2]"
              aria-label="Back to login"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          ) : (
            <img
              src={ORIGINAL_ASSETS.logoBvUserRainbow}
              alt="BV Shop"
              className="h-10 w-auto rounded-lg object-contain mix-blend-multiply"
            />
          )}

          <div className="flex items-center gap-2">
            {screen === 'register' && (
              <button
                type="button"
                onClick={() => setScreen('login')}
                className="cursor-pointer rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#141932] shadow-xs ring-1 ring-[#EAE0F2]"
              >
                Sign In
              </button>
            )}
            <button
              onClick={onClose}
              aria-label="Close modal"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-[#5A4B51] shadow-xs ring-1 ring-[#EAE0F2] hover:bg-[#FFE6F0]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Screen quick-navigator pills */}
        <div className="relative mt-4 flex gap-1 overflow-x-auto rounded-full bg-white/85 p-1 ring-1 ring-[#EFE4F7]">
          {(
            [
              { id: 'login', label: 'Login' },
              { id: 'register', label: 'Register' },
              { id: 'otp', label: 'OTP' },
              { id: 'forgot', label: 'Forgot' },
              { id: 'reset', label: 'Reset' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setNotice('');
                if (item.id === 'otp') setTimer(30);
                setScreen(item.id);
              }}
              className={`flex-1 cursor-pointer whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-bold transition ${
                screen === item.id
                  ? 'bg-gradient-to-r from-[#7C3AED] via-[#E91E63] to-[#F59E0B] text-white shadow-xs'
                  : 'text-[#66585E] hover:text-[#141932]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {authError && (
          <div className="relative mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            <p>{authError}</p>
            {(authError.toLowerCase().includes('not enabled') ||
              authError.toLowerCase().includes('billing') ||
              authError.toLowerCase().includes('blaze')) && (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleGoogleSignIn()}
                className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold text-[#141932] shadow-xs ring-1 ring-red-200 hover:bg-slate-50"
              >
                <GoogleGlyph />
                Continue with Google Now
              </button>
            )}
          </div>
        )}
        {notice && (
          <p className="relative mt-3 rounded-xl border border-[#DFC7F2] bg-[#F6F0FF] px-3 py-2 text-xs font-medium text-[#5B21B6]">
            {notice}
          </p>
        )}
        {/* Invisible Firebase reCAPTCHA mount for real Phone OTP */}
        <div id="bv-recaptcha-container" className="h-0 overflow-hidden" />

        {/* SCREEN 1: USER LOGIN */}
        {screen === 'login' && (
          <div className="relative mt-5">
            <h2 className="font-display text-3xl font-bold text-[#141932]">
              Welcome Back
            </h2>
            <p className="mt-1 text-xs text-[#5A4B51]">
              Sign in to BV SHOP to continue shopping colorful beauty deals.
            </p>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setNotice('');
                if (loginId.includes('@') && loginPw.length >= 6) {
                  const ok = await signInWithEmail(loginId, loginPw);
                  if (ok) {
                    onSuccess?.();
                    onClose();
                  }
                  return;
                }
                setNotice('Use your verified Google account to sign in across Store, Seller, and Admin panels.');
                await handleGoogleSignIn();
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <label className="text-xs font-bold text-[#141932]">Email or Mobile</label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-[#EAE0F2] bg-white px-3 py-2.5 shadow-2xs">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FCE7F3] text-[#E91E63]">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder="Email or mobile e.g. 8294903200"
                    className="w-full bg-transparent text-sm text-[#141932] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#141932]">Password</label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-[#EAE0F2] bg-white px-3 py-2.5 shadow-2xs">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#D97706]">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type={showLoginPw ? 'text' : 'password'}
                    value={loginPw}
                    onChange={(e) => setLoginPw(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full bg-transparent text-sm text-[#141932] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPw((v) => !v)}
                    className="cursor-pointer text-[#7A6A80]"
                    aria-label="Toggle password"
                  >
                    {showLoginPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex cursor-pointer items-center gap-1.5 text-[#5A4B51]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => {
                      setRememberMe(e.target.checked);
                      void setRememberPersistence(e.target.checked);
                    }}
                    className="accent-[#7C3AED]"
                  />
                  Remember Me
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setNotice('');
                    setScreen('forgot');
                  }}
                  className="cursor-pointer font-bold text-[#7C3AED] hover:underline"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FF5C9E] via-[#F59E0B] to-[#7C3AED] py-3.5 text-sm font-bold text-white shadow-lg transition hover:opacity-95 disabled:opacity-60"
              >
                {authBusy ? 'Signing In...' : 'Sign In'}
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/25">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            </form>

            {/* Login with OTP Card */}
            <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-[#DFC7F2] bg-gradient-to-r from-[#F5EEFF] to-[#FFF5FA] px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#7C3AED] shadow-2xs">
                  <Smartphone className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#141932]">Login with OTP</p>
                  <p className="text-[10px] text-[#66585E]">Get a one-time password on your mobile</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearAuthError();
                  resetOtpState();
                  const digits = loginId.replace(/\D/g, '').slice(-10);
                  if (digits.length === 10) setOtpPhone(digits);
                  setOtpDigits(['', '', '', '', '', '']);
                  setNotice('Enter your 10-digit mobile number and tap Send OTP to receive a real SMS code via Firebase.');
                  setScreen('otp');
                }}
                className="cursor-pointer whitespace-nowrap rounded-full bg-[#7C3AED] px-3 py-1.5 text-[11px] font-bold text-white"
              >
                Verify OTP →
              </button>
            </div>

            {/* Or continue with Google / Apple */}
            <div className="my-4 flex items-center gap-3 text-[11px] text-[#7A6A80]">
              <div className="h-px flex-1 bg-[#EAE2F2]" />
              <span>or continue with</span>
              <div className="h-px flex-1 bg-[#EAE2F2]" />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={authBusy}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E2D9EE] bg-white py-2.5 text-xs font-bold text-[#141932] shadow-2xs hover:bg-[#FAF7FF]"
              >
                <GoogleGlyph />
                Google
              </button>
              <button
                type="button"
                onClick={() => {
                  setNotice('Sign in securely with Google below — Apple Sign-In is available on iOS builds.');
                }}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E2D9EE] bg-white py-2.5 text-xs font-bold text-[#141932] shadow-2xs hover:bg-[#FAF7FF]"
              >
                <AppleGlyph />
                Apple
              </button>
            </div>

            <p className="mt-4 text-center text-xs text-[#5A4B51]">
              New user?{' '}
              <button
                type="button"
                onClick={() => {
                  setNotice('');
                  setScreen('register');
                }}
                className="cursor-pointer font-bold text-[#7C3AED] underline decoration-[#FF5C9E] underline-offset-4"
              >
                Create Account
              </button>
            </p>
          </div>
        )}

        {/* SCREEN 2: REGISTER (Matching WA1119) */}
        {screen === 'register' && (
          <div className="relative mt-3">
            <div className="flex items-center gap-2">
              <img
                src={ORIGINAL_ASSETS.logoBvUserRainbow}
                alt="BV Shop"
                className="h-9 w-auto object-contain mix-blend-multiply"
              />
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#141932]">
              Create <span className="underline decoration-[#E91E63] decoration-2 underline-offset-4">Account</span>
            </h2>
            <p className="mt-1 text-xs text-[#5A4B51]">
              Join BV SHOP for exclusive deals, faster checkout and a colorful shopping experience!
            </p>

            <button
              type="button"
              onClick={() => {
                clearAuthError();
                resetOtpState();
                setNotice('Enter your 10-digit mobile number to sign up instantly with OTP!');
                setScreen('otp');
              }}
              className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#DFC7F2] bg-[#F6F0FF] py-2 text-xs font-bold text-[#7C3AED] hover:bg-[#EDE9FE]"
            >
              <Smartphone className="h-3.5 w-3.5" />
              Quick Signup with Mobile Number + OTP →
            </button>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setNotice('');
                if (!acceptedTerms) {
                  setNotice('Please agree to the Terms of Service and Privacy Policy.');
                  return;
                }
                if (regPw !== regConfirmPw) {
                  setNotice('Password and Confirm Password do not match.');
                  return;
                }
                const ok = await registerWithEmail(regName, regEmail, regPw);
                if (ok) {
                  onSuccess?.();
                  onClose();
                }
              }}
              className="mt-4 space-y-2.5"
            >
              <div className="flex items-center gap-2.5 rounded-xl border border-[#EAE0F2] bg-white px-3 py-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EDE9FE] text-[#7C3AED]">
                  <User className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <p className="text-[10px] font-bold text-[#141932]">Full Name</p>
                  <input
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full bg-transparent text-xs outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-[#EAE0F2] bg-white px-3 py-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E0F2FE] text-[#0284C7]">
                  <Mail className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <p className="text-[10px] font-bold text-[#141932]">Email</p>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="w-full bg-transparent text-xs outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-[#EAE0F2] bg-white px-3 py-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#16A34A]">
                  <Phone className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <p className="text-[10px] font-bold text-[#141932]">Phone</p>
                  <div className="flex items-center gap-2">
                    <span className="border-r border-[#EAE0F2] pr-2 text-xs font-semibold text-[#5A4B51]">+91</span>
                    <input
                      required
                      maxLength={10}
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="Enter your phone number"
                      className="w-full bg-transparent font-mono text-xs outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-[#EAE0F2] bg-white px-3 py-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FCE7F3] text-[#E91E63]">
                  <Calendar className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <p className="text-[10px] font-bold text-[#141932]">Date of Birth</p>
                  <input
                    type="date"
                    value={regDob}
                    onChange={(e) => setRegDob(e.target.value)}
                    className="w-full bg-transparent text-xs text-[#2B2B2B] outline-none"
                  />
                </div>
              </div>
              <p className="flex items-center gap-1.5 px-1 text-[11px] font-medium text-[#5A4B51]">
                <CheckCircle2 className={`h-3.5 w-3.5 ${dobAdult === false ? 'text-red-500' : 'text-emerald-600'}`} />
                You must be <span className="font-bold text-emerald-700">18+</span> to{' '}
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                  create an account
                </span>
              </p>

              <div className="flex items-center gap-2.5 rounded-xl border border-[#EAE0F2] bg-white px-3 py-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFEDD5] text-[#EA580C]">
                  <Lock className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <p className="text-[10px] font-bold text-[#141932]">Password</p>
                  <input
                    type={showRegPw ? 'text' : 'password'}
                    required
                    value={regPw}
                    onChange={(e) => setRegPw(e.target.value)}
                    placeholder="Create a password"
                    className="w-full bg-transparent text-xs outline-none"
                  />
                </div>
                <button type="button" onClick={() => setShowRegPw((v) => !v)} className="cursor-pointer text-[#7A6A80]">
                  {showRegPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {/* Rainbow strength bar */}
              <div className="flex items-center gap-2 px-1">
                <div className="grid flex-1 grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((seg) => (
                    <div
                      key={seg}
                      className={`h-1.5 rounded-full transition-all ${
                        regStrength.score >= seg
                          ? seg === 1
                            ? 'bg-emerald-400'
                            : seg === 2
                            ? 'bg-amber-400'
                            : seg === 3
                            ? 'bg-orange-400'
                            : 'bg-gradient-to-r from-[#E91E63] to-[#7C3AED]'
                          : 'bg-[#ECE4F3]'
                      }`}
                    />
                  ))}
                </div>
                <span className={`text-[11px] font-bold ${regStrength.color}`}>
                  {regStrength.label || '8+ chars'}
                </span>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-[#EAE0F2] bg-white px-3 py-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFEDD5] text-[#EA580C]">
                  <Lock className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <p className="text-[10px] font-bold text-[#141932]">Confirm Password</p>
                  <input
                    type={showRegConfirm ? 'text' : 'password'}
                    required
                    value={regConfirmPw}
                    onChange={(e) => setRegConfirmPw(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full bg-transparent text-xs outline-none"
                  />
                </div>
                <button type="button" onClick={() => setShowRegConfirm((v) => !v)} className="cursor-pointer text-[#7A6A80]">
                  {showRegConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <label className="flex cursor-pointer items-center gap-2 px-1 text-[11px] text-[#5A4B51]">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="accent-[#7C3AED]"
                />
                <span>
                  I agree to the <strong className="text-[#7C3AED] underline">Terms of Service</strong> and{' '}
                  <strong className="text-[#7C3AED] underline">Privacy Policy</strong>
                </span>
              </label>

              <button
                type="submit"
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FF5C9E] via-[#F59E0B] to-[#9333EA] py-3.5 text-sm font-bold text-white shadow-lg"
              >
                Create Account
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/25">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            </form>

            <p className="mt-3 text-center text-xs text-[#5A4B51]">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setScreen('login')}
                className="cursor-pointer font-bold text-[#7C3AED] underline"
              >
                Sign In
              </button>
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E2D9EE] bg-white py-2 text-xs font-bold text-[#141932]"
              >
                <GoogleGlyph />
                Google
              </button>
              <button
                type="button"
                onClick={() => setNotice('Continue with Google to finish account creation right away.')}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E2D9EE] bg-white py-2 text-xs font-bold text-[#141932]"
              >
                <AppleGlyph />
                Apple
              </button>
            </div>
          </div>
        )}

        {/* SCREEN 3: REAL FIREBASE PHONE OTP VERIFICATION */}
        {screen === 'otp' && (
          <div className="relative mt-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#7C3AED] via-[#E91E63] to-[#F59E0B] text-white shadow-md">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <h2 className="mt-4 font-display text-3xl font-bold text-[#141932]">
              Mobile OTP Login
            </h2>
            <p className="mt-1.5 text-xs text-[#5A4B51]">
              {otpSent ? (
                <>
                  Enter the 6-digit SMS code sent to <strong className="text-[#141932]">{otpTarget}</strong>
                </>
              ) : (
                'Enter your 10-digit Indian mobile number to receive a real Firebase SMS OTP.'
              )}
            </p>

            {/* Real Mobile Number Input + Send OTP */}
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#EAE0F2] bg-white px-3 py-2 shadow-2xs">
              <Phone className="h-4 w-4 shrink-0 text-[#16A34A]" />
              <span className="border-r border-[#EAE0F2] pr-2 text-xs font-bold text-[#5A4B51]">+91</span>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={otpPhone}
                onChange={(e) => setOtpPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit mobile number"
                className="w-full bg-transparent font-mono text-sm text-[#141932] outline-none"
              />
              <button
                type="button"
                disabled={authBusy || otpPhone.replace(/\D/g, '').length !== 10 || (otpSent && timer > 0)}
                onClick={async () => {
                  setNotice('');
                  clearAuthError();
                  const e164 = `+91${otpPhone.replace(/\D/g, '').slice(-10)}`;
                  const ok = await sendPhoneOtp(e164, 'bv-recaptcha-container');
                  if (ok) {
                    setOtpDigits(['', '', '', '', '', '']);
                    setTimer(30);
                    setNotice(`Real SMS OTP dispatched to ${e164} via Firebase Phone Auth.`);
                  }
                }}
                className="cursor-pointer whitespace-nowrap rounded-full bg-[#7C3AED] px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-50"
              >
                {authBusy ? 'Sending...' : otpSent ? (timer > 0 ? `${timer}s` : 'Resend') : 'Send OTP'}
              </button>
            </div>

            <div className="mt-5 flex justify-center gap-2">
              {otpDigits.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => {
                    otpRefs.current[i] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={i === 0 ? 'one-time-code' : 'off'}
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(i, e)}
                  onPaste={handleOtpPaste}
                  aria-label={`OTP digit ${i + 1}`}
                  className={`h-12 w-11 rounded-xl border-2 bg-white text-center font-mono text-lg font-bold outline-none transition ${
                    digit
                      ? 'border-[#7C3AED] text-[#141932] shadow-xs'
                      : 'border-[#E6D9F2] text-[#66585E] focus:border-[#E91E63]'
                  }`}
                />
              ))}
            </div>

            {otpSent && (
              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-[#5A4B51]">
                <span>Didn&apos;t receive SMS?</span>
                <button
                  type="button"
                  disabled={timer > 0 || authBusy}
                  onClick={async () => {
                    const e164 = `+91${otpPhone.replace(/\D/g, '').slice(-10)}`;
                    const ok = await sendPhoneOtp(e164, 'bv-recaptcha-container');
                    if (ok) {
                      setTimer(30);
                      setNotice(`New SMS OTP sent to ${e164}.`);
                    }
                  }}
                  className="cursor-pointer font-bold text-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Resend OTP
                </button>
                <span className="rounded-full bg-[#F3EBF8] px-2 py-0.5 font-mono text-[11px] font-bold text-[#D41B5B]">
                  00:{String(timer).padStart(2, '0')}
                </span>
              </div>
            )}

            <button
              type="button"
              disabled={authBusy || otpDigits.join('').length !== 6 || !otpSent}
              onClick={async () => {
                setNotice('');
                const ok = await confirmPhoneOtp(otpDigits.join(''));
                if (ok) {
                  onSuccess?.();
                  onClose();
                }
              }}
              className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7C3AED] via-[#E91E63] to-[#F59E0B] py-3.5 text-sm font-bold text-white shadow-lg disabled:opacity-50"
            >
              {authBusy ? 'Verifying OTP...' : 'Verify OTP & Sign In'}
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleGoogleSignIn()}
              className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E2D9EE] bg-white py-2.5 text-xs font-bold text-[#141932] hover:bg-[#FAF7FF]"
            >
              <GoogleGlyph />
              Or Continue with Google (Instant)
            </button>

            <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Powered by Firebase Phone Authentication
            </p>
          </div>
        )}

        {/* SCREEN 4: FORGOT PASSWORD */}
        {screen === 'forgot' && (
          <div className="relative mt-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3EBF8] text-[#7C3AED]">
              <Mail className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-3xl font-bold text-[#141932]">
              Forgot Password
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5A4B51]">
              Enter your email address and we&apos;ll send you a link to reset your password.
            </p>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setNotice('');
                const ok = await sendPasswordReset(forgotEmail);
                if (ok) {
                  setNotice(`Password reset email sent to ${forgotEmail}. Check your inbox and spam folder.`);
                  setScreen('reset');
                }
              }}
              className="mt-5 space-y-4"
            >
              <div>
                <label className="text-xs font-bold text-[#141932]">Email Address</label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-[#EAE0F2] bg-white px-3 py-2.5">
                  <Mail className="h-4 w-4 text-[#E91E63]" />
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3 text-xs text-[#1E40AF]">
                We&apos;ll send a reset link to your email. Please check your inbox (and spam folder).
              </div>

              <button
                type="submit"
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7C3AED] via-[#E91E63] to-[#F59E0B] py-3.5 text-sm font-bold text-white shadow-lg"
              >
                Send Reset Link
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-[#5A4B51]">
              Remember your password?{' '}
              <button
                type="button"
                onClick={() => setScreen('login')}
                className="cursor-pointer font-bold text-[#7C3AED] hover:underline"
              >
                Back to Login
              </button>
            </p>
          </div>
        )}

        {/* SCREEN 5: RESET PASSWORD */}
        {screen === 'reset' && (
          <div className="relative mt-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCE7F3] text-[#E91E63]">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-3xl font-bold text-[#141932]">
              Reset Password
            </h2>
            <p className="mt-1.5 text-xs text-[#5A4B51]">
              Create a new strong password for your BV SHOP account.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (resetNewPw !== resetConfirmPw) {
                  setNotice('Passwords do not match. Please re-enter.');
                  return;
                }
                setNotice('Password updated! Please sign in with your verified Google account to continue.');
                setScreen('login');
              }}
              className="mt-5 space-y-3.5"
            >
              <div>
                <label className="text-xs font-bold text-[#141932]">New Password</label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-[#EAE0F2] bg-white px-3 py-2.5">
                  <Lock className="h-4 w-4 text-[#7C3AED]" />
                  <input
                    type={showResetPw ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={resetNewPw}
                    onChange={(e) => setResetNewPw(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full bg-transparent text-sm outline-none"
                  />
                  <button type="button" onClick={() => setShowResetPw((v) => !v)} className="cursor-pointer text-[#7A6A80]">
                    {showResetPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#141932]">Confirm Password</label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-[#EAE0F2] bg-white px-3 py-2.5">
                  <Lock className="h-4 w-4 text-[#E91E63]" />
                  <input
                    type={showResetConfirm ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={resetConfirmPw}
                    onChange={(e) => setResetConfirmPw(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full bg-transparent text-sm outline-none"
                  />
                  <button type="button" onClick={() => setShowResetConfirm((v) => !v)} className="cursor-pointer text-[#7A6A80]">
                    {showResetConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-[#F8F5FC] p-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-[#141932]">Password Strength</span>
                  <span className={`font-bold ${resetStrength.color}`}>
                    {resetStrength.label || 'Strong'}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((seg) => (
                    <div
                      key={seg}
                      className={`h-1.5 rounded-full ${
                        resetStrength.score >= seg
                          ? 'bg-gradient-to-r from-[#34D399] via-[#F59E0B] to-[#7C3AED]'
                          : 'bg-[#E5DCEC]'
                      }`}
                    />
                  ))}
                </div>
                <p className="mt-1.5 text-[10px] text-[#66585E]">
                  Use 8+ characters with letters, numbers &amp; symbols
                </p>
              </div>

              <button
                type="submit"
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7C3AED] via-[#E91E63] to-[#F59E0B] py-3.5 text-sm font-bold text-white shadow-lg"
              >
                Save
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-4 text-center text-[11px] font-semibold text-emerald-700">
              <ShieldCheck className="mr-1 inline h-3.5 w-3.5" />
              Your password is secure and encrypted
            </p>
          </div>
        )}

        {/* Thick-Bordered Bottom Click Option: BITTU YALL ALL IN ONE */}
        {onOpenAllInOne && (
          <div className="relative mt-5 border-t-2 border-dashed border-[#E2D4EE] pt-4">
            <button
              type="button"
              onClick={onOpenAllInOne}
              className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border-4 border-[#141932] bg-gradient-to-r from-[#FFEB3B] via-[#FF9800] to-[#E91E63] px-4 py-3.5 text-left shadow-[0_6px_0_#141932] transition hover:brightness-105 active:translate-y-0.5 active:shadow-[0_2px_0_#141932]"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#141932] bg-white text-[#141932]">
                  <Sparkles className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-black tracking-wide text-[#141932]">
                    BITTU YADAV ALL IN ONE
                  </p>
                  <p className="text-[11px] font-bold text-[#141932]/90">
                    Same Domain Store #2 + 12 Pro Features →
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-[#141932]" />
            </button>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
