export interface RazorpayConfigStatus {
  configured: boolean;
  keyId: string | null;
  mode: 'live' | 'test' | 'unconfigured';
}

export interface RazorpaySuccessPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutInstance {
  open: () => void;
  on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void;
}

interface RazorpayConstructor {
  new (options: Record<string, unknown>): RazorpayCheckoutInstance;
}

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

export interface BackendHealthStatus {
  ok: boolean;
  service: string;
  timestamp: string;
  razorpayConfigured: boolean;
  firebaseProject: string;
}

export async function fetchBackendHealth(): Promise<BackendHealthStatus | null> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return null;
    return (await res.json()) as BackendHealthStatus;
  } catch {
    return null;
  }
}

export async function fetchRazorpayConfig(): Promise<RazorpayConfigStatus> {
  try {
    const res = await fetch('/api/payments/razorpay/config');
    if (!res.ok) {
      return { configured: false, keyId: null, mode: 'unconfigured' };
    }
    return (await res.json()) as RazorpayConfigStatus;
  } catch {
    return { configured: false, keyId: null, mode: 'unconfigured' };
  }
}

let scriptPromise: Promise<boolean> | null = null;

export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(true);
  }
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

export async function openRazorpayCheckout(params: {
  amountInr: number;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  receipt: string;
}): Promise<{
  verified: boolean;
  razorpayOrderId: string;
  razorpayPaymentId: string;
}> {
  const scriptReady = await loadRazorpayScript();
  if (!scriptReady || !window.Razorpay) {
    throw new Error('Could not load Razorpay Checkout SDK. Check your internet connection.');
  }

  const createRes = await fetch('/api/payments/razorpay/create-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amountInr: params.amountInr,
      receipt: params.receipt,
      customerName: params.customerName,
    }),
  });
  const createJson = (await createRes.json()) as {
    orderId?: string;
    amount?: number;
    currency?: string;
    keyId?: string;
    message?: string;
  };
  if (!createRes.ok || !createJson.orderId || !createJson.keyId) {
    throw new Error(createJson.message || 'Could not initiate Razorpay payment order.');
  }

  const paymentPayload = await new Promise<RazorpaySuccessPayload>((resolve, reject) => {
    const rzp = new window.Razorpay!({
      key: createJson.keyId,
      amount: createJson.amount,
      currency: createJson.currency || 'INR',
      name: 'BV Shop',
      description: 'Beauty Commerce Order',
      order_id: createJson.orderId,
      prefill: {
        name: params.customerName,
        email: params.customerEmail || '',
        contact: params.customerPhone,
      },
      theme: { color: '#D41B5B' },
      modal: {
        ondismiss: () => reject(new Error('Payment window closed before completion.')),
      },
      handler: (response: RazorpaySuccessPayload) => {
        resolve(response);
      },
    });
    rzp.on('payment.failed', (failure) => {
      reject(new Error(failure?.error?.description || 'Razorpay payment failed.'));
    });
    rzp.open();
  });

  const verifyRes = await fetch('/api/payments/razorpay/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(paymentPayload),
  });
  const verifyJson = (await verifyRes.json()) as {
    verified?: boolean;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
  };
  if (!verifyRes.ok || !verifyJson.verified || !verifyJson.razorpayOrderId || !verifyJson.razorpayPaymentId) {
    throw new Error('Payment signature verification failed. Please contact support.');
  }

  return {
    verified: true,
    razorpayOrderId: verifyJson.razorpayOrderId,
    razorpayPaymentId: verifyJson.razorpayPaymentId,
  };
}
