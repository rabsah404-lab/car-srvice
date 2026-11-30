import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { z } from 'zod';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { DecodedIdToken } from 'firebase-admin/auth';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const firebaseConfig = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf-8')
) as { projectId: string };

// Initialize Firebase Admin for stateless ID token verification (requires no IAM)
const adminApp = getApps().length
  ? getApp()
  : initializeApp({
      projectId: firebaseConfig.projectId,
    });
const adminAuth = getAuth(adminApp);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Cache static webp automotive assets aggressively so repeat navigations load instantaneously
app.use('/src/assets/images', (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
  next();
});

// Simple sliding-window rate limiter for API endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${ip}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (bucket.count >= maxRequests) {
      return res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
    }
    bucket.count += 1;
    return next();
  };
}

interface AuthedRequest extends Request {
  authUser?: DecodedIdToken;
}

async function requireFirebaseAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  const idToken = header.slice('Bearer '.length).trim();
  if (!idToken) {
    return res.status(401).json({ error: 'Missing authentication token.' });
  }
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    req.authUser = decoded;
    return next();
  } catch (err) {
    console.error('Token verification failed:', err);
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'DreamonX Oman API',
    currency: 'OMR',
    timezone: 'Asia/Muscat',
    timestamp: new Date().toISOString(),
  });
});

// Public capability discovery (no secrets leaked)
app.get('/api/payments/config', (_req: Request, res: Response) => {
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
  const emailConfigured = Boolean(process.env.RESEND_API_KEY?.trim());
  res.json({
    onlinePaymentsConfigured: stripeConfigured,
    provider: stripeConfigured ? 'stripe' : 'none',
    currency: 'OMR',
    cashOnServiceAvailable: true,
    emailProviderConfigured: emailConfigured,
    missingEnvVars: stripeConfigured ? [] : ['STRIPE_SECRET_KEY'],
  });
});

const createIntentSchema = z.object({
  bookingId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  amountOmr: z.number().min(0.5).max(50000).optional(),
  amountUsd: z.number().min(0.5).max(50000).optional(),
  description: z.string().min(2).max(200),
});

// Create server-side Stripe PaymentIntent when STRIPE_SECRET_KEY is configured (OMR uses 1000 baisa minor units)
app.post(
  '/api/payments/create-intent',
  rateLimit(20, 60_000),
  requireFirebaseAuth,
  async (req: AuthedRequest, res: Response) => {
    const parsed = createIntentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid payment payload.', issues: parsed.error.issues });
    }

    const amountOmr = parsed.data.amountOmr ?? parsed.data.amountUsd;
    if (!amountOmr || amountOmr < 0.5) {
      return res.status(400).json({ error: 'amountOmr must be at least 0.500 OMR.' });
    }

    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (!stripeKey) {
      return res.status(503).json({
        configured: false,
        error:
          'Online card checkout requires STRIPE_SECRET_KEY configured on the server. Please pay by Cash / Card at Workshop.',
      });
    }

    try {
      // Stripe zero/three-decimal rule for OMR: 1 OMR = 1000 baisa
      const amountBaisa = Math.round(amountOmr * 1000);
      const body = new URLSearchParams({
        amount: String(amountBaisa),
        currency: 'omr',
        description: parsed.data.description,
        'metadata[bookingId]': parsed.data.bookingId,
        'metadata[uid]': req.authUser?.uid || '',
      });

      const stripeRes = await fetch('https://api.stripe.com/v1/payment_intents', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });

      const stripeJson = (await stripeRes.json()) as {
        id?: string;
        client_secret?: string;
        status?: string;
        error?: { message?: string };
      };

      if (!stripeRes.ok || !stripeJson.id) {
        return res.status(502).json({
          error: stripeJson.error?.message || 'Unable to initialize payment intent.',
        });
      }

      return res.json({
        configured: true,
        currency: 'OMR',
        paymentIntentId: stripeJson.id,
        clientSecret: stripeJson.client_secret,
        status: stripeJson.status,
      });
    } catch (err) {
      console.error('Payment intent error:', err);
      return res.status(500).json({ error: 'Payment service temporarily unavailable.' });
    }
  }
);

const verifyPaymentSchema = z.object({
  paymentIntentId: z.string().min(4).max(128).regex(/^[a-zA-Z0-9_-]+$/),
});

// Verify payment result directly against Stripe server API
app.post(
  '/api/payments/verify',
  rateLimit(30, 60_000),
  requireFirebaseAuth,
  async (req: AuthedRequest, res: Response) => {
    const parsed = verifyPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid paymentIntentId.' });
    }

    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (!stripeKey) {
      return res.status(503).json({
        configured: false,
        verified: false,
        error: 'Online payment verification requires STRIPE_SECRET_KEY.',
      });
    }

    try {
      const stripeRes = await fetch(
        `https://api.stripe.com/v1/payment_intents/${encodeURIComponent(parsed.data.paymentIntentId)}`,
        {
          headers: { Authorization: `Bearer ${stripeKey}` },
        }
      );
      const data = (await stripeRes.json()) as {
        id?: string;
        status?: string;
        amount?: number;
        currency?: string;
        metadata?: { uid?: string; bookingId?: string };
      };
      if (!stripeRes.ok || !data.id) {
        return res.status(404).json({ verified: false, error: 'Payment intent not found.' });
      }
      if (data.metadata?.uid && data.metadata.uid !== req.authUser?.uid) {
        return res.status(403).json({ verified: false, error: 'Payment ownership mismatch.' });
      }
      return res.json({
        configured: true,
        verified: data.status === 'succeeded',
        status: data.status,
        currency: data.currency || 'omr',
        amountBaisa: data.amount,
      });
    } catch (err) {
      console.error('Payment verify error:', err);
      return res.status(500).json({ verified: false, error: 'Verification failed.' });
    }
  }
);

const emailNotifySchema = z.object({
  to: z.string().email().max(254),
  subject: z.string().min(2).max(160),
  text: z.string().min(2).max(2000),
});

// Configurable email notification endpoint (uses Resend API when RESEND_API_KEY is set)
app.post(
  '/api/notifications/email',
  rateLimit(25, 60_000),
  requireFirebaseAuth,
  async (req: AuthedRequest, res: Response) => {
    const parsed = emailNotifySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid email notification payload.' });
    }

    const resendKey = process.env.RESEND_API_KEY?.trim();
    const fromEmail = process.env.EMAIL_FROM?.trim() || 'DreamonX Oman <onboarding@resend.dev>';
    if (!resendKey) {
      return res.json({
        sent: false,
        providerConfigured: false,
        channel: 'in-app-only',
        message: 'Email provider not configured; in-app notification saved.',
      });
    }

    try {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [parsed.data.to],
          subject: parsed.data.subject,
          text: parsed.data.text,
        }),
      });
      if (!resendRes.ok) {
        const errBody = await resendRes.text();
        console.error('Resend error:', errBody);
        return res
          .status(502)
          .json({ sent: false, providerConfigured: true, error: 'Email delivery failed.' });
      }
      return res.json({ sent: true, providerConfigured: true });
    } catch (err) {
      console.error('Email dispatch error:', err);
      return res
        .status(500)
        .json({ sent: false, providerConfigured: true, error: 'Email dispatch error.' });
    }
  }
);

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DreamonX server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
