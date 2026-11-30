export type PhotoSourceType = 'owner_upload' | 'wikimedia_reference';

export type PigCategory = 'piglets' | 'growers' | 'breeding_stock' | 'ready_for_sale';

export type PigBreed = 'Large White' | 'Landrace' | 'Duroc' | 'Crossbred';

export type PigAvailability = 'Available' | 'Reserved' | 'Sold';

export interface PigListing {
  id: string;
  tagCode: string;
  name: string;
  breed: PigBreed;
  category: PigCategory;
  ageLabel: string;
  weightKg: number;
  sex: 'Boar (Male)' | 'Gilt / Sow (Female)' | 'Mixed Batch';
  quantityAvailable: number;
  priceNaira: number;
  availability: PigAvailability;
  healthNote: string;
  penLocation: string;
  description: string;
  imageUrl: string;
  photoSource: PhotoSourceType;
  photoAttribution: string;
  updatedAt: string;
}

export type FeedCategory = 'starter' | 'grower' | 'finisher' | 'breeder' | 'concentrate';

export interface FeedProduct {
  id: string;
  sku: string;
  name: string;
  category: FeedCategory;
  bagWeightKg: number;
  crudeProteinPct: number;
  priceNaira: number;
  bagsInStock: number;
  form: '2mm Micro-Pellets' | '4mm Pellets' | 'Coarse Mash' | 'Dry Concentrate';
  ingredientsSummary: string;
  feedingGuide: string;
  imageUrl: string;
  photoSource: PhotoSourceType;
  photoAttribution: string;
  updatedAt: string;
}

export interface GalleryPhoto {
  id: string;
  title: string;
  section: 'Piggery Pens' | 'Piglets & Stock' | 'Feed Mill & Storage' | 'Farmers & Care';
  caption: string;
  imageUrl: string;
  photoSource: PhotoSourceType;
  photoAttribution: string;
  createdAt: string;
}

export interface BannerMedia {
  title: string;
  subtitle: string;
  imageUrl: string;
  photoSource: PhotoSourceType;
  photoAttribution: string;
}

export interface SiteConfig {
  farmName: string;
  locationLabel: string;
  phoneNumber: string;
  whatsappNumber: string;
  email: string;
  biosecurityNote: string;
  bankDetails?: {
    bankName: string;
    accountName: string;
    accountNumber: string;
  };
  heroBanner: BannerMedia;
  secondaryBanner: BannerMedia;
  aboutSection: {
    headline: string;
    storyParagraphOne: string;
    storyParagraphTwo: string;
    primaryImageUrl: string;
    primaryPhotoSource: PhotoSourceType;
    primaryPhotoAttribution: string;
    feedImageUrl: string;
    feedPhotoSource: PhotoSourceType;
    feedPhotoAttribution: string;
  };
}

export interface FarmDataset {
  pigs: PigListing[];
  feeds: FeedProduct[];
  gallery: GalleryPhoto[];
  siteConfig: SiteConfig;
}

export interface CartItem {
  feedId: string;
  quantity: number;
}

export interface FeedOrderItem {
  feedId: string;
  name: string;
  bagWeightKg: number;
  quantity: number;
  unitPriceNaira: number;
}

export interface FeedOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryZone: string;
  deliveryAddress: string;
  paymentMethod: 'Pay on Delivery' | 'Bank Transfer' | 'Farm Pickup';
  transferReference?: string;
  receiptImageUrl?: string;
  items: FeedOrderItem[];
  deliveryFeeNaira: number;
  totalNaira: number;
  status: 'Pending' | 'Confirmed' | 'Dispatched' | 'Completed' | 'Cancelled';
  createdAt: string;
}

export interface LivestockInquiry {
  id: string;
  referenceCode: string;
  pigId: string;
  pigName: string;
  pigTagCode: string;
  buyerName: string;
  buyerPhone: string;
  buyerLocation: string;
  preferredVisitDate: string;
  requestedQuantity: number;
  notes: string;
  status: 'New' | 'Scheduled' | 'Reserved' | 'Closed';
  createdAt: string;
}

export interface SalesRecord {
  id: string;
  receiptNumber: string;
  direction: 'Outgoing Sale' | 'Incoming Purchase';
  assetType: 'Pigs' | 'Pig Feed' | 'Mixed';
  itemSummary: string;
  quantity: number;
  unitLabel: 'Head' | 'Bags' | 'Units';
  unitPriceNaira: number;
  totalAmountNaira: number;
  counterpartyName: string;
  counterpartyPhone: string;
  paymentMethod: 'Pay on Delivery' | 'Bank Transfer' | 'Farm Pickup' | 'Cash at Gate';
  orderReference: string;
  status: 'Completed' | 'Pending' | 'Closed';
  notes: string;
  recordedBy: string;
  createdAt: string;
}

export interface StockMovement {
  id: string;
  referenceCode: string;
  assetType: 'Pigs' | 'Pig Feed';
  direction: 'In' | 'Out';
  itemId: string;
  itemName: string;
  quantity: number;
  unitLabel: 'Head' | 'Bags';
  unitValueNaira: number;
  totalValueNaira: number;
  counterparty: string;
  reason:
    | 'Customer Sale'
    | 'Order Dispatch'
    | 'Restock / Purchase'
    | 'Farrowing / Birth'
    | 'Feed Milling'
    | 'Pen Feeding'
    | 'Adjustment';
  notes: string;
  recordedBy: string;
  createdAt: string;
}

