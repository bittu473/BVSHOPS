import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function getRazorpayKeys(): { keyId: string; keySecret: string; configured: boolean } {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  return {
    keyId,
    keySecret,
    configured: Boolean(keyId && keySecret),
  };
}

function safeEqualHex(expectedHex: string, receivedHex: string): boolean {
  if (!expectedHex || !receivedHex || expectedHex.length !== receivedHex.length) {
    return false;
  }
  try {
    return crypto.timingSafeEqual(Buffer.from(expectedHex, 'hex'), Buffer.from(receivedHex, 'hex'));
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers for API responses
  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Live backend + integration health endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    const rzp = getRazorpayKeys();
    res.json({
      ok: true,
      service: 'bv-shop-backend',
      timestamp: new Date().toISOString(),
      razorpayConfigured: rzp.configured,
      firebaseProject: 'sonic-glazing-469014-j0',
    });
  });

  // Public Razorpay key info (never exposes secret!)
  app.get('/api/payments/razorpay/config', (_req: Request, res: Response) => {
    const rzp = getRazorpayKeys();
    res.json({
      configured: rzp.configured,
      keyId: rzp.configured ? rzp.keyId : null,
      mode: rzp.keyId.startsWith('rzp_live_') ? 'live' : rzp.configured ? 'test' : 'unconfigured',
    });
  });

  // Create Razorpay order on server using secret credentials
  app.post('/api/payments/razorpay/create-order', async (req: Request, res: Response) => {
    const rzp = getRazorpayKeys();
    if (!rzp.configured) {
      res.status(503).json({
        error: 'RAZORPAY_NOT_CONFIGURED',
        message: 'Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings → Secrets to activate live Razorpay Checkout.',
      });
      return;
    }

    const rawAmount = Number(req.body?.amountInr);
    const receiptRaw = typeof req.body?.receipt === 'string' ? req.body.receipt : `bv_${Date.now()}`;
    const customerName = typeof req.body?.customerName === 'string' ? req.body.customerName.trim().slice(0, 80) : '';
    const receipt = receiptRaw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || `bv_${Date.now()}`;

    if (!Number.isFinite(rawAmount) || rawAmount < 1 || rawAmount > 500000) {
      res.status(400).json({ error: 'INVALID_AMOUNT', message: 'Order amount must be between ₹1 and ₹5,00,000.' });
      return;
    }

    const amountPaise = Math.round(rawAmount * 100);
    const authHeader = `Basic ${Buffer.from(`${rzp.keyId}:${rzp.keySecret}`).toString('base64')}`;

    try {
      const response = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt,
          notes: {
            source: 'BV Shop Beauty Commerce',
            customerName,
          },
        }),
      });

      const data = (await response.json()) as Record<string, unknown>;
      if (!response.ok || typeof data.id !== 'string') {
        const apiError =
          typeof data.error === 'object' && data.error !== null && 'description' in data.error
            ? String((data.error as { description: unknown }).description)
            : 'Unable to create Razorpay order.';
        res.status(502).json({ error: 'RAZORPAY_ORDER_FAILED', message: apiError });
        return;
      }

      res.json({
        orderId: data.id,
        amount: data.amount,
        currency: data.currency || 'INR',
        keyId: rzp.keyId,
      });
    } catch {
      res.status(502).json({
        error: 'RAZORPAY_NETWORK_ERROR',
        message: 'Could not reach Razorpay API. Please retry in a moment.',
      });
    }
  });

  // Verify Razorpay HMAC-SHA256 payment signature on server
  app.post('/api/payments/razorpay/verify', (req: Request, res: Response) => {
    const rzp = getRazorpayKeys();
    if (!rzp.configured) {
      res.status(503).json({ error: 'RAZORPAY_NOT_CONFIGURED', verified: false });
      return;
    }

    const razorpayOrderId = typeof req.body?.razorpay_order_id === 'string' ? req.body.razorpay_order_id.trim() : '';
    const razorpayPaymentId = typeof req.body?.razorpay_payment_id === 'string' ? req.body.razorpay_payment_id.trim() : '';
    const razorpaySignature = typeof req.body?.razorpay_signature === 'string' ? req.body.razorpay_signature.trim() : '';

    if (
      !/^order_[a-zA-Z0-9]+$/.test(razorpayOrderId) ||
      !/^pay_[a-zA-Z0-9]+$/.test(razorpayPaymentId) ||
      !/^[a-fA-F0-9]{64}$/.test(razorpaySignature)
    ) {
      res.status(400).json({ error: 'INVALID_PAYMENT_PAYLOAD', verified: false });
      return;
    }

    const expectedSignature = crypto
      .createHmac('sha256', rzp.keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    const verified = safeEqualHex(expectedSignature.toLowerCase(), razorpaySignature.toLowerCase());
    if (!verified) {
      res.status(400).json({ error: 'SIGNATURE_MISMATCH', verified: false });
      return;
    }

    res.json({
      verified: true,
      razorpayOrderId,
      razorpayPaymentId,
    });
  });

  // Real Indian Pincode Check (including 847211 Madhubani, Bihar) via India Post API + safe fallback
  const PINCODE_FALLBACK: Record<string, { city: string; district: string; state: string; days: number; cod: boolean }> = {
    '845418': { city: 'Shikarganj, Motihari', district: 'East Champaran', state: 'Bihar', days: 2, cod: true },
    '845401': { city: 'Motihari', district: 'East Champaran', state: 'Bihar', days: 2, cod: true },
    '847211': { city: 'Madhubani', district: 'Madhubani', state: 'Bihar', days: 3, cod: true },
    '847212': { city: 'Madhubani', district: 'Madhubani', state: 'Bihar', days: 3, cod: true },
    '822116': { city: 'Japla', district: 'Palamu', state: 'Jharkhand', days: 2, cod: true },
    '800001': { city: 'Patna', district: 'Patna', state: 'Bihar', days: 2, cod: true },
    '846004': { city: 'Darbhanga', district: 'Darbhanga', state: 'Bihar', days: 3, cod: true },
    '834001': { city: 'Ranchi', district: 'Ranchi', state: 'Jharkhand', days: 2, cod: true },
    '110001': { city: 'New Delhi', district: 'Central Delhi', state: 'Delhi', days: 3, cod: true },
    '400001': { city: 'Mumbai', district: 'Mumbai', state: 'Maharashtra', days: 4, cod: true },
    '560001': { city: 'Bengaluru', district: 'Bengaluru', state: 'Karnataka', days: 4, cod: true },
    '700001': { city: 'Kolkata', district: 'Kolkata', state: 'West Bengal', days: 3, cod: true },
  };

  function calcDeliveryDays(pin: string, state: string): number {
    if (pin.startsWith('822')) return 2;
    if (pin.startsWith('800') || pin.startsWith('834')) return 2;
    if (pin.startsWith('847') || pin.startsWith('846') || state === 'Bihar' || state === 'Jharkhand') return 3;
    if (pin.startsWith('110') || pin.startsWith('700')) return 3;
    return 4;
  }

  function formatEtaDate(daysFromNow: number): string {
    const d = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
    return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  app.get('/api/pincode/:pin', async (req: Request, res: Response) => {
    const pin = String(req.params.pin || '').trim();
    if (!/^[1-9][0-9]{5}$/.test(pin)) {
      res.status(400).json({
        serviceable: false,
        error: 'INVALID_PINCODE',
        message: 'Please enter a valid 6-digit Indian pincode (e.g., 847211).',
      });
      return;
    }

    const fallback = PINCODE_FALLBACK[pin];
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const apiRes = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (apiRes.ok) {
        const rows = (await apiRes.json()) as {
          Status?: string;
          PostOffice?: { Name?: string; District?: string; State?: string }[];
        }[];
        const first = rows?.[0];
        const office = first?.PostOffice?.[0];
        if (first?.Status === 'Success' && office?.District && office?.State) {
          const days = fallback?.days ?? calcDeliveryDays(pin, office.State);
          res.json({
            pincode: pin,
            serviceable: true,
            city: office.Name || office.District,
            district: office.District,
            state: office.State,
            codAvailable: true,
            expressAvailable: days <= 3,
            estimatedDays: days,
            estimatedDate: formatEtaDate(days),
            source: 'India Post',
          });
          return;
        }
      }
    } catch {
      // Fall through to local verified table if external lookup times out
    }

    if (fallback) {
      res.json({
        pincode: pin,
        serviceable: true,
        city: fallback.city,
        district: fallback.district,
        state: fallback.state,
        codAvailable: fallback.cod,
        expressAvailable: fallback.days <= 3,
        estimatedDays: fallback.days,
        estimatedDate: formatEtaDate(fallback.days),
        source: 'BV Shop Network',
      });
      return;
    }

    // Valid Indian pincode format fallback estimate
    const defaultDays = calcDeliveryDays(pin, '');
    res.json({
      pincode: pin,
      serviceable: true,
      city: `PIN ${pin}`,
      district: 'India',
      state: 'Pan-India Delivery',
      codAvailable: true,
      expressAvailable: defaultDays <= 3,
      estimatedDays: defaultDays,
      estimatedDate: formatEtaDate(defaultDays),
      source: 'BV Shop Estimate',
    });
  });

  // Explicit 404 for unknown API routes so they never fall through to SPA HTML
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API_NOT_FOUND' });
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BV Shop server running on http://0.0.0.0:${PORT} (${IS_PROD ? 'production' : 'development'})`);
  });
}

void startServer();
