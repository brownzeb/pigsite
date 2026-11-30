import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { UPLOADS_DIR } from './server/store.ts';

const PORT = Number(process.env.PORT || 3000);
const ADMIN_EMAIL = 'thomaspascal079@gmail.com';
const FIREBASE_CONFIG_PATH = path.resolve(process.cwd(), 'firebase-applet-config.json');

function getFirebaseApiKey(): string {
  try {
    const raw = fs.readFileSync(FIREBASE_CONFIG_PATH, 'utf8');
    const parsed = JSON.parse(raw) as { apiKey?: string };
    return parsed.apiKey || '';
  } catch {
    return '';
  }
}

async function verifyFirebaseAdminIdToken(idToken: string): Promise<boolean> {
  const apiKey = getFirebaseApiKey();
  if (!apiKey || !idToken) return false;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return false;
    const data = (await resp.json()) as {
      users?: { email?: string; emailVerified?: boolean; disabled?: boolean }[];
    };
    const user = data.users?.[0];
    if (!user || user.disabled) return false;
    return (
      user.emailVerified === true &&
      typeof user.email === 'string' &&
      user.email.toLowerCase() === ADMIN_EMAIL
    );
  } catch {
    return false;
  }
}

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authorization required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const ok = await verifyFirebaseAdminIdToken(token);
  if (!ok) {
    res.status(401).json({ error: 'Verified farm admin sign-in required.' });
    return;
  }
  next();
}

function sanitizeText(val: unknown, maxLen = 400): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function detectImageExtension(buf: Buffer): 'webp' | 'jpg' | 'png' | null {
  if (buf.length < 12) return null;
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return 'png';
  }
  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));
  app.use(
    '/images',
    express.static(path.resolve(process.cwd(), 'public/images'), { maxAge: '7d' })
  );

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/orders/receipt', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const dataBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64 : '';
    if (!dataBase64) {
      res.status(400).json({ error: 'No payment receipt file provided.' });
      return;
    }
    const base64Clean = dataBase64.includes(',')
      ? dataBase64.split(',').pop() || ''
      : dataBase64;
    const buffer = Buffer.from(base64Clean, 'base64');
    if (buffer.length === 0 || buffer.length > 3 * 1024 * 1024) {
      res.status(400).json({ error: 'Payment receipt image must be under 3 MB.' });
      return;
    }
    const ext = detectImageExtension(buffer);
    if (!ext) {
      res.status(400).json({
        error: 'Unsupported receipt format. Upload a JPEG, PNG, or WebP screenshot/photo.',
      });
      return;
    }
    const safeName = `receipt-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    const resolvedPath = path.resolve(UPLOADS_DIR, safeName);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    fs.writeFileSync(resolvedPath, buffer);
    res.status(201).json({ url: `/uploads/${safeName}` });
  });

  // --- Admin Protected Image Upload (optimized binary stored safely in /uploads) ---
  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const dataBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64 : '';
    const rawPrefix = sanitizeText(body.prefix || 'farm-photo', 40)
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '');

    if (!dataBase64) {
      res.status(400).json({ error: 'No image payload received.' });
      return;
    }

    const base64Clean = dataBase64.includes(',')
      ? dataBase64.split(',').pop() || ''
      : dataBase64;
    const buffer = Buffer.from(base64Clean, 'base64');
    if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'Optimized image must be under 4 MB.' });
      return;
    }

    const ext = detectImageExtension(buffer);
    if (!ext) {
      res.status(400).json({
        error: 'Unsupported file format. Upload JPEG, PNG, or WebP images.',
      });
      return;
    }

    const safeName = `${rawPrefix || 'photo'}-${Date.now()}-${crypto
      .randomBytes(4)
      .toString('hex')}.${ext}`;
    const resolvedPath = path.resolve(UPLOADS_DIR, safeName);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }

    fs.writeFileSync(resolvedPath, buffer);
    res.status(201).json({
      url: `/uploads/${safeName}`,
      bytes: buffer.length,
      format: ext,
    });
  });


  // --- Vite / Static SPA Serving ---
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { maxAge: '7d' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`OgunGreen Farms server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
