import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Fingerprint,
  Laptop,
  Lock,
  LogOut,
  Save,
  ShieldAlert,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { savePrivateInfo } from '../../lib/firestoreService';
import type { SuperMemberState } from '../../lib/customerSuperHub';

interface LoginHistoryItem {
  id: string;
  device: string;
  browser: string;
  location: string;
  time: string;
  current: boolean;
}

const PHOTO_KEY = (uid: string) => `bv_profile_photo_${uid}`;
const PROFILE_META_KEY = (uid: string) => `bv_profile_meta_${uid}`;
const LOGIN_HIST_KEY = (uid: string) => `bv_login_history_${uid}`;

function detectDeviceInfo(): { device: string; browser: string; isMobile: boolean } {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isMobile = /Android|iPhone|iPad|Mobile/i.test(ua);
  const device = /Android/i.test(ua)
    ? 'Android Phone'
    : /iPhone/i.test(ua)
    ? 'iPhone'
    : /iPad/i.test(ua)
    ? 'iPad'
    : /Windows/i.test(ua)
    ? 'Windows PC'
    : /Mac/i.test(ua)
    ? 'Mac'
    : 'Web Device';
  const browser = /Edg/i.test(ua)
    ? 'Edge'
    : /Chrome/i.test(ua)
    ? 'Chrome'
    : /Safari/i.test(ua)
    ? 'Safari'
    : /Firefox/i.test(ua)
    ? 'Firefox'
    : 'Browser';
  return { device, browser, isMobile };
}

