import fs from 'fs';
import path from 'path';
import type {
  FarmDataset,
  FeedOrder,
  LivestockInquiry,
} from '../src/types/farm.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'farm-db.json');
const AUTH_PATH = path.join(DATA_DIR, 'admin-auth.json');
export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

export interface PersistedDatabase extends FarmDataset {
  orders: FeedOrder[];
  inquiries: LivestockInquiry[];
}

export interface AdminAuthRecord {
  saltHex: string;
  hashHex: string;
  claimedAt: string;
}

const DEFAULT_DB: PersistedDatabase = {
  siteConfig: {
    farmName: 'OgunGreen Farms',
    locationLabel: 'Km 14 Abeokuta–Sagamu Corridor, Ogun State',
    phoneNumber: '+234 901 244 3756',
    whatsappNumber: '+234 901 244 3756',
    email: 'sales@ogungreenfarms.ng',
    biosecurityNote:
      'Strict footbath disinfection, concrete-walled ventilated pens, borehole water supply, and scheduled veterinary deworming & iron supplementation.',
    bankDetails: {
      bankName: 'OgunGreen Business Bank (Confirm on WhatsApp)',
      accountName: 'OgunGreen Farms',
      accountNumber: 'Message +234 901 244 3756 for account number',
    },
    heroBanner: {
      title: 'Healthy pigs & fresh local feed.',
      subtitle:
        '15 years raising Large White, Landrace, Duroc & crossbred stock alongside 25kg/50kg pig feeds.',
      imageUrl: '/images/farm/nigerian-pig-farmer-showing.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · Farmer tending pigs at feeding trough (Wikimedia Commons, CC BY-SA 4.0)',
    },
    secondaryBanner: {
      title: '15 years of proven tropical pig husbandry in Western Nigeria.',
      subtitle:
        'Open-sided block pens under shaded roofing keep heat stress low while locally sourced yellow maize, full-fat soya, and palm kernel cake drive steady daily weight gain.',
      imageUrl: '/images/farm/nigeria-pig-farm-epe.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · Pig farming facility at LASU Epe, Lagos State (Wikimedia Commons, CC BY-SA 4.0)',
    },
    aboutSection: {
      headline: 'Western Nigeria’s best pig rearing farm — 15 years of veterinary discipline and fresh local feed.',
      storyParagraphOne:
        'Operating continuously for the past 15 years across the Abeokuta–Sagamu corridor, OgunGreen Farms is recognized as Western Nigeria’s premier pig rearing farm—supplying commercial piggeries, smallholder breeders, and wholesale meat buyers across Ogun, Lagos, Oyo, Osun, and Ondo states. Our concrete pens are washed twice daily with borehole water, naturally shaded against afternoon heat, and sectioned into farrowing, nursery, grower, and finisher wings.',
      storyParagraphTwo:
        'Because feed accounts for over 70% of piggery operating cost in Nigeria, we mill and bag fresh starter, grower, finisher, and lactating sow rations weekly using tested yellow maize, roasted soya meal, wheat offal, palm kernel cake, and essential amino acid premixes.',
      primaryImageUrl: '/images/farm/nigeria-pig-pen-lasu.jpg',
      primaryPhotoSource: 'wikimedia_reference',
      primaryPhotoAttribution:
        'Reference photograph · Concrete piggery pen and piglets at LASU Epe (Wikimedia Commons, CC BY-SA 4.0)',
      feedImageUrl: '/images/farm/nigeria-feed-warehouse-sacks.jpg',
      feedPhotoSource: 'wikimedia_reference',
      feedPhotoAttribution:
        'Reference photograph · Stacked grain and feed sacks in Nigerian market (Wikimedia Commons, CC BY-SA 4.0)',
    },
  },
  pigs: [
    {
      id: 'pig-og-401',
      tagCode: 'OG-CR-401',
      name: 'Large White & Black Cross Growers (Pen Trio)',
      breed: 'Crossbred',
      category: 'growers',
      ageLabel: '4 Months',
      weightKg: 42,
      sex: 'Mixed Batch',
      quantityAvailable: 6,
      priceNaira: 95000,
      availability: 'Available',
      healthNote: 'Dewormed, concrete-pen raised on OgunGreen 17.5% CP grower ration.',
      penLocation: 'Grower Wing · Pen G1',
      description:
        'Active Large White and black crossbred growers raised in concrete pens with built-in water trough. Ready for rapid finishing or starter stocking.',
      imageUrl: '/assets/aistudio/photo_2026-11-30_09-06-31_40c72769.jpg',
      photoSource: 'owner_upload',
      photoAttribution: 'Farm owner photograph · OgunGreen Farms',
      updatedAt: '2026-11-30T09:06:00Z',
    },
    {
      id: 'pig-og-402',
      tagCode: 'OG-DR-402',
      name: 'Spotted Duroc × Large White Grower',
      breed: 'Crossbred',
      category: 'growers',
      ageLabel: '4.5 Months',
      weightKg: 48,
      sex: 'Mixed Batch',
      quantityAvailable: 4,
      priceNaira: 110000,
      availability: 'Available',
      healthNote: 'Healthy coat, high feed conversion, routine mange & deworming complete.',
      penLocation: 'Grower Wing · Pen G2',
      description:
        'Hardy spotted tan-and-black crossbred grower pig adapted to tropical heat, raised on balanced maize-soya mash.',
      imageUrl: '/assets/aistudio/photo_2026-11-30_09-06-25_7c78596e.jpg',
      photoSource: 'owner_upload',
      photoAttribution: 'Farm owner photograph · OgunGreen Farms',
      updatedAt: '2026-11-30T09:06:00Z',
    },
    {
      id: 'pig-og-403',
      tagCode: 'OG-LW-403',
      name: 'Large White Nursery Growers (Batch of 3+)',
      breed: 'Large White',
      category: 'growers',
      ageLabel: '3.5 Months',
      weightKg: 35,
      sex: 'Mixed Batch',
      quantityAvailable: 9,
      priceNaira: 82000,
      availability: 'Available',
      healthNote: 'Iron-supplemented and dewormed; clean respiratory and skin check.',
      penLocation: 'Grower Wing · Pen G4',
      description:
        'Lean, long-bodied Large White young growers showing strong frame development in concrete pens with continuous trough water.',
      imageUrl: '/assets/aistudio/photo_2026-11-30_09-06-23_7950daf9.jpg',
      photoSource: 'owner_upload',
      photoAttribution: 'Farm owner photograph · OgunGreen Farms',
      updatedAt: '2026-11-30T09:06:00Z',
    },
    {
      id: 'pig-og-404',
      tagCode: 'OG-LW-404',
      name: 'Large White Fast-Gain Growers',
      breed: 'Large White',
      category: 'growers',
      ageLabel: '4 Months',
      weightKg: 40,
      sex: 'Mixed Batch',
      quantityAvailable: 8,
      priceNaira: 92000,
      availability: 'Available',
      healthNote: 'Transitioned cleanly onto 4mm grower pellets; vet inspected.',
      penLocation: 'Grower Wing · Pen G5',
      description:
        'Uniform Large White growers selected for even litter growth and fast turnaround to finisher weight.',
      imageUrl: '/assets/aistudio/photo_2026-11-30_09-06-20_9398c220.jpg',
      photoSource: 'owner_upload',
      photoAttribution: 'Farm owner photograph · OgunGreen Farms',
      updatedAt: '2026-11-30T09:06:00Z',
    },
    {
      id: 'pig-og-405',
      tagCode: 'OG-CR-405',
      name: 'Mixed Crossbred Finisher Starters',
      breed: 'Crossbred',
      category: 'growers',
      ageLabel: '4 Months',
      weightKg: 44,
      sex: 'Mixed Batch',
      quantityAvailable: 5,
      priceNaira: 98000,
      availability: 'Available',
      healthNote: 'Cleared for breeding replacement or finishing; strong appetite.',
      penLocation: 'Grower Wing · Pen G6',
      description:
        'Large White and black crossbred batch ready for bulk or single-head purchase at the farm gate or delivered.',
      imageUrl: '/assets/aistudio/photo_2026-11-30_09-06-28_b1bc6141.jpg',
      photoSource: 'owner_upload',
      photoAttribution: 'Farm owner photograph · OgunGreen Farms',
      updatedAt: '2026-11-30T09:06:00Z',
    },
    {
      id: 'pig-lw-104',
      tagCode: 'OG-LW-104',
      name: 'Large White Breeding Gilt (Point of Service)',
      breed: 'Large White',
      category: 'breeding_stock',
      ageLabel: '7 Months',
      weightKg: 82,
      sex: 'Gilt / Sow (Female)',
      quantityAvailable: 3,
      priceNaira: 185000,
      availability: 'Available',
      healthNote: 'Dewormed (Ivermectin), iron-supplemented, 14 functional teats verified.',
      penLocation: 'Breeding Wing · Pen B2',
      description:
        'Long-bodied Large White replacement gilt adapted to Southwest Nigerian temperatures. Strong legs, calm temperament, and verified maternal genetics.',
      imageUrl: '/images/farm/nigeria-pig-pen-lasu.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · Large White sow and pen at LASU Epe (Wikimedia Commons, CC BY-SA 4.0)',
      updatedAt: '2026-11-28T10:00:00Z',
    },
    {
      id: 'pig-cr-209',
      tagCode: 'OG-CR-209',
      name: 'Large White × Duroc Mature Finisher',
      breed: 'Crossbred',
      category: 'ready_for_sale',
      ageLabel: '6.5 Months',
      weightKg: 98,
      sex: 'Mixed Batch',
      quantityAvailable: 6,
      priceNaira: 220000,
      availability: 'Available',
      healthNote: 'Vet-cleared for slaughter or breeding; raised on 15.5% CP finisher pellets.',
      penLocation: 'Finisher Wing · Pen F4',
      description:
        'Market-ready heavy crossbred hogs delivering high carcass dressing percentage and lean backfat thickness. Weighbridge verification available at farm gate.',
      imageUrl: '/images/farm/nigeria-pig-in-pen.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · Pig in concrete Nigerian pen with water wallow (Wikimedia Commons, CC BY-SA 4.0)',
      updatedAt: '2026-11-28T10:00:00Z',
    },
    {
      id: 'pig-dr-018',
      tagCode: 'OG-DR-018',
      name: 'Red Duroc Purebred Breeding Boar',
      breed: 'Duroc',
      category: 'breeding_stock',
      ageLabel: '9 Months',
      weightKg: 114,
      sex: 'Boar (Male)',
      quantityAvailable: 2,
      priceNaira: 275000,
      availability: 'Available',
      healthNote: 'Active service-ready boar; negative for brucellosis and mange.',
      penLocation: 'Boar Stud Wing · Pen S1',
      description:
        'Fast-growing, muscular red Duroc sire line prized for boosting progeny growth rate, marbling, and heat resilience when crossed with Large White sows.',
      imageUrl: '/images/farm/breed-duroc.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference breed photograph · Duroc pigs feeding at trough (Wikimedia Commons, CC BY-SA 4.0)',
      updatedAt: '2026-11-28T10:00:00Z',
    },
    {
      id: 'pig-lr-042',
      tagCode: 'OG-LR-042',
      name: 'Landrace Breeding Sow (First Parity)',
      breed: 'Landrace',
      category: 'breeding_stock',
      ageLabel: '13 Months',
      weightKg: 132,
      sex: 'Gilt / Sow (Female)',
      quantityAvailable: 2,
      priceNaira: 295000,
      availability: 'Available',
      healthNote: 'Vaccinated, clean udder line, proven litter size of 11 live piglets.',
      penLocation: 'Farrowing Wing · Pen A3',
      description:
        'Docile Landrace sow with long frame and excellent milk yield for commercial farrow-to-finish farms.',
      imageUrl: '/images/farm/breed-landrace.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference breed photograph · Landrace sow (Wikimedia Commons, CC BY-SA 4.0)',
      updatedAt: '2026-11-28T10:00:00Z',
    },
    {
      id: 'pig-pg-311',
      tagCode: 'OG-PG-311',
      name: '8-Week Weaned Crossbred Piglets',
      breed: 'Crossbred',
      category: 'piglets',
      ageLabel: '8 Weeks',
      weightKg: 15,
      sex: 'Mixed Batch',
      quantityAvailable: 14,
      priceNaira: 48000,
      availability: 'Available',
      healthNote: 'Iron dextran at day 3 & 14, transitioned cleanly onto 2mm starter pellets.',
      penLocation: 'Nursery Wing · Pen N2',
      description:
        'Vigorous Large White × Duroc × Landrace weaners ready for starter farms. Sold individually or in starter batches of 5 or 10 with feeding schedule.',
      imageUrl: '/images/farm/piglets-two-months.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · Two-month-old piglets in concrete pen (Wikimedia Commons, CC BY-SA 4.0)',
      updatedAt: '2026-11-28T10:00:00Z',
    },
    {
      id: 'pig-pg-318',
      tagCode: 'OG-PG-318',
      name: '12-Week Grower Piglets (Batch Ready)',
      breed: 'Large White',
      category: 'piglets',
      ageLabel: '12 Weeks',
      weightKg: 26,
      sex: 'Mixed Batch',
      quantityAvailable: 9,
      priceNaira: 68000,
      availability: 'Available',
      healthNote: 'Dewormed at week 10; strong appetite and zero scouring history.',
      penLocation: 'Nursery Wing · Pen N5',
      description:
        'Well-framed 3-month growers past the delicate post-weaning phase, ideal for farmers wanting rapid turnaround to market weight.',
      imageUrl: '/images/farm/piglets-three-months.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · Three-month-old piglets in concrete pen (Wikimedia Commons, CC BY-SA 4.0)',
      updatedAt: '2026-11-28T10:00:00Z',
    },
    {
      id: 'pig-lw-220',
      tagCode: 'OG-LW-220',
      name: 'Mature Large White Slaughter Hog',
      breed: 'Large White',
      category: 'ready_for_sale',
      ageLabel: '7.5 Months',
      weightKg: 106,
      sex: 'Mixed Batch',
      quantityAvailable: 4,
      priceNaira: 235000,
      availability: 'Available',
      healthNote: 'Antibiotic withdrawal completed; clean veterinary inspection certificate.',
      penLocation: 'Finisher Wing · Pen F1',
      description:
        'Heavy market-ready Large White hogs suitable for pork processors, cold-room suppliers, and festive bulk buyers.',
      imageUrl: '/images/farm/breed-large-white.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference breed photograph · Large White sow resting (Wikimedia Commons, CC BY-SA 3.0)',
      updatedAt: '2026-11-28T10:00:00Z',
    },
    {
      id: 'pig-cr-155',
      tagCode: 'OG-CR-155',
      name: '4-Month Crossbred Growers (Trio)',
      breed: 'Crossbred',
      category: 'growers',
      ageLabel: '4 Months',
      weightKg: 44,
      sex: 'Mixed Batch',
      quantityAvailable: 8,
      priceNaira: 98000,
      availability: 'Available',
      healthNote: 'On grower ration (17.5% CP); routine mange spray completed.',
      penLocation: 'Grower Wing · Pen G3',
      description:
        'Uniform mid-cycle growers showing steady 620g/day gain in concrete shaded pens.',
      imageUrl: '/images/farm/nigeria-piglets-shelter.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · Growers in concrete shelter pen (Wikimedia Commons, CC BY-SA 4.0)',
      updatedAt: '2026-11-28T10:00:00Z',
    },
  ],
  feeds: [
    {
      id: 'feed-starter-25',
      sku: 'OGF-STR-25',
      name: 'Creep & Weaner Starter Pellets',
      category: 'starter',
      bagWeightKg: 25,
      crudeProteinPct: 20.5,
      priceNaira: 18500,
      bagsInStock: 64,
      form: '2mm Micro-Pellets',
      ingredientsSummary:
        'Toasted full-fat soya, extruded yellow maize, fishmeal, whey powder, L-lysine, DL-methionine, toxin binder.',
      feedingGuide: 'Feed ad-libitum from week 3 to week 10 (approx. 0.45–0.95 kg/pig/day).',
      imageUrl: '/images/farm/feed-pellets-2mm.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · 2mm livestock starter feed pellets (Wikimedia Commons, CC BY-SA 4.0)',
      updatedAt: '2026-11-28T10:00:00Z',
    },
    {
      id: 'feed-grower-50',
      sku: 'OGF-GRW-50',
      name: 'Grower High-Efficiency Pellets',
      category: 'grower',
      bagWeightKg: 50,
      crudeProteinPct: 17.5,
      priceNaira: 28900,
      bagsInStock: 110,
      form: '4mm Pellets',
      ingredientsSummary:
        'Yellow maize, soyabean meal, wheat offal, palm kernel cake, dicalcium phosphate, vitamin-mineral premix.',
      feedingGuide: 'For pigs 20–55 kg liveweight (1.4–2.1 kg/pig/day split morning and evening).',
      imageUrl: '/images/farm/feed-pellets.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · Pelleted livestock feed in farm bucket (Wikimedia Commons, CC BY-SA 4.0)',
      updatedAt: '2026-11-28T10:00:00Z',
    },
    {
      id: 'feed-finisher-50',
      sku: 'OGF-FIN-50',
      name: 'Finisher Maize-Soya Ration',
      category: 'finisher',
      bagWeightKg: 50,
      crudeProteinPct: 15.5,
      priceNaira: 26400,
      bagsInStock: 92,
      form: 'Coarse Mash',
      ingredientsSummary:
        'Crushed yellow maize, PKC, brewers dried grain, soya meal, limestone, salt, trace minerals.',
      feedingGuide: 'For pigs 55–110 kg liveweight (2.3–3.0 kg/pig/day for firm carcass finish).',
      imageUrl: '/images/farm/nigeria-grain-sacks-kaduna.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · Stacked 50kg feed grain sacks in Nigeria (Wikimedia Commons, CC BY-SA 4.0)',
      updatedAt: '2026-11-28T10:00:00Z',
    },
    {
      id: 'feed-sow-50',
      sku: 'OGF-SOW-50',
      name: 'Lactating & Pregnant Sow Meal',
      category: 'breeder',
      bagWeightKg: 50,
      crudeProteinPct: 16.5,
      priceNaira: 29800,
      bagsInStock: 48,
      form: 'Coarse Mash',
      ingredientsSummary:
        'Yellow maize, soyabean meal, wheat bran, groundnut cake, calcium carbonate, choline chloride, mycotoxin binder.',
      feedingGuide: '2.2 kg/day during gestation; scale to 4.5–5.5 kg/day during peak lactation.',
      imageUrl: '/images/farm/feed-cattle-trough.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · High-fiber pelleted livestock ration (Wikimedia Commons, CC BY-SA 3.0)',
      updatedAt: '2026-11-28T10:00:00Z',
    },
    {
      id: 'feed-pkc-maize-50',
      sku: 'OGF-PKC-50',
      name: 'Maize & PKC Energy Base Blend',
      category: 'concentrate',
      bagWeightKg: 50,
      crudeProteinPct: 13.0,
      priceNaira: 21500,
      bagsInStock: 75,
      form: 'Coarse Mash',
      ingredientsSummary:
        'Cleaned Nigerian yellow maize, mechanical-expelled palm kernel cake, wheat offal.',
      feedingGuide: 'Use at 55–65% inclusion when mixing custom finisher rations with protein concentrate.',
      imageUrl: '/images/farm/nigeria-maize-sacks.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · Nigerian feed-grade maize grain (Wikimedia Commons, CC BY-SA 4.0)',
      updatedAt: '2026-11-28T10:00:00Z',
    },
    {
      id: 'feed-soya-premix-25',
      sku: 'OGF-PRO-25',
      name: 'Soya Protein & Amino Premix Pack',
      category: 'concentrate',
      bagWeightKg: 25,
      crudeProteinPct: 42.0,
      priceNaira: 24000,
      bagsInStock: 39,
      form: 'Dry Concentrate',
      ingredientsSummary:
        'De-hulled roasted soyabean meal, lysine, methionine, threonine, phytase enzyme, bone meal.',
      feedingGuide: 'Blend 1 bag (25kg) per 75kg of maize/wheat-offal energy base.',
      imageUrl: '/images/farm/nigeria-soya-grains.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · Nigerian soya beans and grains (Wikimedia Commons, CC BY-SA 4.0)',
      updatedAt: '2026-11-28T10:00:00Z',
    },
  ],
  gallery: [
    {
      id: 'gal-og-1',
      title: 'Crossbred & Large White Growers in Concrete Pen',
      section: 'Piglets & Stock',
      caption: 'Healthy Large White and black crossbred growers inside our concrete-walled pen.',
      imageUrl: '/assets/aistudio/photo_2026-11-30_09-06-31_40c72769.jpg',
      photoSource: 'owner_upload',
      photoAttribution: 'Farm owner photograph · OgunGreen Farms',
      createdAt: '2026-11-30T09:06:00Z',
    },
    {
      id: 'gal-og-2',
      title: 'Spotted Crossbred Grower at Concrete Trough',
      section: 'Piglets & Stock',
      caption: 'Spotted tan-and-black grower pig in concrete pen alongside built-in water trough.',
      imageUrl: '/assets/aistudio/photo_2026-11-30_09-06-26_12b41e47.jpg',
      photoSource: 'owner_upload',
      photoAttribution: 'Farm owner photograph · OgunGreen Farms',
      createdAt: '2026-11-30T09:06:00Z',
    },
    {
      id: 'gal-og-3',
      title: 'Large White Growers Overhead Inspection',
      section: 'Piggery Pens',
      caption: 'Three lean Large White growers in concrete-floored grower pen.',
      imageUrl: '/assets/aistudio/photo_2026-11-30_09-06-16_bf015a3a.jpg',
      photoSource: 'owner_upload',
      photoAttribution: 'Farm owner photograph · OgunGreen Farms',
      createdAt: '2026-11-30T09:06:00Z',
    },
    {
      id: 'gal-1',
      title: 'Daily Pen Inspection & Feeding',
      section: 'Farmers & Care',
      caption: 'Checking body condition and trough intake during morning feeding rounds.',
      imageUrl: '/images/farm/nigerian-pig-farmer-showing.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · Farmer checking pigs at trough (Wikimedia Commons, CC BY-SA 4.0)',
      createdAt: '2026-11-28T09:00:00Z',
    },
    {
      id: 'gal-2',
      title: 'Concrete Breeding Pens & Litters',
      section: 'Piggery Pens',
      caption: 'Reinforced concrete block walls and iron pen gates built for wash-down hygiene.',
      imageUrl: '/images/farm/nigeria-pig-pen-lasu.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · Pig farming at LASU Epe campus (Wikimedia Commons, CC BY-SA 4.0)',
      createdAt: '2026-11-28T09:05:00Z',
    },
    {
      id: 'gal-3',
      title: 'Shaded Open-Air Piggery Roofs',
      section: 'Piggery Pens',
      caption: 'High-airflow tropical roofing bordered by plantain and banana shade.',
      imageUrl: '/images/farm/nigeria-pig-farm-epe.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · Open-sided Nigerian pig pen at LASU Epe (Wikimedia Commons, CC BY-SA 4.0)',
      createdAt: '2026-11-28T09:10:00Z',
    },
    {
      id: 'gal-4',
      title: 'Weaned Piglet Nursery Wing',
      section: 'Piglets & Stock',
      caption: 'Two-month-old weaners thriving in dry, clean concrete nursery compartments.',
      imageUrl: '/images/farm/piglets-two-months.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · Two-month-old piglets in pen (Wikimedia Commons, CC BY-SA 4.0)',
      createdAt: '2026-11-28T09:15:00Z',
    },
    {
      id: 'gal-5',
      title: '50kg Feed & Grain Sack Depot',
      section: 'Feed Mill & Storage',
      caption: 'Sorted 50kg sacks of maize, soya meal, and milled finisher rations.',
      imageUrl: '/images/farm/nigeria-feed-warehouse-sacks.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · Stacked grain sacks in Nigeria (Wikimedia Commons, CC BY-SA 4.0)',
      createdAt: '2026-11-28T09:20:00Z',
    },
    {
      id: 'gal-6',
      title: 'Freshly Extruded 2mm Starter Pellets',
      section: 'Feed Mill & Storage',
      caption: 'Uniform 2mm micro-pellets formulated for early creep and weaner digestion.',
      imageUrl: '/images/farm/feed-pellets-2mm.jpg',
      photoSource: 'wikimedia_reference',
      photoAttribution:
        'Reference photograph · 2mm feed pellets (Wikimedia Commons, CC BY-SA 4.0)',
      createdAt: '2026-11-28T09:25:00Z',
    },
  ],
  orders: [
    {
      id: 'ord-seed-1',
      orderNumber: 'OGF-1042',
      customerName: 'Chief Adebayo Ogunleye',
      customerPhone: '+234 805 221 4490',
      deliveryZone: 'Ogun State (Abeokuta / Sagamu)',
      deliveryAddress: 'Plot 12, Kobape Agro-Industrial Layout, Abeokuta',
      paymentMethod: 'Bank Transfer',
      items: [
        {
          feedId: 'feed-grower-50',
          name: 'Grower High-Efficiency Pellets',
          bagWeightKg: 50,
          quantity: 10,
          unitPriceNaira: 28900,
        },
        {
          feedId: 'feed-starter-25',
          name: 'Creep & Weaner Starter Pellets',
          bagWeightKg: 25,
          quantity: 4,
          unitPriceNaira: 18500,
        },
      ],
      deliveryFeeNaira: 8500,
      totalNaira: 371500,
      status: 'Confirmed',
      createdAt: '2026-11-27T14:20:00Z',
    },
  ],
  inquiries: [
    {
      id: 'inq-seed-1',
      referenceCode: 'INQ-408',
      pigId: 'pig-pg-311',
      pigName: '8-Week Weaned Crossbred Piglets',
      pigTagCode: 'OG-PG-311',
      buyerName: 'Mrs. Folake Adeyemi',
      buyerPhone: '+234 802 918 3312',
      buyerLocation: 'Ikorodu, Lagos State',
      preferredVisitDate: '2026-12-03',
      requestedQuantity: 6,
      notes: 'Interested in 4 females and 2 males for starter stocking, plus 4 bags of starter feed.',
      status: 'Scheduled',
      createdAt: '2026-11-28T08:15:00Z',
    },
  ],
};

function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export function loadDatabase(): PersistedDatabase {
  ensureDirectories();
  if (!fs.existsSync(DB_PATH)) {
    saveDatabase(DEFAULT_DB);
    return structuredClone(DEFAULT_DB);
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as PersistedDatabase;
    return parsed;
  } catch {
    saveDatabase(DEFAULT_DB);
    return structuredClone(DEFAULT_DB);
  }
}

export function saveDatabase(db: PersistedDatabase): void {
  ensureDirectories();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function loadAdminAuth(): AdminAuthRecord | null {
  ensureDirectories();
  if (!fs.existsSync(AUTH_PATH)) {
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(AUTH_PATH, 'utf8')) as AdminAuthRecord;
  } catch {
    return null;
  }
}

export function saveAdminAuth(record: AdminAuthRecord): void {
  ensureDirectories();
  const tmpPath = `${AUTH_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(record, null, 2), 'utf8');
  fs.renameSync(tmpPath, AUTH_PATH);
}
