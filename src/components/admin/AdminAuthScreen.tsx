import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronRight,
  Crown,
  Eye,
  EyeOff,
  Fingerprint,
  LayoutGrid,
  Lock,
  Mail,
  Shield,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { BOOTSTRAP_ADMIN_EMAIL } from '../../lib/firebase';
import { ORIGINAL_ASSETS } from '../../lib/originalAssets';

interface AdminAuthScreenProps {
  currentUserEmail?: string | null;
  onGoogleAuth: () => void;
  onEnterPreview?: () => void;
  onOpenAllInOne?: () => void;
  onReturnStore: () => void;
}

type AdminRoleChoice = 'Super Admin' | 'Staff';
type AdminAuthMode = 'login' | 'register';

const STAFF_ROLES = [
  'Super Admin',
  'Operations Manager',
  'Order Fulfillment Staff',
  'Catalog & Seller Reviewer',
  'Support Executive',
];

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

export function AdminAuthScreen({
  currentUserEmail,
  onEnterPreview,
  onOpenAllInOne,
  onReturnStore,
}: AdminAuthScreenProps) {
  const {
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    sendVerificationEmail,
    reloadUserAuth,
    signOutUser,
    emailVerified,
    authBusy,
    authError,
  } = useAuth();

  const [mode, setMode] = useState<AdminAuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(currentUserEmail || 'bittukumarparewa91029@gmail.com');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [roleTab, setRoleTab] = useState<AdminRoleChoice>('Super Admin');
  const [selectedRole, setSelectedRole] = useState('Super Admin');
  const [inlineMsg, setInlineMsg] = useState('');
  const [twoFaPrompt, setTwoFaPrompt] = useState(false);

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const handleDirectGoogle = async () => {
    setInlineMsg('');
    await signInWithGoogle();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInlineMsg('');

    if (mode === 'register') {
      if (!fullName.trim()) {
        setInlineMsg('Please enter your full name.');
        return;
      }
      if (password && password !== confirmPw) {
        setInlineMsg('Password and Confirm Password do not match.');
        return;
      }
      if (password.length >= 6) {
        const ok = await registerWithEmail(fullName, email, password);
        if (ok) {
          setInlineMsg('Account registered! Verification link sent to your email. Verify your email (or use Google Sign-In) to unlock Admin access.');
          return;
        }
        return;
      }
      setInlineMsg('Password must be at least 6 characters, or click "Register Instantly with Google".');
      return;
    }

    if (!isEmailValid) {
      setInlineMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setInlineMsg('Enter your password (6+ characters) to sign in with Email, or click "Continue with Google".');
      return;
    }
    await signInWithEmail(email, password);
  };

  const errorBannerText = inlineMsg || authError;
  const isProviderDisabled = Boolean(
    authError && (authError.toLowerCase().includes('not enabled') || authError.includes('operation-not-allowed'))
  );
  const isSignedInAsBootstrapUnverified =
    Boolean(currentUserEmail) &&
    (currentUserEmail || '').toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() &&
    !emailVerified;

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#060812] px-4 py-8 text-white">
      {/* Rainbow aurora waves matching WA2155 */}
      <div className="pointer-events-none absolute -top-28 -left-24 h-96 w-96 rounded-full bg-gradient-to-br from-[#3B82F6]/25 via-[#8B5CF6]/20 to-transparent blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-12 h-80 w-[36rem] rounded-full bg-gradient-to-r from-[#E91E63]/22 via-[#F59E0B]/18 to-[#10B981]/18 blur-3xl" />
      <div className="pointer-events-none absolute top-1/4 -right-24 h-96 w-96 rounded-full bg-gradient-to-bl from-[#F59E0B]/15 via-[#A855F7]/20 to-transparent blur-3xl" />

      {/* Main Split Glass Card */}
      <div className="relative grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-[1.75rem] border border-white/12 bg-[#0D1120]/90 shadow-[0_30px_90px_rgba(0,0,0,0.65)] backdrop-blur-xl lg:grid-cols-12">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#38BDF8] via-[#A855F7] via-50% to-[#F59E0B]" />

        {/* Left Column — Brand & Executive Preview */}
        <div className="flex flex-col justify-between border-b border-white/10 bg-gradient-to-b from-[#12172B]/80 to-[#0B0E1B]/95 p-7 sm:p-9 lg:col-span-5 lg:border-r lg:border-b-0">
          <div>
            <img
              src={ORIGINAL_ASSETS.logoAdminHex}
              alt="BV Shop Admin Panel"
              className="h-12 w-auto rounded-lg object-contain mix-blend-lighten"
            />

            <h1 className="mt-7 font-display text-4xl font-bold leading-tight text-white">
              Welcome Back,
              <span className="block bg-gradient-to-r from-[#38BDF8] via-[#A855F7] to-[#EC4899] bg-clip-text text-transparent">
                {roleTab === 'Staff' ? 'Staff.' : 'Admin.'}
              </span>
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Sign in or register as Staff/Admin to manage your store, track orders, and grow BV SHOP — all in one secure place.
            </p>

            <div className="mt-6 space-y-4">
              {[
                {
                  title: 'Store Dashboard',
                  desc: 'Real-time sales & inventory control',
                  icon: LayoutGrid,
                  style: 'bg-[#1D2445] text-[#60A5FA]',
                },
                {
                  title: 'Secure Access',
                  desc: 'Protected admin environment',
                  icon: ShieldCheck,
                  style: 'bg-[#0F2A26] text-[#34D399]',
                },
                {
                  title: 'Order Management',
                  desc: 'Fast, centralized operations',
                  icon: BarChart3,
                  style: 'bg-[#2C1F1E] text-[#FB923C]',
                },
              ].map((feat) => {
                const Icon = feat.icon;
                return (
                  <div key={feat.title} className="flex items-center gap-3.5">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 ${feat.style}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{feat.title}</p>
                      <p className="text-xs text-slate-400">{feat.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 shadow-xl">
              <img
                src={ORIGINAL_ASSETS.adminDashboardPreview}
                alt="BV Shop Admin Revenue & Recent Orders"
                className="h-auto w-full object-cover"
              />
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3 pt-2">
            <span className="text-xs text-slate-400">
              Trusted by <strong className="text-white">BV SHOP Team</strong>
            </span>
            <div className="flex -space-x-2">
              <img
                src={ORIGINAL_ASSETS.sellerProfileBittu}
                alt="Team Admin"
                className="h-7 w-7 rounded-full border-2 border-[#0D1120] object-cover object-top"
              />
              <img
                src={ORIGINAL_ASSETS.iconPink}
                alt="Team Seller"
                className="h-7 w-7 rounded-full border-2 border-[#0D1120] object-cover"
              />
              <img
                src={ORIGINAL_ASSETS.iconDark}
                alt="Team Ops"
                className="h-7 w-7 rounded-full border-2 border-[#0D1120] object-cover"
              />
            </div>
          </div>
        </div>

        {/* Right Column — Dark Rainbow Admin/Staff Login + Register */}
        <div className="relative flex flex-col justify-between p-7 sm:p-10 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={onReturnStore}
                className="cursor-pointer text-xs font-semibold text-slate-400 hover:text-white"
              >
                ← Back to Storefront
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                <Lock className="h-3 w-3" />
                Secure Admin Access
              </span>
            </div>

            {/* Mode Switcher: Admin Login / Register Staff & Admin */}
            <div className="mt-5 grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-[#13172B] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setInlineMsg('');
                }}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-[#2563EB] to-[#9333EA] text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setInlineMsg('');
                }}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition ${
                  mode === 'register'
                    ? 'bg-gradient-to-r from-[#2563EB] to-[#9333EA] text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserPlus className="h-4 w-4" />
                Register Staff / Admin
              </button>
            </div>

            <h2 className="mt-5 font-display text-3xl font-bold text-white">
              {mode === 'login'
                ? `Welcome Back ${roleTab === 'Staff' ? 'Staff' : 'Admin'}`
                : 'Register Admin / Staff'}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {mode === 'login'
                ? 'One tap with your authorized Google account unlocks your dashboard immediately.'
                : 'Create a staff/admin profile. Authorized Super Admin email unlocks instantly.'}
            </p>

            {/* Primary Instant Google Auth Button (ZERO provider error!) */}
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleDirectGoogle()}
              className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-white py-3.5 text-sm font-bold text-[#0D1120] shadow-lg transition hover:bg-slate-100 disabled:opacity-60"
            >
              <GoogleGlyph />
              {authBusy
                ? 'Signing in...'
                : mode === 'register'
                ? 'Register Instantly with Google'
                : 'Continue with Google (Recommended)'}
            </button>

            <div className="my-4 flex items-center gap-3 text-[11px] text-slate-500">
              <div className="h-px flex-1 bg-white/10" />
              <span>or use email &amp; password</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            {currentUserEmail && isSignedInAsBootstrapUnverified && (
              <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/12 px-3.5 py-3 text-xs text-amber-100">
                <p>
                  Signed in as <strong>{currentUserEmail}</strong>, but this email is <strong>not verified yet</strong>. Admin security rules require a verified email.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={async () => {
                      const ok = await sendVerificationEmail();
                      if (ok) setInlineMsg('Verification email sent! Open the link in your inbox, then tap "I\'ve Verified — Refresh".');
                    }}
                    className="cursor-pointer rounded-full bg-amber-400 px-3 py-1 text-[11px] font-bold text-[#0D1120] hover:bg-amber-300 disabled:opacity-60"
                  >
                    Send Verification Email
                  </button>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={async () => {
                      const verified = await reloadUserAuth();
                      if (!verified) setInlineMsg('Email is still unverified. Click the link in your inbox first, or use "Continue with Google".');
                    }}
                    className="cursor-pointer rounded-full border border-amber-300/60 px-3 py-1 text-[11px] font-bold text-amber-100 hover:bg-amber-500/20 disabled:opacity-60"
                  >
                    I&apos;ve Verified — Refresh
                  </button>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void signOutUser()}
                    className="cursor-pointer rounded-full border border-white/25 px-3 py-1 text-[11px] font-semibold text-white hover:bg-white/10"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            )}

            {currentUserEmail && !isSignedInAsBootstrapUnverified && (
              <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                <p>
                  Signed in as <strong>{currentUserEmail}</strong>. Switch to your authorized Super Admin Google account (<strong>{BOOTSTRAP_ADMIN_EMAIL}</strong>) to unlock full platform controls.
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void handleDirectGoogle()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#0D1120]"
                  >
                    <GoogleGlyph />
                    Switch Google Account
                  </button>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void signOutUser()}
                    className="cursor-pointer rounded-full border border-white/25 px-3 py-1 text-[11px] font-semibold text-white hover:bg-white/10"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            )}

            {errorBannerText && (
              <div className="mb-4 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3.5 py-3 text-xs text-rose-200">
                <p>{errorBannerText}</p>
                {isProviderDisabled && (
                  <button
                    type="button"
                    onClick={() => void handleDirectGoogle()}
                    className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold text-[#0D1120]"
                  >
                    <GoogleGlyph />
                    Sign In with Google Now
                  </button>
                )}
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
              {mode === 'register' && (
                <div>
                  <label className="text-xs font-semibold text-slate-200">Full Name</label>
                  <div className="mt-1.5 flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#151A2E] px-3.5 py-2.5">
                    <UserIcon className="h-4 w-4 text-slate-400" />
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Bittu Kumar"
                      className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-slate-200">Email Address</label>
                <div className="mt-1.5 flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#151A2E] px-3.5 py-2.5">
                  <Mail className="h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="bittukumarparewa91029@gmail.com"
                    className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                  />
                  {isEmailValid && <Check className="h-4 w-4 text-emerald-400" />}
                </div>
              </div>

              <div className={mode === 'register' ? 'grid grid-cols-1 gap-3 sm:grid-cols-2' : ''}>
                <div>
                  <label className="text-xs font-semibold text-slate-200">Password</label>
                  <div className="mt-1.5 flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#151A2E] px-3.5 py-2.5">
                    <Lock className="h-4 w-4 text-slate-400" />
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'register' ? 'Create password' : 'Enter password'}
                      className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      className="cursor-pointer text-slate-400 hover:text-white"
                      aria-label="Toggle password visibility"
                    >
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {mode === 'register' && (
                  <div>
                    <label className="text-xs font-semibold text-slate-200">Confirm Password</label>
                    <div className="mt-1.5 flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#151A2E] px-3.5 py-2.5">
                      <Lock className="h-4 w-4 text-slate-400" />
                      <input
                        type={showPw ? 'text' : 'password'}
                        value={confirmPw}
                        onChange={(e) => setConfirmPw(e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              {mode === 'login' && (
                <div className="flex items-center justify-between text-xs">
                  <label className="flex cursor-pointer items-center gap-2 text-slate-300">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 accent-[#6366F1]"
                    />
                    Remember Me
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleDirectGoogle()}
                    className="cursor-pointer font-semibold text-[#60A5FA] hover:underline"
                  >
                    Use Google Sign-In
                  </button>
                </div>
              )}

              {/* Role Select Rainbow Dropdown */}
              <div>
                <label className="text-xs font-semibold text-slate-200">Role Select</label>
                <div className="mt-1.5 rounded-xl bg-gradient-to-r from-[#3B82F6] via-[#A855F7] to-[#F59E0B] p-[1.5px]">
                  <div className="flex items-center gap-2.5 rounded-[10.5px] bg-[#13172B] px-3.5 py-2.5">
                    <Shield className="h-4 w-4 text-[#A78BFA]" />
                    <select
                      value={selectedRole}
                      onChange={(e) => {
                        setSelectedRole(e.target.value);
                        setRoleTab(e.target.value === 'Super Admin' ? 'Super Admin' : 'Staff');
                      }}
                      className="w-full cursor-pointer bg-[#13172B] text-sm font-semibold text-white outline-none"
                    >
                      {STAFF_ROLES.map((r) => (
                        <option key={r} value={r} className="bg-[#13172B] text-white">
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Super Admin vs Staff Toggle Pills */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setRoleTab('Super Admin');
                    setSelectedRole('Super Admin');
                  }}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition ${
                    roleTab === 'Super Admin'
                      ? 'border-[#818CF8]/70 bg-gradient-to-r from-[#2563EB]/35 to-[#9333EA]/35 text-white shadow-sm'
                      : 'border-white/12 bg-[#13172B] text-slate-400 hover:text-white'
                  }`}
                >
                  <Crown className="h-4 w-4 text-[#60A5FA]" />
                  Super Admin
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRoleTab('Staff');
                    setSelectedRole('Operations Manager');
                  }}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition ${
                    roleTab === 'Staff'
                      ? 'border-[#818CF8]/70 bg-gradient-to-r from-[#2563EB]/35 to-[#9333EA]/35 text-white shadow-sm'
                      : 'border-white/12 bg-[#13172B] text-slate-400 hover:text-white'
                  }`}
                >
                  <UserIcon className="h-4 w-4 text-slate-300" />
                  Staff
                </button>
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#38BDF8] via-[#A855F7] to-[#FB923C] py-3.5 text-sm font-bold text-white shadow-lg transition hover:opacity-95 disabled:opacity-60"
              >
                {authBusy
                  ? 'Processing...'
                  : mode === 'register'
                  ? `Register as ${selectedRole}`
                  : currentUserEmail
                  ? 'Switch to Authorized Account'
                  : 'Sign In to Dashboard'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Sign in with 2FA */}
            <button
              type="button"
              onClick={() => {
                setTwoFaPrompt(true);
                void handleDirectGoogle();
              }}
              className="mt-4 flex w-full cursor-pointer items-center justify-between rounded-xl border border-white/12 bg-[#13172B] px-4 py-3 text-left transition hover:border-[#A855F7]/60"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#201A3B] text-[#A78BFA]">
                  <Fingerprint className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">Sign in with 2FA</p>
                  <p className="text-[11px] text-slate-400">
                    {twoFaPrompt ? 'Opening Google 2-Step Verification...' : 'Two-Factor Authentication'}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </button>

            <p className="mt-3 text-center text-xs text-slate-400">
              {mode === 'login' ? (
                <>
                  New staff or admin?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setInlineMsg('');
                    }}
                    className="cursor-pointer font-bold text-[#A78BFA] hover:underline"
                  >
                    Register Admin / Staff →
                  </button>
                </>
              ) : (
                <>
                  Already registered?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setInlineMsg('');
                    }}
                    className="cursor-pointer font-bold text-[#60A5FA] hover:underline"
                  >
                    Back to Admin Login
                  </button>
                </>
              )}
            </p>

            {onEnterPreview && (
              <button
                type="button"
                onClick={onEnterPreview}
                className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/15 py-3 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25"
              >
                <Eye className="h-4 w-4" />
                Enter Admin Preview Mode (Skip Login · Local Demo)
              </button>
            )}

            {onOpenAllInOne && (
              <button
                type="button"
                onClick={onOpenAllInOne}
                className="mt-4 flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border-4 border-[#FACC15] bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#E91E63] px-4 py-3.5 text-left text-white shadow-[0_6px_0_#FACC15] transition hover:brightness-110 active:translate-y-0.5 active:shadow-[0_2px_0_#FACC15]"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#FACC15] bg-white text-[#141932]">
                    <Sparkles className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-black tracking-wide text-[#FEF08A]">
                      BITTU YADAV ALL IN ONE
                    </p>
                    <p className="text-[11px] font-bold text-white/95">
                      Same Domain Store #2 + 12 Features · Admin • Seller • Customer →
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 shrink-0 text-[#FACC15]" />
              </button>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-4 border-t border-white/10 pt-4 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-slate-300" />
              256-bit SSL Encrypted
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Protected by BV SHOP Security
            </span>
          </div>
        </div>
      </div>

      <footer className="relative mt-5 flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-2 text-[11px] text-slate-500">
        <span>© 2025 BV SHOP Admin Panel. All rights reserved.</span>
        <div className="flex gap-4">
          <span>Privacy Policy</span>
          <span>Terms of Service</span>
        </div>
      </footer>
    </div>
  );
}