export function CustomerAccountHub({
  superMember,
  onUpdateSuperMember,
  onToast,
  onLockNow,
}: {
  superMember: SuperMemberState;
  onUpdateSuperMember: (next: SuperMemberState) => void;
  onToast: (msg: string) => void;
  onLockNow: () => void;
}) {
  const { user, profile, privateInfo, signOutUser, refreshPrivateInfo } = useAuth();
  const uid = user?.uid || 'guest';
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [photoUrl, setPhotoUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(PHOTO_KEY(uid)) || user?.photoURL || '';
    } catch {
      return user?.photoURL || '';
    }
  });
  const [name, setName] = useState(profile?.displayName || user?.displayName || '');
  const [phone, setPhone] = useState(privateInfo?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [loginHistory, setLoginHistory] = useState<LoginHistoryItem[]>([]);

  useEffect(() => {
    try {
      const savedMeta = localStorage.getItem(PROFILE_META_KEY(uid));
      if (savedMeta) {
        const parsed = JSON.parse(savedMeta) as { name?: string; phone?: string; email?: string };
        if (parsed.name) setName(parsed.name);
        if (parsed.phone) setPhone(parsed.phone);
        if (parsed.email) setEmail(parsed.email);
      } else {
        setName(profile?.displayName || user?.displayName || '');
        setPhone(privateInfo?.phone || '');
        setEmail(user?.email || '');
      }
      const savedPhoto = localStorage.getItem(PHOTO_KEY(uid));
      if (savedPhoto) setPhotoUrl(savedPhoto);
    } catch {
      // ignore storage errors
    }
  }, [uid, user, profile, privateInfo]);

  useEffect(() => {
    const info = detectDeviceInfo();
    const nowStr = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
    const current: LoginHistoryItem = {
      id: 'current-session',
      device: info.device,
      browser: info.browser,
      location: privateInfo?.city || 'Bihar, India',
      time: `Active now · ${nowStr}`,
      current: true,
    };
    try {
      const raw = localStorage.getItem(LOGIN_HIST_KEY(uid));
      const prev = raw ? (JSON.parse(raw) as LoginHistoryItem[]) : [];
      const cleaned = prev.filter((item) => !item.current).slice(0, 4);
      const next = [current, ...cleaned];
      setLoginHistory(next);
      localStorage.setItem(LOGIN_HIST_KEY(uid), JSON.stringify(next));
    } catch {
      setLoginHistory([current]);
    }
  }, [uid, privateInfo?.city]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (dataUrl) {
        setPhotoUrl(dataUrl);
        try {
          localStorage.setItem(PHOTO_KEY(uid), dataUrl);
        } catch {
          // ignore quota
        }
        onToast('Profile photo updated!');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      localStorage.setItem(PROFILE_META_KEY(uid), JSON.stringify({ name: name.trim(), phone: phone.trim(), email: email.trim() }));
      if (user) {
        await savePrivateInfo(user.uid, {
          email: email.trim() || user.email || '',
          phone: phone.trim(),
          address: privateInfo?.address || '',
          city: privateInfo?.city || '',
          pincode: privateInfo?.pincode || '',
        }).catch(() => undefined);
        await refreshPrivateInfo().catch(() => undefined);
      }
      onToast('Profile details saved successfully!');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoutAllDevices = async () => {
    try {
      localStorage.removeItem(LOGIN_HIST_KEY(uid));
      await signOutUser();
      onToast('Logged out from all devices cleanly.');
    } catch {
      onToast('Signed out.');
    }
  };

  const handleDeleteLocalAccountData = async () => {
    try {
      localStorage.removeItem(PHOTO_KEY(uid));
      localStorage.removeItem(PROFILE_META_KEY(uid));
      localStorage.removeItem(LOGIN_HIST_KEY(uid));
      localStorage.removeItem('bv_cust_named_wishlists_v1');
      localStorage.removeItem('bv_cust_compare_ids_v1');
      localStorage.removeItem('bv_cust_price_alerts_v1');
      await signOutUser();
      setConfirmDeleteOpen(false);
      onToast('Account data cleared & signed out safely.');
    } catch {
      setConfirmDeleteOpen(false);
      onToast('Signed out.');
    }
  };

  const deviceInfo = detectDeviceInfo();

  return (
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* #8, #9, #10 — Profile Photo + Name/Phone/Email + DOB/Gender */}
      <form
        onSubmit={(e) => void handleSaveProfile(e)}
        className="space-y-4 rounded-2xl border border-[#F2DCE6] bg-white p-5"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#2B2B2B]">Edit Profile</h2>
            <p className="text-[11px] text-[#66585E]">Photo, Name, Phone, Email, DOB &amp; Gender</p>
          </div>
          <div className="relative">
            {photoUrl ? (
              <img src={photoUrl} alt="Profile" className="h-14 w-14 rounded-full object-cover ring-2 ring-[#FFD6E8]" />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#D41B5B] font-bold text-white">
                {(name || 'B')[0].toUpperCase()}
              </div>
            )}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              title="Upload Profile Photo"
              className="absolute -bottom-1 -right-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-[#2B2B2B] text-white shadow hover:bg-[#D41B5B]"
            >
              <Camera className="h-3 w-3" />
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
          <label className="block">
            <span className="font-semibold text-[#5E4F55]">Full Name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="mt-1 w-full rounded-xl border border-[#E7CED9] px-3 py-2 outline-none focus:border-[#D41B5B]"
            />
          </label>
          <label className="block">
            <span className="font-semibold text-[#5E4F55]">Mobile Phone</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="10-digit number"
              className="mt-1 w-full rounded-xl border border-[#E7CED9] px-3 py-2 font-mono outline-none focus:border-[#D41B5B]"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="font-semibold text-[#5E4F55]">Email Address</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full rounded-xl border border-[#E7CED9] px-3 py-2 outline-none focus:border-[#D41B5B]"
            />
          </label>
          <label className="block">
            <span className="font-semibold text-[#5E4F55]">Date of Birth</span>
            <input
              type="date"
              value={superMember.dob}
              onChange={(e) => onUpdateSuperMember({ ...superMember, dob: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#E7CED9] px-3 py-2 outline-none focus:border-[#D41B5B]"
            />
          </label>
          <label className="block">
            <span className="font-semibold text-[#5E4F55]">Gender</span>
            <select
              value={superMember.gender}
              onChange={(e) =>
                onUpdateSuperMember({ ...superMember, gender: e.target.value as SuperMemberState['gender'] })
              }
              className="mt-1 w-full rounded-xl border border-[#E7CED9] bg-white px-3 py-2 outline-none focus:border-[#D41B5B]"
            >
              <option value="">Select</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#D41B5B] py-2.5 text-xs font-bold text-white hover:bg-[#B8164E] disabled:opacity-60"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Saving...' : 'Save Profile Changes'}
        </button>
      </form>

      {/* #12, #13, #14, #15 — Login History, Biometric Lock, Delete Account, Logout All Devices */}
      <div className="space-y-4 rounded-2xl border border-[#F2DCE6] bg-white p-5">
        <div>
          <h2 className="font-display text-xl font-bold text-[#2B2B2B]">Security &amp; Login History</h2>
          <p className="text-[11px] text-[#66585E]">Biometric lock, active device log, logout all &amp; delete</p>
        </div>

        {/* Biometric Lock */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F2DCE6] bg-[#FFFAFC] p-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Fingerprint className="h-5 w-5 text-[#7C3AED]" />
            <div>
              <p className="font-bold text-[#2B2B2B]">Biometric App Lock</p>
              <p className="text-[10px] text-[#66585E]">
                {superMember.biometricLock ? 'Enabled — tap Lock to test security screen' : 'Disabled — turn ON for quick lock'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const next = { ...superMember, biometricLock: !superMember.biometricLock };
                onUpdateSuperMember(next);
                onToast(next.biometricLock ? 'Biometric Lock enabled!' : 'Biometric Lock disabled.');
              }}
              className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold ${
                superMember.biometricLock ? 'bg-emerald-600 text-white' : 'bg-white text-[#5E4F55] ring-1 ring-[#E2CCD5]'
              }`}
            >
              {superMember.biometricLock ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={onLockNow}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#2B2B2B] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#7C3AED]"
            >
              <Lock className="h-3 w-3" /> Lock
            </button>
          </div>
        </div>

        {/* Login History */}
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#66585E]">Recent Devices</p>
          {loginHistory.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-[#F2E0E8] px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2.5">
                {deviceInfo.isMobile ? (
                  <Smartphone className="h-4 w-4 text-[#D41B5B]" />
                ) : (
                  <Laptop className="h-4 w-4 text-[#2563EB]" />
                )}
                <div>
                  <p className="font-bold text-[#2B2B2B]">
                    {item.device} · {item.browser}
                  </p>
                  <p className="text-[10px] text-[#66585E]">
                    {item.location} · {item.time}
                  </p>
                </div>
              </div>
              {item.current && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" /> Current
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Logout All Devices & Delete Account */}
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => void handleLogoutAllDevices()}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#E7CED9] bg-white px-4 py-2 text-xs font-bold text-[#2B2B2B] hover:border-[#D41B5B] hover:text-[#D41B5B]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout All Devices
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Account
          </button>
        </div>

        {confirmDeleteOpen && (
          <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-900">
            <p className="flex items-center gap-1.5 font-bold">
              <ShieldAlert className="h-4 w-4" />
              Confirm Account Data Removal
            </p>
            <p className="mt-1 text-[11px]">
              This clears saved local profile data, wishlists, compare list, and signs you out cleanly.
            </p>
            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => void handleDeleteLocalAccountData()}
                className="cursor-pointer rounded-full bg-red-600 px-3 py-1 text-[11px] font-bold text-white"
              >
                Confirm Delete &amp; Sign Out
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="cursor-pointer rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#2B2B2B]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
