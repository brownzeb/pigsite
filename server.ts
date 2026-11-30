import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  loadAdminAuth,
  loadDatabase,
  saveAdminAuth,
  saveDatabase,
  UPLOADS_DIR,
} from './server/store.ts';
import type {
  FeedOrder,
  FeedProduct,
  GalleryPhoto,
  LivestockInquiry,
  PigListing,
  SiteConfig,
} from './src/types/farm.ts';

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const DELIVERY_FEES: Record<string, number> = {
  'Farm Pickup (Abeokuta–Sagamu)': 0,
  'Ogun State (Abeokuta / Sagamu / Ijebu)': 8500,
  'Lagos Mainland / Ikorodu / Epe': 14000,
  'Lagos Island / Lekki / Ajah': 18500,
  'Ibadan / Oyo State Corridor': 15000,
};

function signToken(payload: { role: 'admin'; exp: number }): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as { role?: string; exp?: number };
    if (parsed.role !== 'admin') return false;
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return false;
    return true;
  } catch {
    return false;
  }
}

function verifyPasswordAgainstEnv(input: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authorization required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!verifyToken(token)) {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
    return;
  }
  next();
}

function sanitizeText(val: unknown, maxLen = 400): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isSafeImageUrl(url: string): boolean {
  return (
    url.startsWith('/images/farm/') ||
    url.startsWith('/uploads/')
  );
}

