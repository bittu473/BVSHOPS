import { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Home,
  MapPin,
  Pencil,
  Plus,
  Star,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  ADDRESS_SYNC_EVENT,
  deleteSavedAddress,
  loadSavedAddresses,
  setDefaultSavedAddress,
  upsertSavedAddress,
  type AddressType,
  type SavedAddress,
} from '../../lib/addressBook';
import { checkPincode, type PincodeCheckResult } from '../../lib/pincodeService';

interface AddressBookManagerProps {
  uid?: string;
  initialName?: string;
  initialPhone?: string;
  onDefaultChanged?: (addr: SavedAddress) => void;
  onToast: (msg: string) => void;
}

const EMPTY_FORM = {
  type: 'Home' as AddressType,
  fullName: '',
  phone: '',
  addressLine: '',
  landmark: '',
  pincode: '',
  city: '',
  district: '',
  state: '',
  isDefault: true,
};

export function AddressBookManager({
  uid,
  initialName = '',
  initialPhone = '',
  onDefaultChanged,
  onToast,
}: AddressBookManagerProps) {
  const { lang } = useLanguage();
  const [addresses, setAddresses] = useState<SavedAddress[]>(() => loadSavedAddresses(uid));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(() => loadSavedAddresses(uid).length === 0);
  const [form, setForm] = useState({ ...EMPTY_FORM, fullName: initialName, phone: initialPhone });
  const [pinStatus, setPinStatus] = useState<PincodeCheckResult | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);

  useEffect(() => {
    const sync = () => setAddresses(loadSavedAddresses(uid));
    sync();
    window.addEventListener(ADDRESS_SYNC_EVENT, sync);
    return () => window.removeEventListener(ADDRESS_SYNC_EVENT, sync);
  }, [uid]);

  const handlePincodeLookup = async (rawPin: string, showToast = false) => {
    const clean = rawPin.replace(/\D/g, '').slice(0, 6);
    setForm((prev) => ({ ...prev, pincode: clean }));
    if (clean.length !== 6) {
      setPinStatus(null);
      return;
    }
    setCheckingPin(true);
    try {
      const res = await checkPincode(clean);
      setPinStatus(res);
      setForm((prev) => ({
        ...prev,
        pincode: res.pincode,
        city: res.city,
        district: res.district,
        state: res.state,
      }));
      if (showToast) {
        onToast(
          lang === 'hi'
            ? `डिलीवरी उपलब्ध: ${res.city}, ${res.state} (${res.estimatedDate})`
            : `Delivery available to ${res.city}, ${res.state} (${res.estimatedDate})`
        );
      }
    } catch {
      setPinStatus(null);
    } finally {
      setCheckingPin(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, fullName: initialName, phone: initialPhone, isDefault: addresses.length === 0 });
    setPinStatus(null);
    setShowForm(false);
  };

  const handleEdit = (addr: SavedAddress) => {
    setEditingId(addr.id);
    setForm({
      type: addr.type,
      fullName: addr.fullName,
      phone: addr.phone,
      addressLine: addr.addressLine,
      landmark: addr.landmark,
      pincode: addr.pincode,
      city: addr.city,
      district: addr.district,
      state: addr.state,
      isDefault: addr.isDefault,
    });
    setPinStatus({
      pincode: addr.pincode,
      serviceable: addr.deliveryAvailable,
      city: addr.city,
      district: addr.district,
      state: addr.state,
      codAvailable: addr.codAvailable ?? true,
      expressAvailable: true,
      estimatedDays: 3,
      estimatedDate: addr.estimatedDate || '3 days',
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.pincode.length !== 6) {
      onToast(lang === 'hi' ? 'कृपया 6 अंकों का पिनकोड दर्ज करें।' : 'Please enter a valid 6-digit pincode.');
      return;
    }
    if (!form.fullName.trim() || form.phone.trim().length < 6 || form.addressLine.trim().length < 5) {
      onToast(lang === 'hi' ? 'कृपया सभी आवश्यक पता फ़ील्ड भरें।' : 'Please complete all required address fields.');
      return;
    }

    let resolved = pinStatus;
    if (!resolved || resolved.pincode !== form.pincode) {
      try {
        resolved = await checkPincode(form.pincode);
      } catch {
        resolved = null;
      }
    }

    const updated = upsertSavedAddress(
      {
        id: editingId || undefined,
        type: form.type,
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        addressLine: form.addressLine.trim(),
        landmark: form.landmark.trim(),
        pincode: form.pincode,
        city: form.city.trim() || resolved?.city || '',
        district: form.district.trim() || resolved?.district || '',
        state: form.state.trim() || resolved?.state || '',
        isDefault: form.isDefault,
        deliveryAvailable: resolved?.serviceable ?? true,
        estimatedDate: resolved?.estimatedDate,
        codAvailable: resolved?.codAvailable ?? true,
      },
      uid
    );
    setAddresses(updated);
    const activeDefault = updated.find((a) => a.isDefault);
    if (activeDefault) onDefaultChanged?.(activeDefault);
    onToast(
      editingId
        ? lang === 'hi'
          ? 'पता अपडेट हो गया!'
          : 'Address updated!'
        : lang === 'hi'
        ? 'नया पता सेव हो गया!'
        : 'Address saved to your Address Book!'
    );
    resetForm();
  };

  const handleSetDefault = (id: string) => {
    const updated = setDefaultSavedAddress(id, uid);
    setAddresses(updated);
    const def = updated.find((a) => a.id === id);
    if (def) onDefaultChanged?.(def);
    onToast(lang === 'hi' ? 'डिफ़ॉल्ट पता सेट हो गया!' : 'Default address updated.');
  };

  const handleDelete = (id: string) => {
    const updated = deleteSavedAddress(id, uid);
    setAddresses(updated);
    const def = updated.find((a) => a.isDefault);
    if (def) onDefaultChanged?.(def);
    onToast(lang === 'hi' ? 'पता हटा दिया गया।' : 'Address deleted.');
  };

  return (
    <section className="rounded-2xl border border-[#F2DCE6] bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-bold text-[#2B2B2B]">
            {lang === 'hi' ? 'सेव किए गए पते' : 'Saved Addresses'} ({addresses.length})
          </h2>
          <p className="text-xs text-[#66585E]">
            {lang === 'hi'
              ? 'पिनकोड डालते ही शहर/राज्य ऑटो-फिल और डिलीवरी चेक होता है।'
              : 'Auto-fills City & State from Pincode with live delivery check.'}
          </p>
        </div>
        {!showForm && (
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm({
                ...EMPTY_FORM,
                fullName: initialName,
                phone: initialPhone,
                isDefault: addresses.length === 0,
              });
              setPinStatus(null);
              setShowForm(true);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#D41B5B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#B8164E]"
          >
            <Plus className="h-3.5 w-3.5" />
            {lang === 'hi' ? 'नया पता' : 'Add Address'}
          </button>
        )}
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3 rounded-xl border border-[#EFDCE4] bg-[#FFFAFC] p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-[#D41B5B]">
              {editingId
                ? lang === 'hi'
                  ? 'पता एडिट करें'
                  : 'Edit Address'
                : lang === 'hi'
                ? 'नया पता जोड़ें'
                : 'Add New Address'}
            </p>
            {addresses.length > 0 && (
              <button
                type="button"
                onClick={resetForm}
                className="cursor-pointer text-[#66585E] hover:text-[#2B2B2B]"
                aria-label="Cancel address form"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Home / Office / Other Type */}
          <div className="flex gap-2">
            {(['Home', 'Office', 'Other'] as AddressType[]).map((type) => {
              const Icon = type === 'Home' ? Home : type === 'Office' ? Briefcase : MapPin;
              const active = form.type === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, type }))}
                  className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#D41B5B] bg-[#D41B5B] text-white'
                      : 'border-[#E7CED9] bg-white text-[#5E4F55] hover:border-[#D41B5B]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{type}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              required
              value={form.fullName}
              onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
              placeholder={lang === 'hi' ? 'पूरा नाम *' : 'Full Name *'}
              className="rounded-xl border border-[#E7CED9] bg-white px-3 py-2 text-sm outline-none focus:border-[#D41B5B]"
            />
            <input
              required
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder={lang === 'hi' ? 'मोबाइल नंबर *' : 'Phone Number *'}
              className="rounded-xl border border-[#E7CED9] bg-white px-3 py-2 text-sm outline-none focus:border-[#D41B5B]"
            />
          </div>

          <div className="flex gap-2">
            <input
              required
              inputMode="numeric"
              maxLength={6}
              value={form.pincode}
              onChange={(e) => void handlePincodeLookup(e.target.value)}
              placeholder={lang === 'hi' ? 'पिनकोड (जैसे 845418) *' : '6-digit Pincode (e.g. 845418) *'}
              className="flex-1 rounded-xl border border-[#E7CED9] bg-white px-3 py-2 font-mono text-sm font-semibold outline-none focus:border-[#D41B5B]"
            />
            <button
              type="button"
              disabled={checkingPin || form.pincode.length !== 6}
              onClick={() => void handlePincodeLookup(form.pincode, true)}
              className="cursor-pointer rounded-xl bg-[#2B2B2B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#D41B5B] disabled:opacity-50"
            >
              {checkingPin ? '...' : lang === 'hi' ? 'चेक करें' : 'Check'}
            </button>
          </div>

          {pinStatus && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-800">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {lang === 'hi' ? 'डिलीवरी उपलब्ध है' : 'Delivery Available'} · {pinStatus.city}, {pinStatus.state}
              </span>
              <span className="inline-flex items-center gap-1 font-medium">
                <Truck className="h-3.5 w-3.5" />
                {pinStatus.estimatedDate} {pinStatus.codAvailable ? '· COD' : ''}
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <input
              required
              value={form.city}
              onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
              placeholder={lang === 'hi' ? 'शहर (ऑटो-फिल) *' : 'City (auto-filled) *'}
              className="rounded-xl border border-[#E7CED9] bg-white px-3 py-2 text-sm outline-none focus:border-[#D41B5B]"
            />
            <input
              required
              value={form.state}
              onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
              placeholder={lang === 'hi' ? 'राज्य (ऑटो-फिल) *' : 'State (auto-filled) *'}
              className="rounded-xl border border-[#E7CED9] bg-white px-3 py-2 text-sm outline-none focus:border-[#D41B5B]"
            />
          </div>

          <textarea
            required
            rows={2}
            value={form.addressLine}
            onChange={(e) => setForm((p) => ({ ...p, addressLine: e.target.value }))}
            placeholder={lang === 'hi' ? 'मकान / गली / गाँव / मोहल्ला *' : 'House / Flat / Village / Street *'}
            className="w-full rounded-xl border border-[#E7CED9] bg-white px-3 py-2 text-sm outline-none focus:border-[#D41B5B]"
          />

          <input
            value={form.landmark}
            onChange={(e) => setForm((p) => ({ ...p, landmark: e.target.value }))}
            placeholder={lang === 'hi' ? 'लैंडमार्क (पास का मंदिर, स्कूल, चौक)' : 'Landmark (Near temple, school, chowk)'}
            className="w-full rounded-xl border border-[#E7CED9] bg-white px-3 py-2 text-sm outline-none focus:border-[#D41B5B]"
          />

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#5E4F55]">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm((p) => ({ ...p, isDefault: e.target.checked }))}
              className="accent-[#D41B5B]"
            />
            <span>
              {lang === 'hi' ? 'इसे डिफ़ॉल्ट डिलीवरी पता बनाएं' : 'Set as my default delivery address'}
            </span>
          </label>

          <button
            type="submit"
            className="w-full cursor-pointer rounded-full bg-[#D41B5B] py-2.5 text-sm font-semibold text-white hover:bg-[#B8164E]"
          >
            {editingId
              ? lang === 'hi'
                ? 'अपडेट सेव करें'
                : 'Save Changes'
              : lang === 'hi'
              ? 'पता सेव करें'
              : 'Save Address'}
          </button>
        </form>
      )}

      {/* Saved Address Cards */}
      <div className="mt-4 space-y-3">
        {addresses.map((addr) => (
          <div
            key={addr.id}
            className={`rounded-xl border p-4 transition-colors ${
              addr.isDefault ? 'border-[#D41B5B] bg-[#FFF5F9]' : 'border-[#EFDCE4] bg-white'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#2B2B2B] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                  {addr.type === 'Home' ? (
                    <Home className="h-3 w-3" />
                  ) : addr.type === 'Office' ? (
                    <Briefcase className="h-3 w-3" />
                  ) : (
                    <MapPin className="h-3 w-3" />
                  )}
                  {addr.type}
                </span>
                {addr.isDefault && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    <Star className="h-2.5 w-2.5 fill-white" />
                    Default
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {!addr.isDefault && (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(addr.id)}
                    className="cursor-pointer rounded-full border border-[#E7CED9] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#5E4F55] hover:border-[#D41B5B] hover:text-[#D41B5B]"
                  >
                    {lang === 'hi' ? 'डिफ़ॉल्ट करें' : 'Set Default'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleEdit(addr)}
                  aria-label="Edit address"
                  className="cursor-pointer rounded-full border border-[#E7CED9] bg-white p-1.5 text-[#5E4F55] hover:border-[#D41B5B] hover:text-[#D41B5B]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(addr.id)}
                  aria-label="Delete address"
                  className="cursor-pointer rounded-full border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <p className="mt-2 text-sm font-bold text-[#2B2B2B]">
              {addr.fullName} · <span className="font-mono text-xs font-medium text-[#5E4F55]">{addr.phone}</span>
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#52454B]">
              {addr.addressLine}
              {addr.landmark ? ` (Landmark: ${addr.landmark})` : ''}
              <br />
              {addr.city}, {addr.state} — <strong className="font-mono">{addr.pincode}</strong>
            </p>
            {addr.estimatedDate && (
              <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" />
                {lang === 'hi' ? 'डिलीवरी उपलब्ध' : 'Serviceable'} · {addr.estimatedDate}
                {addr.codAvailable ? ' · COD' : ''}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
