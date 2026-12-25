import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  FileText,
  Landmark,
  Mail,
  Phone,
  ShieldCheck,
  Store,
  Upload,
  User,
  Zap,
} from 'lucide-react';
import { ORIGINAL_ASSETS } from '../../lib/originalAssets';
import { PRODUCT_CATEGORIES, type ProductCategory } from '../../lib/types';
import { CameraCropModal } from './CameraCropModal';
import {
  ELECTRICITY_PROVIDERS,
  compressImageFileToDataUrl,
  getKycCompletionChecks,
  saveSellerKyc,
  validateGstin,
  validateIfsc,
  validatePan,
  type SellerDocumentAsset,
  type SellerKycRecord,
} from './sellerKycStorage';
import { SignaturePad } from './SignaturePad';
import { StoreLocationPicker } from './StoreLocationPicker';

interface SellerOnboardingProps {
  kyc: SellerKycRecord;
  onChange: (next: SellerKycRecord) => void;
  onSubmitAll: (finalRecord: SellerKycRecord) => Promise<void>;
  onClose?: () => void;
  onToast: (msg: string) => void;
}

type CameraTarget =
  | null
  | {
      field: 'ownerPhoto' | 'storePhoto' | 'aadhaarDoc' | 'panDoc' | 'gstDoc' | 'electricityBill' | 'cancelledChequeDoc';
      title: string;
      subtitle: string;
      aspectRatio: '1:1' | '16:10' | '3:4';
      facing: 'user' | 'environment';
    };

