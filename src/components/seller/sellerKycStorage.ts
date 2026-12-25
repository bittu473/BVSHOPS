export interface SellerLocationData {
  lat: number;
  lng: number;
  address: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
}

export interface ElectricityBillData {
  provider: string;
  consumerNumber: string;
  billingName: string;
  billingAddress: string;
  documentDataUrl: string;
  documentName: string;
}

export interface SellerDocumentAsset {
  dataUrl: string;
  fileName: string;
  capturedAt: string;
}

export interface SellerKycRecord {
  uid: string;
  shopName: string;
  ownerName: string;
  email: string;
  phone: string;
  storeCategory: string;
  tagline: string;

  // Tax & Bank
  gstNumber: string;
  panNumber: string;
  bankAccountNumber: string;
  bankHolderName: string;
  bankName: string;
  ifscCode: string;
  upiId: string;

  // Mandatory Aadhaar (masked last-4 only — never store full 12-digit number)
  aadhaarLast4: string;
  aadhaarHolderName: string;
  aadhaarDoc?: SellerDocumentAsset;

  // Required Documents
  panDoc?: SellerDocumentAsset;
  gstDoc?: SellerDocumentAsset;
  cancelledChequeDoc?: SellerDocumentAsset;
  electricityBill: ElectricityBillData;

  // Photos (25% / passport live camera cropped photo + Storefront photo)
  ownerPhoto?: SellerDocumentAsset;
  storePhoto?: SellerDocumentAsset;

  // Digital Signature (drawn or uploaded)
  signatureDataUrl?: string;
  signatureMethod?: 'drawn' | 'uploaded';
  signatureFileName?: string;

  // Mandatory Store Map Location
  location: SellerLocationData;

  // Submission status
  acceptedTerms: boolean;
  submittedAt?: string;
  verificationStatus: 'draft' | 'submitted' | 'verified';
}

export const DEFAULT_LOCATION: SellerLocationData = {
  lat: 24.5349,
  lng: 84.0064,
  address: 'Main Market Road, Japla',
  landmark: 'Near City Chowk',
  city: 'Jopla',
  state: 'Jharkhand',
  pincode: '822116',
};

export const ELECTRICITY_PROVIDERS = [
  'JBVNL (Jharkhand Bijli Vitran Nigam)',
  'BSPHCL / NBPDCL / SBPDCL (Bihar)',
  'UPPCL (Uttar Pradesh)',
  'BSES Rajdhani / Yamuna (Delhi)',
  'Tata Power / Adani Electricity',
  'MSEDCL (Maharashtra)',
  'WBSEDCL (West Bengal)',
  'BESCOM (Karnataka)',
  'TANGEDCO (Tamil Nadu)',
  'Other State Electricity Board',
];

export function createDefaultSellerKyc(uid: string, defaults?: Partial<SellerKycRecord>): SellerKycRecord {
  return {
    uid,
    shopName: defaults?.shopName || '',
    ownerName: defaults?.ownerName || '',
    email: defaults?.email || '',
    phone: defaults?.phone || '',
    storeCategory: defaults?.storeCategory || 'All Beauty',
    tagline: defaults?.tagline || 'Genuine BV Shop Beauty Essentials',
    gstNumber: defaults?.gstNumber || '',
    panNumber: defaults?.panNumber || '',
    bankAccountNumber: defaults?.bankAccountNumber || '',
    bankHolderName: defaults?.bankHolderName || defaults?.ownerName || '',
    bankName: defaults?.bankName || '',
    ifscCode: defaults?.ifscCode || '',
    upiId: defaults?.upiId || '',
    aadhaarLast4: defaults?.aadhaarLast4 || '',
    aadhaarHolderName: defaults?.aadhaarHolderName || defaults?.ownerName || '',
    aadhaarDoc: defaults?.aadhaarDoc,
    panDoc: defaults?.panDoc,
    gstDoc: defaults?.gstDoc,
    cancelledChequeDoc: defaults?.cancelledChequeDoc,
    electricityBill: defaults?.electricityBill || {
      provider: ELECTRICITY_PROVIDERS[0],
      consumerNumber: '',
      billingName: defaults?.ownerName || '',
      billingAddress: '',
      documentDataUrl: '',
      documentName: '',
    },
    ownerPhoto: defaults?.ownerPhoto,
    storePhoto: defaults?.storePhoto,
    signatureDataUrl: defaults?.signatureDataUrl,
    signatureMethod: defaults?.signatureMethod,
    signatureFileName: defaults?.signatureFileName,
    location: defaults?.location || DEFAULT_LOCATION,
    acceptedTerms: defaults?.acceptedTerms ?? false,
    submittedAt: defaults?.submittedAt,
    verificationStatus: defaults?.verificationStatus || 'draft',
  };
}