function detectImageExtension(buf: Buffer): 'webp' | 'jpg' | 'png' | null {
  if (buf.length < 12) return null;
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  // PNG: 89 50 4E 47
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

  app.get('/api/farm-data', (_req, res) => {
    const db = loadDatabase();
    res.json({
      pigs: db.pigs,
      feeds: db.feeds,
      gallery: db.gallery,
      siteConfig: db.siteConfig,
      deliveryZones: Object.entries(DELIVERY_FEES).map(([zone, feeNaira]) => ({
        zone,
        feeNaira,
      })),
    });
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
      res.status(400).json({ error: 'Unsupported receipt format. Upload a JPEG, PNG, or WebP screenshot/photo.' });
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

  app.post('/api/orders', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const customerName = sanitizeText(body.customerName, 120);
    const customerPhone = sanitizeText(body.customerPhone, 40);
    const deliveryZone = sanitizeText(body.deliveryZone, 120);
    const deliveryAddress = sanitizeText(body.deliveryAddress, 240);
    const paymentMethod = sanitizeText(body.paymentMethod, 40);
    const transferReference = sanitizeText(body.transferReference, 80);
    const receiptImageUrl = sanitizeText(body.receiptImageUrl, 300);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !customerPhone || !deliveryZone || rawItems.length === 0) {
      res.status(400).json({ error: 'Please complete customer name, phone, delivery zone, and cart items.' });
      return;
    }

    if (
      paymentMethod !== 'Pay on Delivery' &&
      paymentMethod !== 'Bank Transfer' &&
      paymentMethod !== 'Farm Pickup'
    ) {
      res.status(400).json({ error: 'Unsupported payment method.' });
      return;
    }

    if (receiptImageUrl && !receiptImageUrl.startsWith('/uploads/')) {
      res.status(400).json({ error: 'Invalid payment receipt URL.' });
      return;
    }

    if (paymentMethod === 'Bank Transfer' && !receiptImageUrl && !transferReference) {
      res.status(400).json({
        error: 'For Bank Transfer, please upload your payment receipt or enter your transfer reference.',
      });
      return;
    }

    const db = loadDatabase();
    const orderItems: FeedOrder['items'] = [];
    let subtotal = 0;

    for (const entry of rawItems) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      const feedId = sanitizeText(e.feedId, 80);
      const quantity = Math.floor(Number(e.quantity || 0));
      if (!feedId || !Number.isFinite(quantity) || quantity <= 0 || quantity > 500) {
        res.status(400).json({ error: 'Invalid cart item quantity.' });
        return;
      }
      const feed = db.feeds.find((f) => f.id === feedId);
      if (!feed) {
        res.status(404).json({ error: `Feed product not found: ${feedId}` });
        return;
      }
      if (feed.bagsInStock < quantity) {
        res.status(400).json({
          error: `Only ${feed.bagsInStock} bags available for ${feed.name}.`,
        });
        return;
      }
      orderItems.push({
        feedId: feed.id,
        name: feed.name,
        bagWeightKg: feed.bagWeightKg,
        quantity,
        unitPriceNaira: feed.priceNaira,
      });
      subtotal += feed.priceNaira * quantity;
      feed.bagsInStock -= quantity;
    }

    const deliveryFeeNaira = DELIVERY_FEES[deliveryZone] ?? 12000;
    const orderNumber = `OGF-${1050 + db.orders.length}`;
    const order: FeedOrder = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      orderNumber,
      customerName,
      customerPhone,
      deliveryZone,
      deliveryAddress: deliveryAddress || deliveryZone,
      paymentMethod,
      transferReference: transferReference || undefined,
      receiptImageUrl: receiptImageUrl || undefined,
      items: orderItems,
      deliveryFeeNaira,
      totalNaira: subtotal + deliveryFeeNaira,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };

    db.orders.unshift(order);
    saveDatabase(db);
    res.status(201).json({ order });
  });

  app.post('/api/inquiries', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const pigId = sanitizeText(body.pigId, 80);
    const buyerName = sanitizeText(body.buyerName, 120);
    const buyerPhone = sanitizeText(body.buyerPhone, 40);
    const buyerLocation = sanitizeText(body.buyerLocation, 140);
    const preferredVisitDate = sanitizeText(body.preferredVisitDate, 30);
    const notes = sanitizeText(body.notes, 500);
    const requestedQuantity = Math.max(1, Math.min(500, Math.floor(Number(body.requestedQuantity || 1))));

    if (!pigId || !buyerName || !buyerPhone) {
      res.status(400).json({ error: 'Name, phone number, and livestock selection are required.' });
      return;
    }

    const db = loadDatabase();
    const pig = db.pigs.find((p) => p.id === pigId);
    if (!pig) {
      res.status(404).json({ error: 'Selected pig listing not found.' });
      return;
    }

    const referenceCode = `INQ-${410 + db.inquiries.length}`;
    const inquiry: LivestockInquiry = {
      id: `inq-${crypto.randomUUID().slice(0, 8)}`,
      referenceCode,
      pigId: pig.id,
      pigName: pig.name,
      pigTagCode: pig.tagCode,
      buyerName,
      buyerPhone,
      buyerLocation: buyerLocation || 'Nigeria',
      preferredVisitDate: preferredVisitDate || 'Flexible',
      requestedQuantity,
      notes,
      status: 'New',
      createdAt: new Date().toISOString(),
    };

    db.inquiries.unshift(inquiry);
    saveDatabase(db);
    res.status(201).json({ inquiry });
  });

  // --- Admin Auth ---
  app.get('/api/admin/auth-status', (req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const authRecord = loadAdminAuth();
    const header = req.headers.authorization || '';
    const authenticated =
      header.startsWith('Bearer ') &&
      verifyToken(header.slice('Bearer '.length).trim());

    res.json({
      envConfigured: Boolean(envPasscode),
      claimed: Boolean(authRecord),
      authenticated,
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode) {
      res.status(403).json({ error: 'Admin passcode is configured via environment secret.' });
      return;
    }
    const existing = loadAdminAuth();
    if (existing) {
      res.status(409).json({ error: 'Admin account has already been claimed. Please sign in.' });
      return;
    }
    const password = sanitizeText((req.body as Record<string, unknown>).password, 128);
    if (password.length < 6) {
      res.status(400).json({ error: 'Choose an admin password with at least 6 characters.' });
      return;
    }
    const saltHex = crypto.randomBytes(16).toString('hex');
    const hashHex = crypto.scryptSync(password, saltHex, 64).toString('hex');
    saveAdminAuth({
      saltHex,
      hashHex,
      claimedAt: new Date().toISOString(),
    });
    const token = signToken({ role: 'admin', exp: Date.now() + 1000 * 60 * 60 * 12 });
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    const password = sanitizeText((req.body as Record<string, unknown>).password, 128);
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode) {
      if (!verifyPasswordAgainstEnv(password, envPasscode)) {
        res.status(401).json({ error: 'Incorrect admin passcode.' });
        return;
      }
      const token = signToken({ role: 'admin', exp: Date.now() + 1000 * 60 * 60 * 12 });
      res.json({ token });
      return;
    }

    const authRecord = loadAdminAuth();
    if (!authRecord) {
      res.status(400).json({ error: 'Admin password has not been claimed yet.' });
      return;
    }
    const candidateBuf = crypto.scryptSync(password, authRecord.saltHex, 64);
    const storedBuf = Buffer.from(authRecord.hashHex, 'hex');
    if (
      candidateBuf.length !== storedBuf.length ||
      !crypto.timingSafeEqual(candidateBuf, storedBuf)
    ) {
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }
    const token = signToken({ role: 'admin', exp: Date.now() + 1000 * 60 * 60 * 12 });
    res.json({ token });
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
      res.status(400).json({ error: 'Unsupported file format. Upload JPEG, PNG, or WebP images.' });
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

  // --- Admin CRUD: Pigs ---
  app.post('/api/admin/pigs', requireAdmin, (req, res) => {
    const b = req.body as Record<string, unknown>;
    const imageUrl = sanitizeText(b.imageUrl, 300);
    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Valid farm image URL is required.' });
      return;
    }
    const db = loadDatabase();
    const pig: PigListing = {
      id: `pig-${crypto.randomUUID().slice(0, 8)}`,
      tagCode: sanitizeText(b.tagCode, 30) || `OG-NEW-${db.pigs.length + 1}`,
      name: sanitizeText(b.name, 140) || 'New Pig Listing',
      breed: (sanitizeText(b.breed, 40) as PigListing['breed']) || 'Crossbred',
      category: (sanitizeText(b.category, 40) as PigListing['category']) || 'growers',
      ageLabel: sanitizeText(b.ageLabel, 40) || '4 Months',
      weightKg: Math.max(1, Number(b.weightKg || 25)),
      sex: (sanitizeText(b.sex, 40) as PigListing['sex']) || 'Mixed Batch',
      quantityAvailable: Math.max(0, Math.floor(Number(b.quantityAvailable || 1))),
      priceNaira: Math.max(1000, Math.round(Number(b.priceNaira || 50000))),
      availability:
        (sanitizeText(b.availability, 30) as PigListing['availability']) || 'Available',
      healthNote: sanitizeText(b.healthNote, 250),
      penLocation: sanitizeText(b.penLocation, 80) || 'Main Piggery Wing',
      description: sanitizeText(b.description, 500),
      imageUrl,
      photoSource: b.photoSource === 'owner_upload' ? 'owner_upload' : 'wikimedia_reference',
      photoAttribution:
        sanitizeText(b.photoAttribution, 200) || 'Uploaded by OgunGreen Farms',
      updatedAt: new Date().toISOString(),
    };
    db.pigs.unshift(pig);
    saveDatabase(db);
    res.status(201).json({ pig });
  });

  app.put('/api/admin/pigs/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const idx = db.pigs.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pig listing not found.' });
      return;
    }
    const current = db.pigs[idx];
    const b = req.body as Record<string, unknown>;
    const nextImg = typeof b.imageUrl === 'string' ? sanitizeText(b.imageUrl, 300) : current.imageUrl;
    if (!isSafeImageUrl(nextImg)) {
      res.status(400).json({ error: 'Invalid image path.' });
      return;
    }

    db.pigs[idx] = {
      ...current,
      tagCode: typeof b.tagCode === 'string' ? sanitizeText(b.tagCode, 30) : current.tagCode,
      name: typeof b.name === 'string' ? sanitizeText(b.name, 140) : current.name,
      breed: (typeof b.breed === 'string' ? sanitizeText(b.breed, 40) : current.breed) as PigListing['breed'],
      category: (typeof b.category === 'string' ? sanitizeText(b.category, 40) : current.category) as PigListing['category'],
      ageLabel: typeof b.ageLabel === 'string' ? sanitizeText(b.ageLabel, 40) : current.ageLabel,
      weightKg: b.weightKg !== undefined ? Math.max(1, Number(b.weightKg)) : current.weightKg,
      quantityAvailable:
        b.quantityAvailable !== undefined
          ? Math.max(0, Math.floor(Number(b.quantityAvailable)))
          : current.quantityAvailable,
      priceNaira:
        b.priceNaira !== undefined ? Math.max(1000, Math.round(Number(b.priceNaira))) : current.priceNaira,
      availability: (typeof b.availability === 'string'
        ? sanitizeText(b.availability, 30)
        : current.availability) as PigListing['availability'],
      healthNote: typeof b.healthNote === 'string' ? sanitizeText(b.healthNote, 250) : current.healthNote,
      penLocation: typeof b.penLocation === 'string' ? sanitizeText(b.penLocation, 80) : current.penLocation,
      description: typeof b.description === 'string' ? sanitizeText(b.description, 500) : current.description,
      imageUrl: nextImg,
      photoSource:
        b.photoSource === 'owner_upload' || b.photoSource === 'wikimedia_reference'
          ? b.photoSource
          : current.photoSource,
      photoAttribution:
        typeof b.photoAttribution === 'string'
          ? sanitizeText(b.photoAttribution, 200)
          : current.photoAttribution,
      updatedAt: new Date().toISOString(),
    };
    saveDatabase(db);
    res.json({ pig: db.pigs[idx] });
  });

  app.delete('/api/admin/pigs/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const next = db.pigs.filter((p) => p.id !== req.params.id);
    if (next.length === db.pigs.length) {
      res.status(404).json({ error: 'Pig listing not found.' });
      return;
    }
    db.pigs = next;
    saveDatabase(db);
    res.json({ ok: true });
  });

  // --- Admin CRUD: Feeds ---
  app.post('/api/admin/feeds', requireAdmin, (req, res) => {
    const b = req.body as Record<string, unknown>;
    const imageUrl = sanitizeText(b.imageUrl, 300);
    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Valid feed product image URL is required.' });
      return;
    }
    const db = loadDatabase();
    const feed: FeedProduct = {
      id: `feed-${crypto.randomUUID().slice(0, 8)}`,
      sku: sanitizeText(b.sku, 30) || `OGF-NEW-${db.feeds.length + 1}`,
      name: sanitizeText(b.name, 140) || 'New Feed Formulation',
      category: (sanitizeText(b.category, 40) as FeedProduct['category']) || 'grower',
      bagWeightKg: Math.max(1, Number(b.bagWeightKg || 25)),
      crudeProteinPct: Math.max(1, Number(b.crudeProteinPct || 16)),
      priceNaira: Math.max(500, Math.round(Number(b.priceNaira || 20000))),
      bagsInStock: Math.max(0, Math.floor(Number(b.bagsInStock || 20))),
      form: (sanitizeText(b.form, 40) as FeedProduct['form']) || '4mm Pellets',
      ingredientsSummary: sanitizeText(b.ingredientsSummary, 350),
      feedingGuide: sanitizeText(b.feedingGuide, 300),
      imageUrl,
      photoSource: b.photoSource === 'owner_upload' ? 'owner_upload' : 'wikimedia_reference',
      photoAttribution:
        sanitizeText(b.photoAttribution, 200) || 'Uploaded by OgunGreen Farms',
      updatedAt: new Date().toISOString(),
    };
    db.feeds.unshift(feed);
    saveDatabase(db);
    res.status(201).json({ feed });
  });

  app.put('/api/admin/feeds/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const idx = db.feeds.findIndex((f) => f.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Feed product not found.' });
      return;
    }
    const current = db.feeds[idx];
    const b = req.body as Record<string, unknown>;
    const nextImg = typeof b.imageUrl === 'string' ? sanitizeText(b.imageUrl, 300) : current.imageUrl;
    if (!isSafeImageUrl(nextImg)) {
      res.status(400).json({ error: 'Invalid image path.' });
      return;
    }

    db.feeds[idx] = {
      ...current,
      name: typeof b.name === 'string' ? sanitizeText(b.name, 140) : current.name,
      category: (typeof b.category === 'string'
        ? sanitizeText(b.category, 40)
        : current.category) as FeedProduct['category'],
      bagWeightKg:
        b.bagWeightKg !== undefined ? Math.max(1, Number(b.bagWeightKg)) : current.bagWeightKg,
      crudeProteinPct:
        b.crudeProteinPct !== undefined
          ? Math.max(1, Number(b.crudeProteinPct))
          : current.crudeProteinPct,
      priceNaira:
        b.priceNaira !== undefined ? Math.max(500, Math.round(Number(b.priceNaira))) : current.priceNaira,
      bagsInStock:
        b.bagsInStock !== undefined
          ? Math.max(0, Math.floor(Number(b.bagsInStock)))
          : current.bagsInStock,
      ingredientsSummary:
        typeof b.ingredientsSummary === 'string'
          ? sanitizeText(b.ingredientsSummary, 350)
          : current.ingredientsSummary,
      feedingGuide:
        typeof b.feedingGuide === 'string' ? sanitizeText(b.feedingGuide, 300) : current.feedingGuide,
      imageUrl: nextImg,
      photoSource:
        b.photoSource === 'owner_upload' || b.photoSource === 'wikimedia_reference'
          ? b.photoSource
          : current.photoSource,
      photoAttribution:
        typeof b.photoAttribution === 'string'
          ? sanitizeText(b.photoAttribution, 200)
          : current.photoAttribution,
      updatedAt: new Date().toISOString(),
    };
    saveDatabase(db);
    res.json({ feed: db.feeds[idx] });
  });

  app.delete('/api/admin/feeds/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const next = db.feeds.filter((f) => f.id !== req.params.id);
    if (next.length === db.feeds.length) {
      res.status(404).json({ error: 'Feed product not found.' });
      return;
    }
    db.feeds = next;
    saveDatabase(db);
    res.json({ ok: true });
  });

  // --- Admin CRUD: Gallery ---
  app.post('/api/admin/gallery', requireAdmin, (req, res) => {
    const b = req.body as Record<string, unknown>;
    const imageUrl = sanitizeText(b.imageUrl, 300);
    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Valid gallery image URL is required.' });
      return;
    }
    const db = loadDatabase();
    const photo: GalleryPhoto = {
      id: `gal-${crypto.randomUUID().slice(0, 8)}`,
      title: sanitizeText(b.title, 120) || 'Farm Photograph',
      section:
        (sanitizeText(b.section, 60) as GalleryPhoto['section']) || 'Piggery Pens',
      caption: sanitizeText(b.caption, 280) || '',
      imageUrl,
      photoSource: b.photoSource === 'owner_upload' ? 'owner_upload' : 'wikimedia_reference',
      photoAttribution:
        sanitizeText(b.photoAttribution, 200) || 'Uploaded by OgunGreen Farms',
      createdAt: new Date().toISOString(),
    };
    db.gallery.unshift(photo);
    saveDatabase(db);
    res.status(201).json({ photo });
  });

  app.put('/api/admin/gallery/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const idx = db.gallery.findIndex((g) => g.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Gallery photo not found.' });
      return;
    }
    const current = db.gallery[idx];
    const b = req.body as Record<string, unknown>;
    const nextImg = typeof b.imageUrl === 'string' ? sanitizeText(b.imageUrl, 300) : current.imageUrl;
    if (!isSafeImageUrl(nextImg)) {
      res.status(400).json({ error: 'Invalid image path.' });
      return;
    }
    db.gallery[idx] = {
      ...current,
      title: typeof b.title === 'string' ? sanitizeText(b.title, 120) : current.title,
      section: (typeof b.section === 'string'
        ? sanitizeText(b.section, 60)
        : current.section) as GalleryPhoto['section'],
      caption: typeof b.caption === 'string' ? sanitizeText(b.caption, 280) : current.caption,
      imageUrl: nextImg,
      photoSource:
        b.photoSource === 'owner_upload' || b.photoSource === 'wikimedia_reference'
          ? b.photoSource
          : current.photoSource,
      photoAttribution:
        typeof b.photoAttribution === 'string'
          ? sanitizeText(b.photoAttribution, 200)
          : current.photoAttribution,
    };
    saveDatabase(db);
    res.json({ photo: db.gallery[idx] });
  });

  app.delete('/api/admin/gallery/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const next = db.gallery.filter((g) => g.id !== req.params.id);
    if (next.length === db.gallery.length) {
      res.status(404).json({ error: 'Gallery photo not found.' });
      return;
    }
    db.gallery = next;
    saveDatabase(db);
    res.json({ ok: true });
  });

  // --- Admin Site Banners & About Us ---
  app.put('/api/admin/site-config', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const b = req.body as Partial<SiteConfig>;
    const cur = db.siteConfig;

    const nextHeroUrl = b.heroBanner?.imageUrl ? sanitizeText(b.heroBanner.imageUrl, 300) : cur.heroBanner.imageUrl;
    const nextSecondaryUrl = b.secondaryBanner?.imageUrl
      ? sanitizeText(b.secondaryBanner.imageUrl, 300)
      : cur.secondaryBanner.imageUrl;
    const nextAboutPrimaryUrl = b.aboutSection?.primaryImageUrl
      ? sanitizeText(b.aboutSection.primaryImageUrl, 300)
      : cur.aboutSection.primaryImageUrl;
    const nextAboutFeedUrl = b.aboutSection?.feedImageUrl
      ? sanitizeText(b.aboutSection.feedImageUrl, 300)
      : cur.aboutSection.feedImageUrl;

    if (
      !isSafeImageUrl(nextHeroUrl) ||
      !isSafeImageUrl(nextSecondaryUrl) ||
      !isSafeImageUrl(nextAboutPrimaryUrl) ||
      !isSafeImageUrl(nextAboutFeedUrl)
    ) {
      res.status(400).json({ error: 'Invalid banner or about image path.' });
      return;
    }

    db.siteConfig = {
      farmName: b.farmName ? sanitizeText(b.farmName, 100) : cur.farmName,
      locationLabel: b.locationLabel ? sanitizeText(b.locationLabel, 140) : cur.locationLabel,
      phoneNumber: b.phoneNumber ? sanitizeText(b.phoneNumber, 40) : cur.phoneNumber,
      whatsappNumber: b.whatsappNumber ? sanitizeText(b.whatsappNumber, 40) : cur.whatsappNumber,
      email: b.email ? sanitizeText(b.email, 120) : cur.email,
      biosecurityNote: b.biosecurityNote ? sanitizeText(b.biosecurityNote, 360) : cur.biosecurityNote,
      bankDetails: {
        bankName: b.bankDetails?.bankName
          ? sanitizeText(b.bankDetails.bankName, 120)
          : cur.bankDetails?.bankName || 'OgunGreen Business Bank',
        accountName: b.bankDetails?.accountName
          ? sanitizeText(b.bankDetails.accountName, 120)
          : cur.bankDetails?.accountName || 'OgunGreen Farms',
        accountNumber: b.bankDetails?.accountNumber
          ? sanitizeText(b.bankDetails.accountNumber, 80)
          : cur.bankDetails?.accountNumber || 'Confirm via +234 901 244 3756',
      },
      heroBanner: {
        title: b.heroBanner?.title ? sanitizeText(b.heroBanner.title, 180) : cur.heroBanner.title,
        subtitle: b.heroBanner?.subtitle
          ? sanitizeText(b.heroBanner.subtitle, 400)
          : cur.heroBanner.subtitle,
        imageUrl: nextHeroUrl,
        photoSource: b.heroBanner?.photoSource ?? cur.heroBanner.photoSource,
        photoAttribution: b.heroBanner?.photoAttribution
          ? sanitizeText(b.heroBanner.photoAttribution, 200)
          : cur.heroBanner.photoAttribution,
      },
      secondaryBanner: {
        title: b.secondaryBanner?.title
          ? sanitizeText(b.secondaryBanner.title, 180)
          : cur.secondaryBanner.title,
        subtitle: b.secondaryBanner?.subtitle
          ? sanitizeText(b.secondaryBanner.subtitle, 400)
          : cur.secondaryBanner.subtitle,
        imageUrl: nextSecondaryUrl,
        photoSource: b.secondaryBanner?.photoSource ?? cur.secondaryBanner.photoSource,
        photoAttribution: b.secondaryBanner?.photoAttribution
          ? sanitizeText(b.secondaryBanner.photoAttribution, 200)
          : cur.secondaryBanner.photoAttribution,
      },
      aboutSection: {
        headline: b.aboutSection?.headline
          ? sanitizeText(b.aboutSection.headline, 180)
          : cur.aboutSection.headline,
        storyParagraphOne: b.aboutSection?.storyParagraphOne
          ? sanitizeText(b.aboutSection.storyParagraphOne, 700)
          : cur.aboutSection.storyParagraphOne,
        storyParagraphTwo: b.aboutSection?.storyParagraphTwo
          ? sanitizeText(b.aboutSection.storyParagraphTwo, 700)
          : cur.aboutSection.storyParagraphTwo,
        primaryImageUrl: nextAboutPrimaryUrl,
        primaryPhotoSource:
          b.aboutSection?.primaryPhotoSource ?? cur.aboutSection.primaryPhotoSource,
        primaryPhotoAttribution: b.aboutSection?.primaryPhotoAttribution
          ? sanitizeText(b.aboutSection.primaryPhotoAttribution, 200)
          : cur.aboutSection.primaryPhotoAttribution,
        feedImageUrl: nextAboutFeedUrl,
        feedPhotoSource: b.aboutSection?.feedPhotoSource ?? cur.aboutSection.feedPhotoSource,
        feedPhotoAttribution: b.aboutSection?.feedPhotoAttribution
          ? sanitizeText(b.aboutSection.feedPhotoAttribution, 200)
          : cur.aboutSection.feedPhotoAttribution,
      },
    };
    saveDatabase(db);
    res.json({ siteConfig: db.siteConfig });
  });

  // --- Admin Orders & Inquiries ---
  app.get('/api/admin/activity', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({ orders: db.orders, inquiries: db.inquiries });
  });

  app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const status = sanitizeText((req.body as Record<string, unknown>).status, 30);
    if (
      status !== 'Pending' &&
      status !== 'Confirmed' &&
      status !== 'Dispatched' &&
      status !== 'Completed'
    ) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    order.status = status;
    saveDatabase(db);
    res.json({ order });
  });

  app.patch('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const inquiry = db.inquiries.find((i) => i.id === req.params.id);
    if (!inquiry) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    const status = sanitizeText((req.body as Record<string, unknown>).status, 30);
    if (
      status !== 'New' &&
      status !== 'Scheduled' &&
      status !== 'Reserved' &&
      status !== 'Closed'
    ) {
      res.status(400).json({ error: 'Invalid inquiry status.' });
      return;
    }
    inquiry.status = status;
    saveDatabase(db);
    res.json({ inquiry });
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
