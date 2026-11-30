import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  DEFAULT_FEEDS,
  DEFAULT_GALLERY,
  DEFAULT_PIGS,
  DEFAULT_SITE_CONFIG,
  DELIVERY_ZONES,
} from '../data/defaultFarmCatalog';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  FarmDataset,
  FeedOrder,
  FeedOrderItem,
  FeedProduct,
  GalleryPhoto,
  LivestockInquiry,
  PigListing,
  SalesRecord,
  SiteConfig,
  StockMovement,
} from '../types/farm';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'thomaspascal079@gmail.com';

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof (value as Timestamp).toDate === 'function') {
    return (value as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

function sanitizeStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback.slice(0, maxLen);
  const trimmed = val.trim();
  if (!trimmed && fallback) return fallback.slice(0, maxLen);
  return trimmed.slice(0, maxLen);
}

function sanitizeId(val: string, fallbackPrefix = 'item'): string {
  const cleaned = val
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 128);
  if (cleaned.length >= 2) return cleaned;
  return `${fallbackPrefix}-${Date.now()}`;
}

function sanitizeCode(val: string, fallback: string): string {
  const cleaned = val
    .trim()
    .toUpperCase()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 40);
  return cleaned.length >= 2 ? cleaned : fallback;
}

export async function checkIsVerifiedAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

function formatSiteConfigPayload(config: SiteConfig) {
  return {
    farmName: sanitizeStr(config.farmName, 100, 'OgunGreen Farms'),
    locationLabel: sanitizeStr(config.locationLabel, 180, DEFAULT_SITE_CONFIG.locationLabel),
    phoneNumber: sanitizeStr(config.phoneNumber, 32, '+234 901 244 3756'),
    whatsappNumber: sanitizeStr(config.whatsappNumber, 32, '+234 901 244 3756'),
    email: sanitizeStr(config.email, 120, 'sales@ogungreenfarms.ng'),
    biosecurityNote: sanitizeStr(
      config.biosecurityNote,
      600,
      DEFAULT_SITE_CONFIG.biosecurityNote
    ),
    bankDetails: {
      bankName: sanitizeStr(
        config.bankDetails?.bankName,
        120,
        DEFAULT_SITE_CONFIG.bankDetails?.bankName || 'Confirm on WhatsApp'
      ),
      accountName: sanitizeStr(
        config.bankDetails?.accountName,
        120,
        DEFAULT_SITE_CONFIG.bankDetails?.accountName || 'OgunGreen Farms'
      ),
      accountNumber: sanitizeStr(
        config.bankDetails?.accountNumber,
        80,
        DEFAULT_SITE_CONFIG.bankDetails?.accountNumber || 'Message +234 901 244 3756'
      ),
    },
    heroBanner: {
      title: sanitizeStr(config.heroBanner.title, 180, DEFAULT_SITE_CONFIG.heroBanner.title),
      subtitle: sanitizeStr(
        config.heroBanner.subtitle,
        500,
        DEFAULT_SITE_CONFIG.heroBanner.subtitle
      ),
      imageUrl: sanitizeStr(
        config.heroBanner.imageUrl,
        500,
        DEFAULT_SITE_CONFIG.heroBanner.imageUrl
      ),
      photoSource: config.heroBanner.photoSource,
      photoAttribution: sanitizeStr(config.heroBanner.photoAttribution, 240, ''),
    },
    secondaryBanner: {
      title: sanitizeStr(
        config.secondaryBanner.title,
        180,
        DEFAULT_SITE_CONFIG.secondaryBanner.title
      ),
      subtitle: sanitizeStr(
        config.secondaryBanner.subtitle,
        500,
        DEFAULT_SITE_CONFIG.secondaryBanner.subtitle
      ),
      imageUrl: sanitizeStr(
        config.secondaryBanner.imageUrl,
        500,
        DEFAULT_SITE_CONFIG.secondaryBanner.imageUrl
      ),
      photoSource: config.secondaryBanner.photoSource,
      photoAttribution: sanitizeStr(config.secondaryBanner.photoAttribution, 240, ''),
    },
    aboutSection: {
      headline: sanitizeStr(
        config.aboutSection.headline,
        220,
        DEFAULT_SITE_CONFIG.aboutSection.headline
      ),
      storyParagraphOne: sanitizeStr(config.aboutSection.storyParagraphOne, 900, ''),
      storyParagraphTwo: sanitizeStr(config.aboutSection.storyParagraphTwo, 900, ''),
      primaryImageUrl: sanitizeStr(
        config.aboutSection.primaryImageUrl,
        500,
        DEFAULT_SITE_CONFIG.aboutSection.primaryImageUrl
      ),
      primaryPhotoSource: config.aboutSection.primaryPhotoSource,
      primaryPhotoAttribution: sanitizeStr(
        config.aboutSection.primaryPhotoAttribution,
        240,
        ''
      ),
      feedImageUrl: sanitizeStr(
        config.aboutSection.feedImageUrl,
        500,
        DEFAULT_SITE_CONFIG.aboutSection.feedImageUrl
      ),
      feedPhotoSource: config.aboutSection.feedPhotoSource,
      feedPhotoAttribution: sanitizeStr(config.aboutSection.feedPhotoAttribution, 240, ''),
    },
    updatedAt: serverTimestamp(),
  };
}

