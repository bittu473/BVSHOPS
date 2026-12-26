import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Gift,
  Lock,
  Moon,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  addWalletTransaction,
  clearCustomerCache,
  CUSTOMER_400_CATEGORIES,
  loadLoginHistory,
  saveCustomerSettings,
  saveGroceryList,
  saveRewardsState,
  saveWalletState,
  type CustomerRewardsState,
  type CustomerSettingsState,
  type CustomerWalletState,
  type FeatureCategoryGroup,
  type GroceryCheckItem,
} from '../../lib/customerHub';
import { formatINR } from '../../lib/firestoreService';

const SPIN_PRIZES = [
  { label: '₹25 Cashback', amount: 25, color: '#D41B5B' },
  { label: 'BVSHOP50', amount: 50, color: '#7C3AED' },
  { label: '₹15 Bonus', amount: 15, color: '#059669' },
  { label: '₹100 Jackpot', amount: 100, color: '#EA580C' },
  { label: '₹20 Points', amount: 20, color: '#2563EB' },
  { label: '₹40 Cashback', amount: 40, color: '#DB2777' },
];

/* ==================== 10. OFFERS / SCRATCH / SPIN / GIFT CARD / MEMBERSHIP ==================== */
export function OfferRewardsHub({
  rewards,
  setRewards,
  setWallet,
  settings,
  setSettings,
  onToast,
}: {
  rewards: CustomerRewardsState;
  setRewards: (r: CustomerRewardsState) => void;
  setWallet: (w: CustomerWalletState) => void;
  settings: CustomerSettingsState;
  setSettings: (s: CustomerSettingsState) => void;
  onToast: (msg: string) => void;
}) {
  const [spinning, setSpinning] = useState(false);
  const [giftCode, setGiftCode] = useState('');
  const [copiedRef, setCopiedRef] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const alreadySpun = rewards.lastSpinDate === today;

  const handleScratchReveal = () => {
    if (rewards.scratchRevealed) return;
    const nextW = addWalletTransaction('Scratch Card Cashback', 50, 'credit', 'Cashback');
    setWallet(nextW);
    const nextR = { ...rewards, scratchRevealed: true };
    setRewards(nextR);
    saveRewardsState(nextR);
    onToast('🎉 ₹50 Scratch Card Cashback added to your BV Wallet!');
  };

  const handleSpinWheel = () => {
    if (alreadySpun || spinning) return;
    setSpinning(true);
    window.setTimeout(() => {
      const pick = SPIN_PRIZES[Math.floor(Math.random() * SPIN_PRIZES.length)];
      const nextW = addWalletTransaction(`Spin & Win: ${pick.label}`, pick.amount, 'credit', 'Reward');
      setWallet(nextW);
      const nextR: CustomerRewardsState = {
        ...rewards,
        lastSpinDate: today,
        lastSpinResult: `${pick.label} (+₹${pick.amount} credited)`,
      };
      setRewards(nextR);
      saveRewardsState(nextR);
      setSpinning(false);
      onToast(`🎡 You won ${pick.label}! ₹${pick.amount} added to Wallet.`);
    }, 1100);
  };

  const handleClaimGiftCard = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = giftCode.trim().toUpperCase();
    if (!clean) return;
    if (rewards.claimedGiftCards.includes(clean)) {
      onToast('This gift card code is already redeemed.');
      return;
    }
    const validBonus = clean === 'BVGIFT100' || clean === 'BITTUGIFT' ? 100 : 50;
    const nextW = addWalletTransaction(`Gift Card (${clean})`, validBonus, 'credit', 'Gift Card');
    setWallet(nextW);
    const nextR = { ...rewards, claimedGiftCards: [clean, ...rewards.claimedGiftCards] };
    setRewards(nextR);
    saveRewardsState(nextR);
    setGiftCode('');
    onToast(`🎁 Gift Card redeemed! ₹${validBonus} added to your Wallet.`);
  };

  const handleShareReferral = () => {
    const msg =
      'Shop on BV SHOP (Parewa, Motihari)! Use my code BVSHOP50 for FLAT ₹50 OFF or BITTU100 for FLAT ₹100 OFF.';
    navigator.clipboard?.writeText(msg).catch(() => undefined);
    setCopiedRef(true);
    window.setTimeout(() => setCopiedRef(false), 1800);
    onToast('Referral message copied! Share it on WhatsApp.');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {/* Scratch Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#F2DCE6] bg-white p-5">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D41B5B]">
              <Sparkles className="h-4 w-4" />
              Daily Scratch Card
            </p>
            <h3 className="mt-1 font-display text-xl font-bold text-[#2B2B2B]">
              Scratch &amp; Win Cashback
            </h3>
          </div>
          <button
            type="button"
            onClick={handleScratchReveal}
            className={`mt-4 w-full cursor-pointer rounded-xl border-2 border-dashed p-5 text-center transition-all ${
              rewards.scratchRevealed
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-[#D41B5B] bg-gradient-to-br from-[#FF4D8D] to-[#7C3AED] text-white hover:scale-[1.02]'
            }`}
          >
            {rewards.scratchRevealed ? (
              <div>
                <p className="text-sm font-bold">Unlocked!</p>
                <p className="mt-1 text-xs">{rewards.scratchRewardText}</p>
              </div>
            ) : (
              <div>
                <p className="text-sm font-bold">TAP TO SCRATCH ✨</p>
                <p className="mt-1 text-[11px] opacity-90">Guaranteed ₹50 Wallet Cashback</p>
              </div>
            )}
          </button>
        </div>

        {/* Spin & Win */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#F2DCE6] bg-white p-5">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-700">
              <Gift className="h-4 w-4" />
              Spin &amp; Win Wheel
            </p>
            <h3 className="mt-1 font-display text-xl font-bold text-[#2B2B2B]">
              Win up to ₹100 Daily
            </h3>
          </div>
          <div className="mt-4 text-center">
            <div
              className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#FFD6E8] bg-gradient-to-tr from-[#D41B5B] via-[#F59E0B] to-[#7C3AED] text-2xl text-white shadow-md ${
                spinning ? 'animate-spin' : ''
              }`}
            >
              🎡
            </div>
            {rewards.lastSpinResult && (
              <p className="mt-2 text-xs font-semibold text-emerald-700">{rewards.lastSpinResult}</p>
            )}
            <button
              type="button"
              disabled={alreadySpun || spinning}
              onClick={handleSpinWheel}
              className="mt-3 w-full cursor-pointer rounded-full bg-[#2B2B2B] py-2 text-xs font-bold text-white hover:bg-[#D41B5B] disabled:opacity-50"
            >
              {spinning ? 'Spinning...' : alreadySpun ? 'Come Back Tomorrow' : 'Spin Now'}
            </button>
          </div>
        </div>

        {/* Refer BVSHOP50 & Birthday / First Order */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#F2DCE6] bg-gradient-to-br from-[#FFF0F6] to-white p-5">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
              <Share2 className="h-4 w-4" />
              Refer &amp; Earn · BVSHOP50
            </p>
            <h3 className="mt-1 font-display text-xl font-bold text-[#2B2B2B]">
              Invite Friends, Get ₹50
            </h3>
            <p className="mt-1 text-xs text-[#5E4F55]">
              First Order 20% OFF + Birthday Offer active for <strong>{settings.birthdayMonth}</strong>.
            </p>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={handleShareReferral}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#D41B5B] py-2 text-xs font-bold text-white"
            >
              {copiedRef ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedRef ? 'Copied!' : 'Copy Code'}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                'Shop on BV SHOP! Use BVSHOP50 for FLAT ₹50 OFF or BITTU100 for FLAT ₹100 OFF.'
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex cursor-pointer items-center justify-center rounded-full bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white"
            >
              WhatsApp
            </a>
          </div>
        </div>
      </div>

      {/* Gift Card & BV Membership */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <form onSubmit={handleClaimGiftCard} className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#2B2B2B]">
            <Gift className="h-4 w-4 text-[#D41B5B]" />
            Redeem BV Gift Card
          </h3>
          <p className="mt-0.5 text-xs text-[#66585E]">Try <code>BVGIFT100</code> to credit ₹100 into your BV Wallet.</p>
          <div className="mt-3 flex gap-2">
            <input
              value={giftCode}
              onChange={(e) => setGiftCode(e.target.value.toUpperCase())}
              placeholder="Enter Gift Card Code"
              className="flex-1 rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-xs uppercase outline-none focus:border-[#D41B5B]"
            />
            <button type="submit" className="cursor-pointer rounded-xl bg-[#D41B5B] px-4 py-2 text-xs font-bold text-white">
              Redeem
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-gradient-to-r from-[#2B2118] to-[#4A3224] p-5 text-white">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Crown className="h-4 w-4" />
              BV VIP Membership
            </p>
            <p className="mt-1 text-sm font-bold">
              {settings.membershipActive ? 'Active — Free Express Delivery!' : 'Unlock Free Same-Day + 5% Cashback'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = { ...settings, membershipActive: !settings.membershipActive };
              setSettings(next);
              saveCustomerSettings(next);
              onToast(
                next.membershipActive
                  ? '👑 BV VIP Membership activated!'
                  : 'BV VIP Membership paused.'
              );
            }}
            className="cursor-pointer rounded-full bg-amber-400 px-4 py-2 text-xs font-bold text-[#2B2118] hover:bg-amber-300"
          >
            {settings.membershipActive ? 'Active ✓' : 'Activate Free Trial'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==================== 18. WALLET, BUDGET & SAVINGS ==================== */
export function WalletHubSection({
  wallet,
  setWallet,
  totalOrderSavings,
  onToast,
}: {
  wallet: CustomerWalletState;
  setWallet: (w: CustomerWalletState) => void;
  totalOrderSavings: number;
  onToast: (msg: string) => void;
}) {
  const [customAmt, setCustomAmt] = useState('500');
  const monthlySpent = wallet.transactions
    .filter((t) => t.type === 'debit')
    .reduce((s, t) => s + t.amount, 0);
  const budgetPct = Math.min(100, Math.round((monthlySpent / Math.max(1, wallet.monthlyBudget)) * 100));

  const handleAddMoney = (amount: number) => {
    if (!Number.isFinite(amount) || amount < 10) return;
    const next = addWalletTransaction(`Added Money to BV Wallet`, amount, 'credit', 'Add Money');
    setWallet(next);
    onToast(`₹${amount} added to your BV Wallet!`);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
      <div className="space-y-4 lg:col-span-2">
        <div className="rounded-2xl bg-gradient-to-br from-[#D41B5B] via-[#E91E63] to-[#7C3AED] p-6 text-white shadow-md">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-pink-100">
            <Wallet className="h-4 w-4" />
            BV Shop Wallet Balance
          </p>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums">
            {formatINR(wallet.balance)}
          </p>
          <p className="mt-1 text-xs text-pink-100">
            Total Savings &amp; Cashback: <strong>{formatINR(totalOrderSavings + 250)}</strong>
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {[100, 500, 1000].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => handleAddMoney(amt)}
                className="cursor-pointer rounded-full bg-white/20 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/30"
              >
                +₹{amt}
              </button>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <input
              type="number"
              min={10}
              value={customAmt}
              onChange={(e) => setCustomAmt(e.target.value)}
              className="w-28 rounded-xl bg-white/95 px-3 py-1.5 font-mono text-xs font-bold text-[#2B2B2B] outline-none"
            />
            <button
              type="button"
              onClick={() => handleAddMoney(Number(customAmt))}
              className="cursor-pointer rounded-xl bg-[#17121A] px-4 py-1.5 text-xs font-bold text-white hover:bg-black"
            >
              Add Money
            </button>
          </div>
        </div>

        {/* Monthly Budget Set */}
        <div className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>Monthly Spend Budget</span>
            <span className="font-mono text-[#D41B5B]">{formatINR(monthlySpent)} / {formatINR(wallet.monthlyBudget)}</span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#F7E8EF]">
            <div className="h-full rounded-full bg-gradient-to-r from-[#D41B5B] to-[#7C3AED]" style={{ width: `${budgetPct}%` }} />
          </div>
          <input
            type="range"
            min={500}
            max={20000}
            step={500}
            value={wallet.monthlyBudget}
            onChange={(e) => {
              const next = { ...wallet, monthlyBudget: Number(e.target.value) };
              setWallet(next);
              saveWalletState(next);
            }}
            className="mt-3 w-full accent-[#D41B5B]"
          />
          <p className="text-[11px] text-[#66585E]">Adjust monthly spending cap ({formatINR(wallet.monthlyBudget)}).</p>
        </div>
      </div>

      {/* Transaction History */}
      <div className="rounded-2xl border border-[#F2DCE6] bg-white p-6 lg:col-span-3">
        <h3 className="font-display text-xl font-bold text-[#2B2B2B]">
          Transaction, Cashback &amp; Refund History
        </h3>
        <div className="mt-4 divide-y divide-[#F7E8EF]">
          {wallet.transactions.map((txn) => (
            <div key={txn.id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    txn.type === 'credit' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
                  }`}
                >
                  {txn.type === 'credit' ? (
                    <ArrowDownLeft className="h-4 w-4" />
                  ) : (
                    <ArrowUpRight className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <p className="font-semibold text-[#2B2B2B]">{txn.label}</p>
                  <p className="text-[11px] text-[#6E5C63]">{txn.category} · {txn.date}</p>
                </div>
              </div>
              <span
                className={`font-mono font-bold tabular-nums ${
                  txn.type === 'credit' ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {txn.type === 'credit' ? '+' : '−'}
                {formatINR(txn.amount)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ==================== 12. SETTINGS + 13. PERSONAL / GROCERY LIST ==================== */
export function SettingsAndPersonalHub({
  settings,
  setSettings,
  groceryList,
  setGroceryList,
  onLogoutClick,
  onToast,
}: {
  settings: CustomerSettingsState;
  setSettings: (s: CustomerSettingsState) => void;
  groceryList: GroceryCheckItem[];
  setGroceryList: (list: GroceryCheckItem[]) => void;
  onLogoutClick: () => void;
  onToast: (msg: string) => void;
}) {
  const [newItem, setNewItem] = useState('');
  const [newQty, setNewQty] = useState('1 pc');
  const [newFreq, setNewFreq] = useState<GroceryCheckItem['frequency']>('Once');
  const logins = loadLoginHistory();

  const patchSetting = <K extends keyof CustomerSettingsState>(key: K, val: CustomerSettingsState[K]) => {
    const next = { ...settings, [key]: val };
    setSettings(next);
    saveCustomerSettings(next);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Settings & Security */}
      <div className="space-y-4 rounded-2xl border border-[#F2DCE6] bg-white p-6">
        <h3 className="flex items-center gap-2 font-display text-xl font-bold text-[#2B2B2B]">
          <ShieldCheck className="h-5 w-5 text-[#D41B5B]" />
          Settings, Alerts &amp; Security
        </h3>
        <div className="divide-y divide-[#F7E8EF] text-sm">
          {[
            { key: 'darkMode' as const, label: 'Dark Mode (Customer Panel)', icon: settings.darkMode ? Moon : Sun },
            { key: 'pushAlerts' as const, label: 'Push Notification Alerts', icon: Bell },
            { key: 'smsAlerts' as const, label: 'SMS Order Updates', icon: Bell },
            { key: 'whatsappAlerts' as const, label: 'WhatsApp Alerts (+91)', icon: Bell },
            { key: 'priceDropAlerts' as const, label: 'Price Drop & Back-in-Stock Alerts', icon: Sparkles },
            { key: 'twoFactorEnabled' as const, label: '2-Step Verification (OTP Lock)', icon: Lock },
          ].map((row) => {
            const Icon = row.icon;
            const enabled = Boolean(settings[row.key]);
            return (
              <div key={row.key} className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 font-medium text-[#2B2B2B]">
                  <Icon className="h-4 w-4 text-[#D41B5B]" />
                  {row.label}
                </span>
                <button
                  type="button"
                  onClick={() => patchSetting(row.key, !enabled)}
                  className={`cursor-pointer rounded-full px-3.5 py-1 text-[11px] font-bold transition-colors ${
                    enabled ? 'bg-emerald-600 text-white' : 'bg-[#F2E0E8] text-[#5E4F55]'
                  }`}
                >
                  {enabled ? 'ON' : 'OFF'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Saved Personal Preferences */}
        <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-3">
          <input
            value={settings.favBrand}
            onChange={(e) => patchSetting('favBrand', e.target.value)}
            placeholder="Fav Brand"
            className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs outline-none focus:border-[#D41B5B]"
          />
          <input
            value={settings.favShade}
            onChange={(e) => patchSetting('favShade', e.target.value)}
            placeholder="Fav Shade / Skin Tone"
            className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs outline-none focus:border-[#D41B5B]"
          />
          <input
            value={settings.savedSize}
            onChange={(e) => patchSetting('savedSize', e.target.value)}
            placeholder="Saved Size"
            className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs outline-none focus:border-[#D41B5B]"
          />
        </div>

        {/* Login History */}
        <div className="rounded-xl bg-[#FFFAFC] p-3 text-xs">
          <p className="font-bold text-[#2B2B2B]">Recent Login History</p>
          {logins.map((l) => (
            <p key={l.id} className="mt-1 text-[#5E4F55]">
              {l.device} · {l.location} · <span className="text-[#8B7B82]">{l.time}</span>
            </p>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              clearCustomerCache();
              onToast('Local cache cleared safely.');
            }}
            className="cursor-pointer rounded-full border border-[#E7CED9] px-4 py-2 text-xs font-semibold text-[#5E4F55] hover:border-[#D41B5B]"
          >
            Clear Cache
          </button>
          <button
            type="button"
            onClick={onLogoutClick}
            className="cursor-pointer rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            Logout / Account Options
          </button>
        </div>
      </div>

      {/* Personal Grocery & Monthly Checklist */}
      <div className="space-y-4 rounded-2xl border border-[#F2DCE6] bg-white p-6">
        <div>
          <h3 className="font-display text-xl font-bold text-[#2B2B2B]">
            Personal Grocery List &amp; Subscriptions
          </h3>
          <p className="text-xs text-[#66585E]">
            Track Rice, Dal, Atta, Milk &amp; daily essentials for Parewa quick delivery.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newItem.trim()) return;
            const next: GroceryCheckItem[] = [
              {
                id: `gr_${Date.now()}`,
                name: newItem.trim(),
                qty: newQty.trim() || '1 pc',
                checked: false,
                frequency: newFreq,
              },
              ...groceryList,
            ];
            setGroceryList(next);
            saveGroceryList(next);
            setNewItem('');
            onToast('Added to your Grocery List!');
          }}
          className="flex flex-wrap gap-2"
        >
          <input
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            placeholder="e.g. Toor Dal, Sugar, Tea..."
            className="min-w-[150px] flex-1 rounded-xl border border-[#E7CED9] px-3 py-2 text-xs outline-none focus:border-[#D41B5B]"
          />
          <input
            value={newQty}
            onChange={(e) => setNewQty(e.target.value)}
            placeholder="Qty"
            className="w-20 rounded-xl border border-[#E7CED9] px-2.5 py-2 text-xs outline-none focus:border-[#D41B5B]"
          />
          <select
            value={newFreq}
            onChange={(e) => setNewFreq(e.target.value as GroceryCheckItem['frequency'])}
            className="rounded-xl border border-[#E7CED9] bg-white px-2.5 py-2 text-xs"
          >
            <option value="Once">Once</option>
            <option value="Daily">Daily</option>
            <option value="Weekly">Weekly</option>
          </select>
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#D41B5B] px-3.5 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>

        <div className="divide-y divide-[#F7E8EF]">
          {groceryList.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
              <label className="flex flex-1 cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => {
                    const next = groceryList.map((g) =>
                      g.id === item.id ? { ...g, checked: !g.checked } : g
                    );
                    setGroceryList(next);
                    saveGroceryList(next);
                  }}
                  className="accent-[#D41B5B]"
                />
                <span className={item.checked ? 'text-[#9A7A87] line-through' : 'font-medium text-[#2B2B2B]'}>
                  {item.name}
                </span>
                <span className="text-[11px] text-[#6E5C63]">({item.qty})</span>
                <span className="rounded-full bg-[#FFF0F6] px-2 py-0.5 text-[10px] font-bold text-[#D41B5B]">
                  {item.frequency}
                </span>
              </label>
              <button
                type="button"
                onClick={() => {
                  const next = groceryList.filter((g) => g.id !== item.id);
                  setGroceryList(next);
                  saveGroceryList(next);
                }}
                className="cursor-pointer p-1 text-[#9A7A87] hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ==================== 20x20 = 400 FEATURES DIRECTORY DRAWER ==================== */
export function Features400Drawer({
  open,
  onClose,
  onJumpToFeature,
}: {
  open: boolean;
  onClose: () => void;
  onJumpToFeature: (target: FeatureCategoryGroup['actionTab']) => void;
}) {
  const [query, setQuery] = useState('');
  if (!open) return null;

  const q = query.trim().toLowerCase();
  const groups = CUSTOMER_400_CATEGORIES.filter(
    (g) =>
      !q ||
      g.title.toLowerCase().includes(q) ||
      g.features.some((f) => f.toLowerCase().includes(q))
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#F2DCE6] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-[#E91E63] via-[#D41B5B] to-[#7C3AED] px-6 py-4 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold">
                Customer Panel — 400 Features (20 × 20)
              </h2>
              <p className="text-xs text-pink-100">
                BV SHOP · Parewa, Shikarganj, 845418, Motihari, Bihar · Tap any section to jump live
              </p>
            </div>
            <button type="button" onClick={onClose} className="cursor-pointer rounded-full p-1.5 hover:bg-white/20">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D41B5B]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search any of 400 features (e.g. Voice, Spin, Wallet, Grocery, 845418, OTP)..."
              className="w-full rounded-full bg-white py-2 pl-9 pr-4 text-xs font-medium text-[#2B2B2B] outline-none"
            />
          </div>
        </div>

        <div className="bv-scroll grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((grp) => (
            <div key={grp.num} className="flex flex-col rounded-2xl border border-[#F2DCE6] bg-[#FFFAFC] p-4">
              <div className="flex items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-[#E91E63] to-[#FF5C9E] px-3 py-1.5 text-white">
                <span className="text-xs font-bold">
                  {grp.num}. {grp.title} ({grp.range})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onJumpToFeature(grp.actionTab);
                    onClose();
                  }}
                  className="cursor-pointer rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#D41B5B]"
                >
                  Open →
                </button>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {grp.features.map((feat) => (
                  <span
                    key={feat}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      q && feat.toLowerCase().includes(q)
                        ? 'bg-[#D41B5B] text-white'
                        : 'bg-white text-[#52454B] ring-1 ring-[#F2DCE6]'
                    }`}
                  >
                    <CheckCircle2 className="h-2.5 w-2.5 shrink-0 text-emerald-600" />
                    {feat}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