export function SellerOnboarding({
  kyc,
  onChange,
  onSubmitAll,
  onClose,
  onToast,
}: SellerOnboardingProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);
  const [cameraTarget, setCameraTarget] = useState<CameraTarget>(null);
  const fileInputsRef = useRef<Record<string, HTMLInputElement | null>>({});

  const checks = getKycCompletionChecks(kyc);
  const doneCount = checks.filter((c) => c.done).length;
  const pct = Math.round((doneCount / checks.length) * 100);

  const gstOk = !kyc.gstNumber || validateGstin(kyc.gstNumber);
  const panOk = !kyc.panNumber || validatePan(kyc.panNumber);
  const ifscOk = !kyc.ifscCode || validateIfsc(kyc.ifscCode);

  const update = (patch: Partial<SellerKycRecord>) => {
    const next = { ...kyc, ...patch };
    onChange(next);
    saveSellerKyc(next);
  };

  const attachAsset = (
    field: NonNullable<CameraTarget>['field'],
    dataUrl: string,
    fileName: string
  ) => {
    const asset: SellerDocumentAsset = {
      dataUrl,
      fileName,
      capturedAt: new Date().toISOString(),
    };
    if (field === 'electricityBill') {
      update({
        electricityBill: {
          ...kyc.electricityBill,
          documentDataUrl: dataUrl,
          documentName: fileName,
        },
      });
    } else {
      update({ [field]: asset } as Partial<SellerKycRecord>);
    }
    onToast(`${fileName} saved securely.`);
  };

  const handleFileUpload = async (
    field: NonNullable<CameraTarget>['field'],
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      onToast('File must be under 5 MB.');
      e.target.value = '';
      return;
    }
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      attachAsset(field, dataUrl, file.name);
    } catch {
      onToast('Could not read selected file. Try JPG, PNG or PDF.');
    }
    e.target.value = '';
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kyc.shopName.trim() || !kyc.ownerName.trim()) {
      setStep(1);
      onToast('Please enter Shop Name and Owner Name in Step 1.');
      return;
    }
    if (!kyc.location.address.trim() || kyc.location.pincode.trim().length < 6) {
      setStep(1);
      onToast('Please pin your store map location and enter a valid 6-digit pincode.');
      return;
    }
    if (!kyc.ownerPhoto?.dataUrl) {
      setStep(1);
      onToast('Owner live cropped photo (25% / passport) is mandatory.');
      return;
    }
    if (!kyc.storePhoto?.dataUrl) {
      setStep(1);
      onToast('Storefront photo is mandatory.');
      return;
    }
    if (!kyc.gstNumber.trim() || !validateGstin(kyc.gstNumber)) {
      setStep(2);
      onToast('Please enter a valid 15-character GSTIN (e.g. 20ABCDE1234F1Z5).');
      return;
    }
    if (!kyc.panNumber.trim() || !validatePan(kyc.panNumber)) {
      setStep(2);
      onToast('Please enter a valid 10-character PAN number (e.g. ABCDE1234F).');
      return;
    }
    if (!kyc.bankAccountNumber.trim() || !kyc.ifscCode.trim() || !validateIfsc(kyc.ifscCode)) {
      setStep(2);
      onToast('Please enter Bank Account Number and valid IFSC Code.');
      return;
    }
    if (kyc.aadhaarLast4.trim().length !== 4 || !kyc.aadhaarDoc?.dataUrl) {
      onToast('Please enter Aadhaar last 4 digits and attach your masked UIDAI Aadhaar document.');
      return;
    }
    if (!kyc.panDoc?.dataUrl || !kyc.gstDoc?.dataUrl) {
      onToast('Please upload/capture both PAN Card and GST Certificate documents.');
      return;
    }
    if (
      !kyc.electricityBill.consumerNumber.trim() ||
      !kyc.electricityBill.billingAddress.trim() ||
      !kyc.electricityBill.documentDataUrl
    ) {
      onToast('Electricity Bill (Bijali Bill) details and document are mandatory.');
      return;
    }
    if (!kyc.signatureDataUrl) {
      onToast('Please draw or upload your digital signature.');
      return;
    }
    if (!kyc.acceptedTerms) {
      onToast('Please accept the Seller Terms & Privacy Policy.');
      return;
    }

    setSubmitting(true);
    try {
      const finalRecord: SellerKycRecord = {
        ...kyc,
        gstNumber: kyc.gstNumber.toUpperCase().trim(),
        panNumber: kyc.panNumber.toUpperCase().trim(),
        ifscCode: kyc.ifscCode.toUpperCase().trim(),
        submittedAt: new Date().toISOString(),
        verificationStatus: 'submitted',
      };
      const savedLocally = saveSellerKyc(finalRecord);
      if (!savedLocally) {
        onToast('Some large files could not fit locally. Try smaller compressed images.');
      }
      await onSubmitAll(finalRecord);
    } finally {
      setSubmitting(false);
    }
  };

  const renderDocSlot = (opts: {
    field: NonNullable<CameraTarget>['field'];
    title: string;
    subtitle: string;
    required?: boolean;
    aspectRatio: '1:1' | '16:10' | '3:4';
    asset?: SellerDocumentAsset;
    extraTop?: React.ReactNode;
    facing?: 'user' | 'environment';
  }) => {
    const isPdf = opts.asset?.dataUrl?.startsWith('data:application/pdf');
    return (
      <div className="rounded-2xl border border-[#F2DCE6] bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-[#2B2B2B]">
              {opts.title} {opts.required && <span className="text-red-500">*</span>}
            </p>
            <p className="text-[11px] text-[#66585E]">{opts.subtitle}</p>
          </div>
          {opts.asset?.dataUrl && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
              <CheckCircle2 className="h-3 w-3" />
              Uploaded
            </span>
          )}
        </div>

        {opts.extraTop}

        <div className="mt-3 flex flex-wrap items-center gap-3">
          {opts.asset?.dataUrl ? (
            <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E7CED9] bg-[#FFF5F9]">
              {isPdf ? (
                <div className="text-center text-[10px] font-bold text-[#D41B5B]">
                  <FileText className="mx-auto h-5 w-5" />
                  PDF
                </div>
              ) : (
                <img
                  src={opts.asset.dataUrl}
                  alt={opts.title}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
          ) : (
            <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-[#E2C8D5] bg-[#FFF9FC] text-[10px] font-semibold text-[#9C8892]">
              No File
            </div>
          )}

          <div className="flex flex-1 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setCameraTarget({
                  field: opts.field,
                  title: `Capture ${opts.title}`,
                  subtitle: opts.subtitle,
                  aspectRatio: opts.aspectRatio,
                  facing: opts.facing || 'environment',
                })
              }
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#E91E63] px-3.5 py-2 text-[11px] font-semibold text-white shadow-xs"
            >
              <Camera className="h-3.5 w-3.5" />
              Live Camera & Crop
            </button>

            <button
              type="button"
              onClick={() => fileInputsRef.current[opts.field]?.click()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D8C5E8] bg-white px-3.5 py-2 text-[11px] font-semibold text-[#7C3AED] hover:bg-[#F7F3FF]"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload File
            </button>
            <input
              ref={(el) => {
                fileInputsRef.current[opts.field] = el;
              }}
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => void handleFileUpload(opts.field, e)}
              className="hidden"
            />
          </div>
        </div>
        {opts.asset?.fileName && (
          <p className="mt-1.5 truncate text-[10px] text-[#66585E]">{opts.asset.fileName}</p>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto w-full max-w-4xl">
      {/* Rainbow Become a Seller Header (matching WA4794) */}
      <div className="relative overflow-hidden rounded-3xl border border-[#EFE2F8] bg-gradient-to-br from-[#FFF5FA] via-white to-[#F2EEFF] p-5 shadow-md sm:p-7">
        <div className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-gradient-to-br from-[#FF5C9E]/25 via-[#FBBF24]/20 to-[#7C3AED]/25 blur-2xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-lg">
            <div className="flex items-center gap-3">
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-[#2B2B2B] shadow-xs ring-1 ring-[#E7CED9]"
                  aria-label="Back"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              )}
              <img
                src={ORIGINAL_ASSETS.logoBvRainbow}
                alt="BV Shop"
                className="h-9 w-auto rounded-lg object-contain mix-blend-multiply"
              />
            </div>
            <h1 className="mt-3 font-display text-3xl font-bold text-[#141932]">
              Become a{' '}
              <span className="bg-gradient-to-r from-[#7C3AED] via-[#E91E63] to-[#F59E0B] bg-clip-text text-transparent">
                Verified Seller
              </span>
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#5A4B51]">
              Complete Shop Details, Live Camera Photo Crop, GST/PAN, UIDAI Aadhaar, Electricity Bill, Map Location & Signature to activate selling on BV Shop.
            </p>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#7C3AED] shadow-xs ring-1 ring-[#E6D9F5]">
              <ShieldCheck className="h-3.5 w-3.5" />
              KYC Progress: {doneCount}/{checks.length} ({pct}%)
            </div>
          </div>

          <img
            src={ORIGINAL_ASSETS.sellerOnboardArt}
            alt="BV Seller Shop"
            className="hidden h-32 w-auto rounded-2xl object-contain mix-blend-multiply sm:block"
          />
        </div>

        {/* 3-Step Rainbow Stepper */}
        <div className="relative mt-6 grid grid-cols-3 gap-2">
          {[
            { id: 1 as const, label: 'Shop Details', sub: 'Photos & Map', icon: Store },
            { id: 2 as const, label: 'GST & Bank', sub: 'PAN & Payouts', icon: Landmark },
            { id: 3 as const, label: 'Documents', sub: 'KYC & Signature', icon: FileCheck2 },
          ].map((s) => {
            const Icon = s.icon;
            const active = step === s.id;
            const completed = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`flex cursor-pointer flex-col items-center rounded-2xl border p-2.5 text-center transition ${
                  active
                    ? 'border-[#E91E63] bg-white shadow-sm'
                    : completed
                    ? 'border-emerald-200 bg-emerald-50/60'
                    : 'border-transparent bg-white/60 hover:bg-white'
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-white shadow-xs ${
                    active
                      ? 'bg-gradient-to-tr from-[#7C3AED] via-[#E91E63] to-[#F59E0B]'
                      : completed
                      ? 'bg-emerald-600'
                      : 'bg-[#D7C8D2]'
                  }`}
                >
                  {completed ? <Check className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                </div>
                <span className="mt-1.5 text-xs font-bold text-[#141932]">
                  {s.id}. {s.label}
                </span>
                <span className="hidden text-[10px] text-[#66585E] sm:block">{s.sub}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Form Body */}
      <form onSubmit={handleFinalSubmit} className="mt-5 space-y-5">
        {step === 1 && (
          <div className="space-y-5 rounded-3xl border border-[#F2DCE6] bg-white p-5 shadow-sm sm:p-6">
            <h2 className="font-display text-xl font-bold text-[#141932]">
              Step 1 · Shop Details, Live Camera Photos & Map Location
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-[#2B2B2B]">
                  Shop Name <span className="text-red-500">*</span>
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2">
                  <Store className="h-4 w-4 text-[#7C3AED]" />
                  <input
                    required
                    value={kyc.shopName}
                    onChange={(e) => update({ shopName: e.target.value })}
                    placeholder="e.g. BV Glow Studio"
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#2B2B2B]">
                  Owner Full Name <span className="text-red-500">*</span>
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2">
                  <User className="h-4 w-4 text-[#7C3AED]" />
                  <input
                    required
                    value={kyc.ownerName}
                    onChange={(e) => update({ ownerName: e.target.value })}
                    placeholder="As per Aadhaar & PAN"
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#2B2B2B]">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2">
                  <Mail className="h-4 w-4 text-[#E91E63]" />
                  <input
                    type="email"
                    required
                    value={kyc.email}
                    onChange={(e) => update({ email: e.target.value })}
                    placeholder="you@yourshop.com"
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#2B2B2B]">
                  Phone Number (+91) <span className="text-red-500">*</span>
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2">
                  <Phone className="h-4 w-4 text-emerald-600" />
                  <span className="border-r border-[#E7CED9] pr-2 text-xs font-bold text-[#5A4B51]">
                    🇮🇳 +91
                  </span>
                  <input
                    required
                    maxLength={10}
                    value={kyc.phone}
                    onChange={(e) => update({ phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                    placeholder="8294903200"
                    className="w-full bg-transparent font-mono text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#2B2B2B]">Primary Category</label>
                <select
                  value={kyc.storeCategory}
                  onChange={(e) => update({ storeCategory: e.target.value as ProductCategory | 'All Beauty' })}
                  className="mt-1 w-full rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2.5 text-sm"
                >
                  <option value="All Beauty">All Beauty</option>
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-[#2B2B2B]">Shop Tagline</label>
                <input
                  value={kyc.tagline}
                  onChange={(e) => update({ tagline: e.target.value })}
                  placeholder="Premium Seller · Beauty & Care"
                  className="mt-1 w-full rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* Owner Live Camera Crop (25% / Passport) & Storefront Photo */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {renderDocSlot({
                field: 'ownerPhoto',
                title: 'Owner Photo (25% / Passport Size)',
                subtitle: 'Live selfie/portrait camera with 1:1 circular crop',
                required: true,
                aspectRatio: '1:1',
                facing: 'user',
                asset: kyc.ownerPhoto,
              })}
              {renderDocSlot({
                field: 'storePhoto',
                title: 'Storefront / Shop Photo',
                subtitle: 'Clear front photo showing shop signboard & entrance',
                required: true,
                aspectRatio: '16:10',
                facing: 'environment',
                asset: kyc.storePhoto,
              })}
            </div>

            {/* Mandatory Map Location Picker */}
            <StoreLocationPicker
              value={kyc.location}
              onChange={(loc) => update({ location: loc })}
              onToast={onToast}
            />

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#7C3AED] via-[#E91E63] to-[#F59E0B] px-7 py-3 text-sm font-bold text-white shadow-md hover:opacity-95"
              >
                Next: GST & Bank
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5 rounded-3xl border border-[#F2DCE6] bg-white p-5 shadow-sm sm:p-6">
            <h2 className="font-display text-xl font-bold text-[#141932]">
              Step 2 · GST Number, PAN & Bank Settlement Details
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#2B2B2B]">
                    GST Number (GSTIN) <span className="text-red-500">*</span>
                  </label>
                  <span className={`text-[10px] font-bold ${kyc.gstNumber ? (gstOk ? 'text-emerald-700' : 'text-red-600') : 'text-[#7C3AED]'}`}>
                    {kyc.gstNumber ? (gstOk ? 'Valid GSTIN' : 'Invalid format') : '15 Characters'}
                  </span>
                </div>
                <input
                  required
                  maxLength={15}
                  value={kyc.gstNumber}
                  onChange={(e) => update({ gstNumber: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })}
                  placeholder="e.g. 20ABCDE1234F1Z5"
                  className="mt-1 w-full rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2.5 font-mono text-sm uppercase"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#2B2B2B]">
                    PAN Number <span className="text-red-500">*</span>
                  </label>
                  <span className={`text-[10px] font-bold ${kyc.panNumber ? (panOk ? 'text-emerald-700' : 'text-red-600') : 'text-[#7C3AED]'}`}>
                    {kyc.panNumber ? (panOk ? 'Valid PAN' : 'Format: ABCDE1234F') : '10 Characters'}
                  </span>
                </div>
                <input
                  required
                  maxLength={10}
                  value={kyc.panNumber}
                  onChange={(e) => update({ panNumber: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })}
                  placeholder="e.g. ABCDE1234F"
                  className="mt-1 w-full rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2.5 font-mono text-sm uppercase"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#2B2B2B]">
                  Bank Account Number <span className="text-red-500">*</span>
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2">
                  <Landmark className="h-4 w-4 text-[#7C3AED]" />
                  <input
                    required
                    value={kyc.bankAccountNumber}
                    onChange={(e) => update({ bankAccountNumber: e.target.value.replace(/\D/g, '').slice(0, 18) })}
                    placeholder="Account number"
                    className="w-full bg-transparent font-mono text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#2B2B2B]">
                    IFSC Code <span className="text-red-500">*</span>
                  </label>
                  <span className={`text-[10px] font-bold ${kyc.ifscCode ? (ifscOk ? 'text-emerald-700' : 'text-red-600') : 'text-[#7C3AED]'}`}>
                    {kyc.ifscCode ? (ifscOk ? 'Valid IFSC' : 'Format: HDFC0001234') : '11 Characters'}
                  </span>
                </div>
                <input
                  required
                  maxLength={11}
                  value={kyc.ifscCode}
                  onChange={(e) => update({ ifscCode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })}
                  placeholder="e.g. SBIN0001234"
                  className="mt-1 w-full rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2.5 font-mono text-sm uppercase"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#2B2B2B]">Bank Name</label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2">
                  <Building2 className="h-4 w-4 text-[#E91E63]" />
                  <input
                    value={kyc.bankName}
                    onChange={(e) => update({ bankName: e.target.value })}
                    placeholder="e.g. State Bank of India"
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#2B2B2B]">Account Holder Name</label>
                <input
                  value={kyc.bankHolderName}
                  onChange={(e) => update({ bankHolderName: e.target.value })}
                  placeholder="Name on bank passbook"
                  className="mt-1 w-full rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#2B2B2B]">Instant Payout UPI ID</label>
                <input
                  value={kyc.upiId}
                  onChange={(e) => update({ upiId: e.target.value })}
                  placeholder="e.g. bittukumar@okaxis"
                  className="mt-1 w-full rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2.5 font-mono text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E7CED9] px-5 py-2.5 text-xs font-semibold text-[#5A4B51]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#7C3AED] via-[#E91E63] to-[#F59E0B] px-7 py-3 text-sm font-bold text-white shadow-md hover:opacity-95"
              >
                Next: Documents & Signature
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5 rounded-3xl border border-[#F2DCE6] bg-white p-5 shadow-sm sm:p-6">
            <div>
              <h2 className="font-display text-xl font-bold text-[#141932]">
                Step 3 · Documents (UIDAI Aadhaar, PAN, GST, Bijali Bill) & Signature
              </h2>
              <p className="mt-1 text-xs text-[#66585E]">
                JPG, PNG, or PDF up to 5 MB. Use official masked Aadhaar downloaded directly from UIDAI for privacy.
              </p>
            </div>

            {/* Aadhaar Official UIDAI Portal Link + Masked Entry */}
            {renderDocSlot({
              field: 'aadhaarDoc',
              title: 'Aadhaar Card (Official UIDAI Masked Copy)',
              subtitle: 'Download masked e-Aadhaar directly from myaadhaar.uidai.gov.in and upload here',
              required: true,
              aspectRatio: '16:10',
              asset: kyc.aadhaarDoc,
              extraTop: (
                <div className="mt-3 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4C2EE] bg-gradient-to-r from-[#F3EFFF] to-[#FFF5FA] px-3 py-2.5">
                    <div className="text-[11px] text-[#2B2B2B]">
                      <p className="font-bold text-[#5B21B6]">Official UIDAI Aadhaar Website</p>
                      <p className="text-[#5A4B51]">Fetch official masked Aadhaar directly from UIDAI portal</p>
                    </div>
                    <a
                      href="https://myaadhaar.uidai.gov.in/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#5B21B6] px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#4C1D95]"
                    >
                      Open UIDAI Portal
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      value={kyc.aadhaarHolderName}
                      onChange={(e) => update({ aadhaarHolderName: e.target.value })}
                      placeholder="Name on Aadhaar *"
                      className="rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2 text-xs"
                    />
                    <input
                      maxLength={4}
                      value={kyc.aadhaarLast4}
                      onChange={(e) => update({ aadhaarLast4: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                      placeholder="Last 4 digits only (XXXX-XXXX-1234) *"
                      className="rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2 font-mono text-xs"
                    />
                  </div>
                </div>
              ),
            })}

            {/* PAN Card & GST Certificate */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {renderDocSlot({
                field: 'panDoc',
                title: 'PAN Card Document',
                subtitle: `Clear photo/PDF matching PAN ${kyc.panNumber || '(enter in Step 2)'}`,
                required: true,
                aspectRatio: '16:10',
                asset: kyc.panDoc,
              })}
              {renderDocSlot({
                field: 'gstDoc',
                title: 'GST Registration Certificate',
                subtitle: `Upload certificate matching GSTIN ${kyc.gstNumber || '(enter in Step 2)'}`,
                required: true,
                aspectRatio: '3:4',
                asset: kyc.gstDoc,
              })}
            </div>

            {/* Electricity Bill (Bijali Bill) — Mandatory Address Proof */}
            {renderDocSlot({
              field: 'electricityBill',
              title: 'Electricity Bill (Bijali Bill) — Mandatory Address Proof',
              subtitle: 'Latest bill (within 3 months) showing consumer number & shop/owner address',
              required: true,
              aspectRatio: '3:4',
              asset: kyc.electricityBill.documentDataUrl
                ? {
                    dataUrl: kyc.electricityBill.documentDataUrl,
                    fileName: kyc.electricityBill.documentName || 'electricity-bill.jpg',
                    capturedAt: '',
                  }
                : undefined,
              extraTop: (
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="flex items-center gap-2 rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2 sm:col-span-2">
                    <Zap className="h-4 w-4 shrink-0 text-amber-500" />
                    <select
                      value={kyc.electricityBill.provider}
                      onChange={(e) =>
                        update({
                          electricityBill: { ...kyc.electricityBill, provider: e.target.value },
                        })
                      }
                      className="w-full bg-transparent text-xs outline-none"
                    >
                      {ELECTRICITY_PROVIDERS.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <input
                    required
                    value={kyc.electricityBill.consumerNumber}
                    onChange={(e) =>
                      update({
                        electricityBill: { ...kyc.electricityBill, consumerNumber: e.target.value },
                      })
                    }
                    placeholder="Consumer / CA Number *"
                    className="rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2 font-mono text-xs"
                  />
                  <input
                    value={kyc.electricityBill.billingName}
                    onChange={(e) =>
                      update({
                        electricityBill: { ...kyc.electricityBill, billingName: e.target.value },
                      })
                    }
                    placeholder="Consumer Name on Bill"
                    className="rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2 text-xs"
                  />
                  <input
                    required
                    value={kyc.electricityBill.billingAddress}
                    onChange={(e) =>
                      update({
                        electricityBill: { ...kyc.electricityBill, billingAddress: e.target.value },
                      })
                    }
                    placeholder="Full Billing Address as shown on Bijali Bill *"
                    className="rounded-xl border border-[#E7CED9] bg-[#FFFBFD] px-3 py-2 text-xs sm:col-span-2"
                  />
                </div>
              ),
            })}

            {/* Optional Cancelled Cheque */}
            {renderDocSlot({
              field: 'cancelledChequeDoc',
              title: 'Cancelled Cheque / Bank Passbook (Optional)',
              subtitle: 'Speeds up payout verification & bank confirmation',
              aspectRatio: '16:10',
              asset: kyc.cancelledChequeDoc,
            })}

            {/* Digital Signature (Draw or Upload) */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#2B2B2B]">
                Seller Digital Signature <span className="text-red-500">*</span>
              </p>
              <SignaturePad
                value={kyc.signatureDataUrl}
                method={kyc.signatureMethod}
                fileName={kyc.signatureFileName}
                onSave={(dataUrl, method, fileName) =>
                  update({
                    signatureDataUrl: dataUrl,
                    signatureMethod: method,
                    signatureFileName: fileName,
                  })
                }
                onClear={() =>
                  update({
                    signatureDataUrl: undefined,
                    signatureMethod: undefined,
                    signatureFileName: undefined,
                  })
                }
              />
            </div>

            {/* Terms Checkbox */}
            <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl bg-[#FFF5F9] p-3.5 text-xs text-[#5A4B51]">
              <input
                type="checkbox"
                checked={kyc.acceptedTerms}
                onChange={(e) => update({ acceptedTerms: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-[#E91E63]"
              />
              <span>
                I agree to the <strong className="text-[#7C3AED]">BV Shop Seller Terms</strong> and{' '}
                <strong className="text-[#7C3AED]">Privacy Policy</strong>. I confirm all submitted documents, shop address, electricity bill, live cropped photo, and digital signature are authentic.
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E7CED9] px-5 py-2.5 text-xs font-semibold text-[#5A4B51]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#7C3AED] via-[#E91E63] to-[#F59E0B] px-8 py-3.5 text-sm font-bold text-white shadow-lg hover:opacity-95 disabled:opacity-60 sm:flex-none"
              >
                {submitting ? 'Submitting KYC...' : 'Submit for Verification'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </form>

      {/* Live Camera + Interactive Cropper Modal */}
      <CameraCropModal
        open={Boolean(cameraTarget)}
        title={cameraTarget?.title || 'Capture Photo'}
        subtitle={cameraTarget?.subtitle}
        aspectRatio={cameraTarget?.aspectRatio || '1:1'}
        initialFacing={cameraTarget?.facing || 'user'}
        onClose={() => setCameraTarget(null)}
        onCapture={(dataUrl, fileName) => {
          if (cameraTarget) {
            attachAsset(cameraTarget.field, dataUrl, fileName);
          }
        }}
      />
    </div>
  );
}