function storageKey(uid: string): string {
  return `bv_seller_kyc_${uid}`;
}

export function loadSellerKyc(uid: string): SellerKycRecord | null {
  try {
    const raw = localStorage.getItem(storageKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SellerKycRecord>;
    return createDefaultSellerKyc(uid, parsed);
  } catch {
    return null;
  }
}

export function saveSellerKyc(record: SellerKycRecord): boolean {
  try {
    localStorage.setItem(storageKey(record.uid), JSON.stringify(record));
    return true;
  } catch {
    // Handle storage quota gracefully if user attaches very large files
    return false;
  }
}

export function getKycCompletionChecks(kyc: SellerKycRecord | null): {
  label: string;
  key: string;
  done: boolean;
  mandatory: boolean;
}[] {
  if (!kyc) {
    return [
      { key: 'ownerPhoto', label: 'Owner Live Photo (25% / Passport)', done: false, mandatory: true },
      { key: 'storePhoto', label: 'Storefront Photo', done: false, mandatory: true },
      { key: 'location', label: 'Store Map Location Pin', done: false, mandatory: true },
      { key: 'gst', label: 'GST Number & Certificate', done: false, mandatory: true },
      { key: 'pan', label: 'PAN Card Document', done: false, mandatory: true },
      { key: 'aadhaar', label: 'Aadhaar (UIDAI Verified Doc)', done: false, mandatory: true },
      { key: 'electricity', label: 'Electricity Bill (Bijali Bill)', done: false, mandatory: true },
      { key: 'signature', label: 'Digital Signature', done: false, mandatory: true },
    ];
  }

  return [
    { key: 'ownerPhoto', label: 'Owner Live Photo (25% / Passport)', done: Boolean(kyc.ownerPhoto?.dataUrl), mandatory: true },
    { key: 'storePhoto', label: 'Storefront Photo', done: Boolean(kyc.storePhoto?.dataUrl), mandatory: true },
    {
      key: 'location',
      label: 'Store Map Location Pin',
      done: Boolean(kyc.location.address.trim() && kyc.location.pincode.trim().length >= 6),
      mandatory: true,
    },
    {
      key: 'gst',
      label: 'GST Number & Certificate',
      done: Boolean(kyc.gstNumber.trim().length >= 15 && kyc.gstDoc?.dataUrl),
      mandatory: true,
    },
    {
      key: 'pan',
      label: 'PAN Card Document',
      done: Boolean(kyc.panNumber.trim().length === 10 && kyc.panDoc?.dataUrl),
      mandatory: true,
    },
    {
      key: 'aadhaar',
      label: 'Aadhaar (UIDAI Verified Doc)',
      done: Boolean(kyc.aadhaarLast4.trim().length === 4 && kyc.aadhaarDoc?.dataUrl),
      mandatory: true,
    },
    {
      key: 'electricity',
      label: 'Electricity Bill (Bijali Bill)',
      done: Boolean(
        kyc.electricityBill.consumerNumber.trim().length >= 4 &&
          kyc.electricityBill.billingAddress.trim().length >= 6 &&
          kyc.electricityBill.documentDataUrl
      ),
      mandatory: true,
    },
    { key: 'signature', label: 'Digital Signature', done: Boolean(kyc.signatureDataUrl), mandatory: true },
  ];
}

export function validateGstin(gst: string): boolean {
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gst.trim().toUpperCase());
}

export function validatePan(pan: string): boolean {
  return /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan.trim().toUpperCase());
}

export function validateIfsc(ifsc: string): boolean {
  return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc.trim().toUpperCase());
}

export async function compressImageFileToDataUrl(file: File, maxDim = 920, quality = 0.78): Promise<string> {
  if (file.type === 'application/pdf') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read file'));
      reader.readAsDataURL(file);
    });
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}