export async function seedFirestoreCatalogIfNeeded(): Promise<boolean> {
  const configRef = doc(db, 'site_config', 'main');
  try {
    const existing = await getDoc(configRef);
    if (existing.exists()) return false;

    const batch = writeBatch(db);
    batch.set(configRef, formatSiteConfigPayload(DEFAULT_SITE_CONFIG));

    for (const pig of DEFAULT_PIGS) {
      batch.set(doc(db, 'pigs', pig.id), {
        id: pig.id,
        tagCode: sanitizeCode(pig.tagCode, 'OG-PIG'),
        name: sanitizeStr(pig.name, 140),
        breed: pig.breed,
        category: pig.category,
        ageLabel: sanitizeStr(pig.ageLabel, 40),
        weightKg: pig.weightKg,
        sex: pig.sex,
        quantityAvailable: pig.quantityAvailable,
        priceNaira: pig.priceNaira,
        availability: pig.availability,
        healthNote: sanitizeStr(pig.healthNote, 400),
        penLocation: sanitizeStr(pig.penLocation, 80),
        description: sanitizeStr(pig.description, 1000),
        imageUrl: sanitizeStr(pig.imageUrl, 500),
        photoSource: pig.photoSource,
        photoAttribution: sanitizeStr(pig.photoAttribution, 240),
        updatedAt: serverTimestamp(),
      });
    }

    for (const feed of DEFAULT_FEEDS) {
      batch.set(doc(db, 'feeds', feed.id), {
        id: feed.id,
        sku: sanitizeCode(feed.sku, 'OGF-FEED'),
        name: sanitizeStr(feed.name, 140),
        category: feed.category,
        bagWeightKg: feed.bagWeightKg,
        crudeProteinPct: feed.crudeProteinPct,
        priceNaira: feed.priceNaira,
        bagsInStock: feed.bagsInStock,
        form: feed.form,
        ingredientsSummary: sanitizeStr(feed.ingredientsSummary, 600),
        feedingGuide: sanitizeStr(feed.feedingGuide, 500),
        imageUrl: sanitizeStr(feed.imageUrl, 500),
        photoSource: feed.photoSource,
        photoAttribution: sanitizeStr(feed.photoAttribution, 240),
        updatedAt: serverTimestamp(),
      });
    }

    for (const photo of DEFAULT_GALLERY) {
      batch.set(doc(db, 'gallery', photo.id), {
        id: photo.id,
        title: sanitizeStr(photo.title, 140),
        section: photo.section,
        caption: sanitizeStr(photo.caption, 400),
        imageUrl: sanitizeStr(photo.imageUrl, 500),
        photoSource: photo.photoSource,
        photoAttribution: sanitizeStr(photo.photoAttribution, 240),
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_config/main');
  }
}

export function subscribePublicFarmData(
  onData: (data: FarmDataset, isLiveFromFirestore: boolean) => void,
  onError: (err: Error) => void
): () => void {
  let siteConfigLoaded = false;
  let siteConfigExists = false;
  let pigsLoaded = false;
  let feedsLoaded = false;
  let galleryLoaded = false;

  let currentSiteConfig: SiteConfig = DEFAULT_SITE_CONFIG;
  let currentPigs: PigListing[] = [];
  let currentFeeds: FeedProduct[] = [];
  let currentGallery: GalleryPhoto[] = [];

  const emitIfReady = () => {
    if (!siteConfigLoaded || !pigsLoaded || !feedsLoaded || !galleryLoaded) return;

    if (!siteConfigExists && currentPigs.length === 0 && currentFeeds.length === 0) {
      onData(
        {
          siteConfig: DEFAULT_SITE_CONFIG,
          pigs: DEFAULT_PIGS,
          feeds: DEFAULT_FEEDS,
          gallery: DEFAULT_GALLERY,
        },
        false
      );
      return;
    }

    onData(
      {
        siteConfig: siteConfigExists ? currentSiteConfig : DEFAULT_SITE_CONFIG,
        pigs: currentPigs.length > 0 ? currentPigs : DEFAULT_PIGS,
        feeds: currentFeeds.length > 0 ? currentFeeds : DEFAULT_FEEDS,
        gallery: currentGallery.length > 0 ? currentGallery : DEFAULT_GALLERY,
      },
      true
    );
  };

  const unsubConfig = onSnapshot(
    doc(db, 'site_config', 'main'),
    (snap) => {
      siteConfigLoaded = true;
      siteConfigExists = snap.exists();
      if (snap.exists()) {
        currentSiteConfig = snap.data() as SiteConfig;
      }
      emitIfReady();
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, 'site_config/main');
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );

  const unsubPigs = onSnapshot(
    collection(db, 'pigs'),
    (snap) => {
      pigsLoaded = true;
      currentPigs = snap.docs
        .map((d) => {
          const raw = d.data();
          return {
            ...(raw as PigListing),
            id: d.id,
            updatedAt: toIsoString(raw.updatedAt),
          };
        })
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      emitIfReady();
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'pigs');
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );

  const unsubFeeds = onSnapshot(
    collection(db, 'feeds'),
    (snap) => {
      feedsLoaded = true;
      currentFeeds = snap.docs.map((d) => {
        const raw = d.data();
        return {
          ...(raw as FeedProduct),
          id: d.id,
          updatedAt: toIsoString(raw.updatedAt),
        };
      });
      emitIfReady();
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'feeds');
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );

  const unsubGallery = onSnapshot(
    collection(db, 'gallery'),
    (snap) => {
      galleryLoaded = true;
      currentGallery = snap.docs
        .map((d) => {
          const raw = d.data();
          return {
            ...(raw as GalleryPhoto),
            id: d.id,
            createdAt: toIsoString(raw.createdAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      emitIfReady();
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'gallery');
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );

  return () => {
    unsubConfig();
    unsubPigs();
    unsubFeeds();
    unsubGallery();
  };
}

export function subscribeAdminActivity(
  onData: (
    orders: FeedOrder[],
    inquiries: LivestockInquiry[],
    salesRecords: SalesRecord[],
    stockMovements: StockMovement[]
  ) => void,
  onError: (err: Error) => void
): () => void {
  let orders: FeedOrder[] = [];
  let inquiries: LivestockInquiry[] = [];
  let salesRecords: SalesRecord[] = [];
  let stockMovements: StockMovement[] = [];

  const emit = () => onData(orders, inquiries, salesRecords, stockMovements);

  const unsubOrders = onSnapshot(
    query(collection(db, 'orders'), orderBy('createdAt', 'desc')),
    (snap) => {
      orders = snap.docs.map((d) => {
        const raw = d.data();
        return {
          ...(raw as FeedOrder),
          id: d.id,
          createdAt: toIsoString(raw.createdAt),
        };
      });
      emit();
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'orders');
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );

  const unsubInquiries = onSnapshot(
    query(collection(db, 'inquiries'), orderBy('createdAt', 'desc')),
    (snap) => {
      inquiries = snap.docs.map((d) => {
        const raw = d.data();
        return {
          ...(raw as LivestockInquiry),
          id: d.id,
          createdAt: toIsoString(raw.createdAt),
        };
      });
      emit();
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'inquiries');
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );

  const unsubSales = onSnapshot(
    query(collection(db, 'sales_records'), orderBy('createdAt', 'desc')),
    (snap) => {
      salesRecords = snap.docs.map((d) => {
        const raw = d.data();
        return {
          ...(raw as SalesRecord),
          id: d.id,
          createdAt: toIsoString(raw.createdAt),
        };
      });
      emit();
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'sales_records');
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );

  const unsubMovements = onSnapshot(
    query(collection(db, 'stock_movements'), orderBy('createdAt', 'desc')),
    (snap) => {
      stockMovements = snap.docs.map((d) => {
        const raw = d.data();
        return {
          ...(raw as StockMovement),
          id: d.id,
          createdAt: toIsoString(raw.createdAt),
        };
      });
      emit();
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'stock_movements');
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );

  return () => {
    unsubOrders();
    unsubInquiries();
    unsubSales();
    unsubMovements();
  };
}

export async function createPigDoc(
  input: Omit<PigListing, 'id' | 'updatedAt'>
): Promise<void> {
  const id = sanitizeId(`pig-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'pig');
  const path = `pigs/${id}`;
  try {
    await setDoc(doc(db, 'pigs', id), {
      id,
      tagCode: sanitizeCode(input.tagCode, `OG-${Date.now().toString().slice(-4)}`),
      name: sanitizeStr(input.name, 140),
      breed: input.breed,
      category: input.category,
      ageLabel: sanitizeStr(input.ageLabel, 40, '3 Months'),
      weightKg: Math.max(1, Math.min(600, Number(input.weightKg) || 15)),
      sex: input.sex,
      quantityAvailable: Math.max(0, Math.min(1000, Number(input.quantityAvailable) || 1)),
      priceNaira: Math.max(1000, Math.min(10000000, Number(input.priceNaira) || 50000)),
      availability: input.availability,
      healthNote: sanitizeStr(input.healthNote, 400),
      penLocation: sanitizeStr(input.penLocation, 80, 'Main Piggery Wing'),
      description: sanitizeStr(input.description, 1000),
      imageUrl: sanitizeStr(input.imageUrl, 500),
      photoSource: input.photoSource,
      photoAttribution: sanitizeStr(input.photoAttribution, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePigDoc(
  id: string,
  patch: Partial<PigListing>
): Promise<void> {
  const path = `pigs/${id}`;
  const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.tagCode !== undefined) cleanPatch.tagCode = sanitizeCode(patch.tagCode, 'OG-PIG');
  if (patch.name !== undefined) cleanPatch.name = sanitizeStr(patch.name, 140);
  if (patch.breed !== undefined) cleanPatch.breed = patch.breed;
  if (patch.category !== undefined) cleanPatch.category = patch.category;
  if (patch.ageLabel !== undefined) cleanPatch.ageLabel = sanitizeStr(patch.ageLabel, 40);
  if (patch.weightKg !== undefined) {
    cleanPatch.weightKg = Math.max(1, Math.min(600, Number(patch.weightKg) || 1));
  }
  if (patch.sex !== undefined) cleanPatch.sex = patch.sex;
  if (patch.quantityAvailable !== undefined) {
    cleanPatch.quantityAvailable = Math.max(
      0,
      Math.min(1000, Math.round(Number(patch.quantityAvailable) || 0))
    );
  }
  if (patch.priceNaira !== undefined) {
    cleanPatch.priceNaira = Math.max(1000, Math.min(10000000, Number(patch.priceNaira) || 1000));
  }
  if (patch.availability !== undefined) cleanPatch.availability = patch.availability;
  if (patch.healthNote !== undefined) cleanPatch.healthNote = sanitizeStr(patch.healthNote, 400);
  if (patch.penLocation !== undefined) cleanPatch.penLocation = sanitizeStr(patch.penLocation, 80);
  if (patch.description !== undefined) cleanPatch.description = sanitizeStr(patch.description, 1000);
  if (patch.imageUrl !== undefined) cleanPatch.imageUrl = sanitizeStr(patch.imageUrl, 500);
  if (patch.photoSource !== undefined) cleanPatch.photoSource = patch.photoSource;
  if (patch.photoAttribution !== undefined) {
    cleanPatch.photoAttribution = sanitizeStr(patch.photoAttribution, 240);
  }

  try {
    await updateDoc(doc(db, 'pigs', id), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePigDoc(id: string): Promise<void> {
  const path = `pigs/${id}`;
  try {
    await deleteDoc(doc(db, 'pigs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createFeedDoc(
  input: Omit<FeedProduct, 'id' | 'updatedAt'>
): Promise<void> {
  const id = sanitizeId(`feed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'feed');
  const path = `feeds/${id}`;
  try {
    await setDoc(doc(db, 'feeds', id), {
      id,
      sku: sanitizeCode(input.sku, `OGF-${Date.now().toString().slice(-4)}`),
      name: sanitizeStr(input.name, 140),
      category: input.category,
      bagWeightKg: Math.max(1, Math.min(200, Number(input.bagWeightKg) || 50)),
      crudeProteinPct: Math.max(1, Math.min(80, Number(input.crudeProteinPct) || 16)),
      priceNaira: Math.max(500, Math.min(1000000, Number(input.priceNaira) || 20000)),
      bagsInStock: Math.max(0, Math.min(50000, Math.round(Number(input.bagsInStock) || 0))),
      form: input.form,
      ingredientsSummary: sanitizeStr(input.ingredientsSummary, 600),
      feedingGuide: sanitizeStr(input.feedingGuide, 500),
      imageUrl: sanitizeStr(input.imageUrl, 500),
      photoSource: input.photoSource,
      photoAttribution: sanitizeStr(input.photoAttribution, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFeedDoc(
  id: string,
  patch: Partial<FeedProduct>
): Promise<void> {
  const path = `feeds/${id}`;
  const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.sku !== undefined) cleanPatch.sku = sanitizeCode(patch.sku, 'OGF-FEED');
  if (patch.name !== undefined) cleanPatch.name = sanitizeStr(patch.name, 140);
  if (patch.category !== undefined) cleanPatch.category = patch.category;
  if (patch.bagWeightKg !== undefined) {
    cleanPatch.bagWeightKg = Math.max(1, Math.min(200, Number(patch.bagWeightKg) || 25));
  }
  if (patch.crudeProteinPct !== undefined) {
    cleanPatch.crudeProteinPct = Math.max(1, Math.min(80, Number(patch.crudeProteinPct) || 16));
  }
  if (patch.priceNaira !== undefined) {
    cleanPatch.priceNaira = Math.max(500, Math.min(1000000, Number(patch.priceNaira) || 500));
  }
  if (patch.bagsInStock !== undefined) {
    cleanPatch.bagsInStock = Math.max(0, Math.min(50000, Math.round(Number(patch.bagsInStock) || 0)));
  }
  if (patch.form !== undefined) cleanPatch.form = patch.form;
  if (patch.ingredientsSummary !== undefined) {
    cleanPatch.ingredientsSummary = sanitizeStr(patch.ingredientsSummary, 600);
  }
  if (patch.feedingGuide !== undefined) {
    cleanPatch.feedingGuide = sanitizeStr(patch.feedingGuide, 500);
  }
  if (patch.imageUrl !== undefined) cleanPatch.imageUrl = sanitizeStr(patch.imageUrl, 500);
  if (patch.photoSource !== undefined) cleanPatch.photoSource = patch.photoSource;
  if (patch.photoAttribution !== undefined) {
    cleanPatch.photoAttribution = sanitizeStr(patch.photoAttribution, 240);
  }

  try {
    await updateDoc(doc(db, 'feeds', id), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFeedDoc(id: string): Promise<void> {
  const path = `feeds/${id}`;
  try {
    await deleteDoc(doc(db, 'feeds', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createGalleryDoc(
  input: Omit<GalleryPhoto, 'id' | 'createdAt'>
): Promise<void> {
  const id = sanitizeId(`gal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'gal');
  const path = `gallery/${id}`;
  try {
    await setDoc(doc(db, 'gallery', id), {
      id,
      title: sanitizeStr(input.title, 140),
      section: input.section,
      caption: sanitizeStr(input.caption, 400),
      imageUrl: sanitizeStr(input.imageUrl, 500),
      photoSource: input.photoSource,
      photoAttribution: sanitizeStr(input.photoAttribution, 240),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateGalleryDoc(
  id: string,
  patch: Partial<GalleryPhoto>
): Promise<void> {
  const path = `gallery/${id}`;
  const cleanPatch: Record<string, unknown> = {};
  if (patch.title !== undefined) cleanPatch.title = sanitizeStr(patch.title, 140);
  if (patch.section !== undefined) cleanPatch.section = patch.section;
  if (patch.caption !== undefined) cleanPatch.caption = sanitizeStr(patch.caption, 400);
  if (patch.imageUrl !== undefined) cleanPatch.imageUrl = sanitizeStr(patch.imageUrl, 500);
  if (patch.photoSource !== undefined) cleanPatch.photoSource = patch.photoSource;
  if (patch.photoAttribution !== undefined) {
    cleanPatch.photoAttribution = sanitizeStr(patch.photoAttribution, 240);
  }

  try {
    await updateDoc(doc(db, 'gallery', id), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGalleryDoc(id: string): Promise<void> {
  const path = `gallery/${id}`;
  try {
    await deleteDoc(doc(db, 'gallery', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSiteConfigDoc(config: SiteConfig): Promise<void> {
  try {
    await setDoc(doc(db, 'site_config', 'main'), formatSiteConfigPayload(config));
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'site_config/main');
  }
}

export async function submitFeedOrder(input: {
  customerName: string;
  customerPhone: string;
  deliveryZone: string;
  deliveryAddress: string;
  paymentMethod: FeedOrder['paymentMethod'];
  transferReference?: string;
  receiptImageUrl?: string;
  items: FeedOrderItem[];
}): Promise<FeedOrder> {
  const id = sanitizeId(`ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'ord');
  const orderNumber = `OGF-${Math.floor(1000 + Math.random() * 9000)}`;
  const path = `orders/${id}`;

  const sanitizedItems = input.items.slice(0, 20).map((item) => ({
    feedId: sanitizeId(item.feedId, 'feed'),
    name: sanitizeStr(item.name, 160, 'Pig Feed'),
    bagWeightKg: Math.max(1, Math.min(200, Number(item.bagWeightKg) || 50)),
    quantity: Math.max(1, Math.min(1000, Math.round(Number(item.quantity) || 1))),
    unitPriceNaira: Math.max(500, Math.min(1000000, Number(item.unitPriceNaira) || 500)),
  }));

  const subtotal = sanitizedItems.reduce(
    (sum, item) => sum + item.unitPriceNaira * item.quantity,
    0
  );
  const zoneFee =
    input.paymentMethod === 'Farm Pickup'
      ? 0
      : DELIVERY_ZONES.find((z) => z.zone === input.deliveryZone)?.feeNaira ?? 0;
  const totalNaira = subtotal + zoneFee;

  const docData = {
    id,
    orderNumber,
    customerName: sanitizeStr(input.customerName, 120),
    customerPhone: sanitizeStr(input.customerPhone, 32),
    deliveryZone: sanitizeStr(input.deliveryZone, 100, 'Farm Pickup (Abeokuta–Sagamu)'),
    deliveryAddress: sanitizeStr(input.deliveryAddress, 240, 'OgunGreen Farms Gate'),
    paymentMethod: input.paymentMethod,
    transferReference: sanitizeStr(input.transferReference, 120, ''),
    receiptImageUrl: sanitizeStr(input.receiptImageUrl, 500, ''),
    items: sanitizedItems,
    deliveryFeeNaira: zoneFee,
    totalNaira,
    status: 'Pending' as const,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', id), docData);
    return {
      ...docData,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitLivestockInquiry(input: {
  pig: PigListing;
  buyerName: string;
  buyerPhone: string;
  buyerLocation: string;
  preferredVisitDate: string;
  requestedQuantity: number;
  notes: string;
}): Promise<LivestockInquiry> {
  const id = sanitizeId(`inq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'inq');
  const referenceCode = `INQ-${Math.floor(100 + Math.random() * 900)}`;
  const path = `inquiries/${id}`;

  const docData = {
    id,
    referenceCode,
    pigId: sanitizeId(input.pig.id, 'pig'),
    pigName: sanitizeStr(input.pig.name, 140),
    pigTagCode: sanitizeCode(input.pig.tagCode, 'OG-PIG'),
    buyerName: sanitizeStr(input.buyerName, 120),
    buyerPhone: sanitizeStr(input.buyerPhone, 32),
    buyerLocation: sanitizeStr(input.buyerLocation, 140),
    preferredVisitDate: sanitizeStr(input.preferredVisitDate, 30),
    requestedQuantity: Math.max(1, Math.min(500, Math.round(input.requestedQuantity) || 1)),
    notes: sanitizeStr(input.notes, 500),
    status: 'New' as const,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'inquiries', id), docData);
    return {
      ...docData,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOrderStatusDoc(
  id: string,
  status: FeedOrder['status']
): Promise<void> {
  const path = `orders/${id}`;
  try {
    await updateDoc(doc(db, 'orders', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateInquiryStatusDoc(
  id: string,
  status: LivestockInquiry['status']
): Promise<void> {
  const path = `inquiries/${id}`;
  try {
    await updateDoc(doc(db, 'inquiries', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createSalesRecordDoc(
  input: Omit<SalesRecord, 'id' | 'receiptNumber' | 'recordedBy' | 'createdAt'>,
  adminEmail: string
): Promise<void> {
  const id = sanitizeId(`sale-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'sale');
  const receiptNumber = `SAL-${Math.floor(1000 + Math.random() * 9000)}`;
  const path = `sales_records/${id}`;
  const qty = Math.max(1, Math.min(10000, Math.round(Number(input.quantity) || 1)));
  const unitPrice = Math.max(0, Math.min(10000000, Math.round(Number(input.unitPriceNaira) || 0)));
  const totalAmount = Math.max(
    0,
    Math.min(200000000, Math.round(Number(input.totalAmountNaira) || qty * unitPrice))
  );

  try {
    await setDoc(doc(db, 'sales_records', id), {
      id,
      receiptNumber,
      direction: input.direction,
      assetType: input.assetType,
      itemSummary: sanitizeStr(input.itemSummary, 240, 'Farm Transaction'),
      quantity: qty,
      unitLabel: input.unitLabel,
      unitPriceNaira: unitPrice,
      totalAmountNaira: totalAmount,
      counterpartyName: sanitizeStr(input.counterpartyName, 120, 'Walk-in Customer'),
      counterpartyPhone: sanitizeStr(input.counterpartyPhone, 32, ''),
      paymentMethod: input.paymentMethod,
      orderReference: sanitizeStr(input.orderReference, 60, ''),
      status: input.status,
      notes: sanitizeStr(input.notes, 500, ''),
      recordedBy: sanitizeStr(adminEmail, 120, BOOTSTRAPPED_ADMIN_EMAIL),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSalesRecordDoc(
  id: string,
  status: SalesRecord['status'],
  notes: string
): Promise<void> {
  const path = `sales_records/${id}`;
  try {
    await updateDoc(doc(db, 'sales_records', id), {
      status,
      notes: sanitizeStr(notes, 500, ''),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordStockMovementDoc(
  input: Omit<StockMovement, 'id' | 'referenceCode' | 'recordedBy' | 'createdAt'>,
  adminEmail: string,
  syncLiveInventory?: { currentQty: number }
): Promise<void> {
  const id = sanitizeId(`mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'mov');
  const referenceCode = `MOV-${Math.floor(1000 + Math.random() * 9000)}`;
  const path = `stock_movements/${id}`;
  const qty = Math.max(1, Math.min(10000, Math.round(Number(input.quantity) || 1)));
  const unitVal = Math.max(0, Math.min(10000000, Math.round(Number(input.unitValueNaira) || 0)));
  const totalVal = Math.max(
    0,
    Math.min(200000000, Math.round(Number(input.totalValueNaira) || qty * unitVal))
  );
  const itemId = sanitizeId(input.itemId || 'manual-entry', 'item');

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'stock_movements', id), {
      id,
      referenceCode,
      assetType: input.assetType,
      direction: input.direction,
      itemId,
      itemName: sanitizeStr(input.itemName, 160, 'Farm Stock'),
      quantity: qty,
      unitLabel: input.unitLabel,
      unitValueNaira: unitVal,
      totalValueNaira: totalVal,
      counterparty: sanitizeStr(input.counterparty, 140, 'OgunGreen Farm Operations'),
      reason: input.reason,
      notes: sanitizeStr(input.notes, 500, ''),
      recordedBy: sanitizeStr(adminEmail, 120, BOOTSTRAPPED_ADMIN_EMAIL),
      createdAt: serverTimestamp(),
    });

    if (syncLiveInventory && itemId !== 'manual-entry') {
      const delta = input.direction === 'In' ? qty : -qty;
      const nextQty = Math.max(0, syncLiveInventory.currentQty + delta);
      if (input.assetType === 'Pigs') {
        batch.update(doc(db, 'pigs', itemId), {
          quantityAvailable: Math.min(1000, nextQty),
          ...(nextQty === 0 ? { availability: 'Sold' } : { availability: 'Available' }),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(doc(db, 'feeds', itemId), {
          bagsInStock: Math.min(50000, nextQty),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function completeFeedOrderWithLedger(
  order: FeedOrder,
  feeds: FeedProduct[],
  adminEmail: string
): Promise<void> {
  const path = `orders/${order.id}`;
  const saleId = sanitizeId(`sale-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'sale');
  const receiptNumber = `SAL-${Math.floor(1000 + Math.random() * 9000)}`;
  const totalBags = order.items.reduce((sum, i) => sum + i.quantity, 0);
  const summary = order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ');
  const avgUnitPrice = totalBags > 0 ? Math.round(order.totalNaira / totalBags) : order.totalNaira;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.id), { status: 'Completed' });
    batch.set(doc(db, 'sales_records', saleId), {
      id: saleId,
      receiptNumber,
      direction: 'Outgoing Sale',
      assetType: 'Pig Feed',
      itemSummary: sanitizeStr(summary, 240, 'Feed Order'),
      quantity: Math.max(1, totalBags),
      unitLabel: 'Bags',
      unitPriceNaira: Math.max(0, avgUnitPrice),
      totalAmountNaira: Math.max(0, Math.round(order.totalNaira)),
      counterpartyName: sanitizeStr(order.customerName, 120, 'Feed Customer'),
      counterpartyPhone: sanitizeStr(order.customerPhone, 32, ''),
      paymentMethod: order.paymentMethod,
      orderReference: sanitizeStr(order.orderNumber, 60, ''),
      status: 'Completed',
      notes: sanitizeStr(`Fulfilled ${order.deliveryZone} (${order.deliveryAddress})`, 500),
      recordedBy: sanitizeStr(adminEmail, 120, BOOTSTRAPPED_ADMIN_EMAIL),
      createdAt: serverTimestamp(),
    });

    for (const item of order.items) {
      const movId = sanitizeId(
        `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        'mov'
      );
      batch.set(doc(db, 'stock_movements', movId), {
        id: movId,
        referenceCode: `MOV-${Math.floor(1000 + Math.random() * 9000)}`,
        assetType: 'Pig Feed',
        direction: 'Out',
        itemId: sanitizeId(item.feedId, 'feed'),
        itemName: sanitizeStr(item.name, 160, 'Pig Feed'),
        quantity: Math.max(1, Math.round(item.quantity)),
        unitLabel: 'Bags',
        unitValueNaira: Math.max(0, Math.round(item.unitPriceNaira)),
        totalValueNaira: Math.max(0, Math.round(item.unitPriceNaira * item.quantity)),
        counterparty: sanitizeStr(`${order.customerName} (${order.orderNumber})`, 140),
        reason: 'Order Dispatch',
        notes: sanitizeStr(`Dispatched via ${order.paymentMethod}`, 500),
        recordedBy: sanitizeStr(adminEmail, 120, BOOTSTRAPPED_ADMIN_EMAIL),
        createdAt: serverTimestamp(),
      });

      const liveFeed = feeds.find((f) => f.id === item.feedId);
      if (liveFeed) {
        const nextBags = Math.max(0, liveFeed.bagsInStock - item.quantity);
        batch.update(doc(db, 'feeds', liveFeed.id), {
          bagsInStock: Math.min(50000, nextBags),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function completeInquiryWithSale(
  inquiry: LivestockInquiry,
  pig: PigListing | undefined,
  unitPriceNaira: number,
  paymentMethod: SalesRecord['paymentMethod'],
  adminEmail: string
): Promise<void> {
  const path = `inquiries/${inquiry.id}`;
  const saleId = sanitizeId(`sale-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'sale');
  const movId = sanitizeId(`mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'mov');
  const qty = Math.max(1, Math.round(inquiry.requestedQuantity));
  const unitPrice = Math.max(0, Math.round(unitPriceNaira));
  const totalAmount = qty * unitPrice;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'inquiries', inquiry.id), { status: 'Closed' });
    batch.set(doc(db, 'sales_records', saleId), {
      id: saleId,
      receiptNumber: `SAL-${Math.floor(1000 + Math.random() * 9000)}`,
      direction: 'Outgoing Sale',
      assetType: 'Pigs',
      itemSummary: sanitizeStr(`${inquiry.pigName} (${inquiry.pigTagCode})`, 240),
      quantity: qty,
      unitLabel: 'Head',
      unitPriceNaira: unitPrice,
      totalAmountNaira: totalAmount,
      counterpartyName: sanitizeStr(inquiry.buyerName, 120, 'Livestock Buyer'),
      counterpartyPhone: sanitizeStr(inquiry.buyerPhone, 32, ''),
      paymentMethod,
      orderReference: sanitizeStr(inquiry.referenceCode, 60, ''),
      status: 'Completed',
      notes: sanitizeStr(`Livestock inspection & purchase · ${inquiry.buyerLocation}`, 500),
      recordedBy: sanitizeStr(adminEmail, 120, BOOTSTRAPPED_ADMIN_EMAIL),
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'stock_movements', movId), {
      id: movId,
      referenceCode: `MOV-${Math.floor(1000 + Math.random() * 9000)}`,
      assetType: 'Pigs',
      direction: 'Out',
      itemId: sanitizeId(inquiry.pigId, 'pig'),
      itemName: sanitizeStr(inquiry.pigName, 160),
      quantity: qty,
      unitLabel: 'Head',
      unitValueNaira: unitPrice,
      totalValueNaira: totalAmount,
      counterparty: sanitizeStr(`${inquiry.buyerName} (${inquiry.referenceCode})`, 140),
      reason: 'Customer Sale',
      notes: sanitizeStr(`Sold from pen · ${inquiry.buyerLocation}`, 500),
      recordedBy: sanitizeStr(adminEmail, 120, BOOTSTRAPPED_ADMIN_EMAIL),
      createdAt: serverTimestamp(),
    });

    if (pig) {
      const nextHead = Math.max(0, pig.quantityAvailable - qty);
      batch.update(doc(db, 'pigs', pig.id), {
        quantityAvailable: Math.min(1000, nextHead),
        ...(nextHead === 0 ? { availability: 'Sold' } : {}),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

