import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ClipboardList,
  Image as ImageIcon,
  LayoutTemplate,
  Lock,
  LogOut,
  Package,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { auth, googleProvider } from '../firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  createFeedDoc,
  createGalleryDoc,
  createPigDoc,
  deleteFeedDoc,
  deleteGalleryDoc,
  deletePigDoc,
  saveSiteConfigDoc,
  seedFirestoreCatalogIfNeeded,
  subscribeAdminActivity,
  updateFeedDoc,
  updateGalleryDoc,
  updateInquiryStatusDoc,
  updateOrderStatusDoc,
  updatePigDoc,
} from '../services/farmFirestore';
import type {
  FarmDataset,
  FeedOrder,
  FeedProduct,
  GalleryPhoto,
  LivestockInquiry,
  PigBreed,
  PigCategory,
  PigListing,
  SiteConfig,
} from '../types/farm';
import { formatNaira, formatShortDate } from '../utils/format';
import { AdminImageUploader } from './AdminImageUploader';
import { FarmImage } from './FarmImage';

type AdminTab = 'pigs' | 'feeds' | 'gallery' | 'banners_about' | 'activity';

interface AdminDashboardViewProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  farmData: FarmDataset;
  isLiveFromFirestore: boolean;
}

export function AdminDashboardView({
  user,
  authReady,
  isAdmin,
  farmData,
  isLiveFromFirestore,
}: AdminDashboardViewProps) {
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('pigs');
  const [bannerMessage, setBannerMessage] = useState('');

  // Orders & inquiries
  const [orders, setOrders] = useState<FeedOrder[]>([]);
  const [inquiries, setInquiries] = useState<LivestockInquiry[]>([]);

  // New pig form
  const [showNewPig, setShowNewPig] = useState(false);
  const [newPig, setNewPig] = useState({
    tagCode: '',
    name: '',
    breed: 'Large White' as PigBreed,
    category: 'piglets' as PigCategory,
    ageLabel: '10 Weeks',
    weightKg: 18,
    sex: 'Mixed Batch' as PigListing['sex'],
    quantityAvailable: 4,
    priceNaira: 55000,
    penLocation: 'Nursery Wing · Pen N1',
    healthNote: 'Dewormed & iron-supplemented.',
    description: '',
    imageUrl: '/images/farm/piglets-two-months.jpg',
    photoSource: 'wikimedia_reference' as PigListing['photoSource'],
  });

  // New feed form
  const [showNewFeed, setShowNewFeed] = useState(false);
  const [newFeed, setNewFeed] = useState({
    sku: '',
    name: '',
    category: 'grower' as FeedProduct['category'],
    bagWeightKg: 50,
    crudeProteinPct: 17.5,
    priceNaira: 28000,
    bagsInStock: 40,
    form: '4mm Pellets' as FeedProduct['form'],
    ingredientsSummary: 'Yellow maize, soyabean meal, palm kernel cake, wheat offal, premix.',
    feedingGuide: 'Feed 1.5–2.2 kg per pig daily.',
    imageUrl: '/images/farm/feed-pellets.jpg',
    photoSource: 'wikimedia_reference' as FeedProduct['photoSource'],
  });

  // New gallery photo form
  const [newGallery, setNewGallery] = useState({
    title: '',
    section: 'Piggery Pens' as GalleryPhoto['section'],
    caption: '',
    imageUrl: '',
  });

  // Editable site config draft
  const [siteDraft, setSiteDraft] = useState<SiteConfig>(farmData.siteConfig);

  useEffect(() => {
    setSiteDraft(farmData.siteConfig);
  }, [farmData.siteConfig]);

  // Seed Firestore catalog automatically on first verified admin sign-in if empty
  useEffect(() => {
    if (!user || !isAdmin || isLiveFromFirestore) return;
    let active = true;
    setSeeding(true);
    seedFirestoreCatalogIfNeeded()
      .then((seeded) => {
        if (active && seeded) {
          notify('Live Firestore farm database initialized.');
        }
      })
      .catch(() => {
        if (active) notify('Could not initialize Firestore catalog.');
      })
      .finally(() => {
        if (active) setSeeding(false);
      });
    return () => {
      active = false;
    };
  }, [user, isAdmin, isLiveFromFirestore]);

  // Real-time orders & inquiries listener for verified admin
  useEffect(() => {
    if (!user || !isAdmin) {
      setOrders([]);
      setInquiries([]);
      return;
    }
    const unsub = subscribeAdminActivity(
      (nextOrders, nextInquiries) => {
        setOrders(nextOrders);
        setInquiries(nextInquiries);
      },
      () => {
        notify('Permission or network issue loading live orders.');
      }
    );
    return unsub;
  }, [user, isAdmin]);

  function notify(msg: string) {
    setBannerMessage(msg);
    setTimeout(() => setBannerMessage(''), 4000);
  }

  async function handleGoogleSignIn() {
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    await signOut(auth);
  }

  async function updatePig(id: string, patch: Partial<PigListing>) {
    try {
      await updatePigDoc(id, patch);
      notify('Pig listing updated in Firestore.');
    } catch {
      notify('Failed to update pig listing.');
    }
  }

  async function createPig(e: FormEvent) {
    e.preventDefault();
    try {
      await createPigDoc({
        ...newPig,
        availability: 'Available',
        photoAttribution:
          newPig.photoSource === 'owner_upload'
            ? 'Farm owner photograph · OgunGreen Farms'
            : 'Reference photograph · Wikimedia Commons',
      });
      setShowNewPig(false);
      notify('New pig listing saved to Firestore.');
    } catch {
      notify('Failed to save pig listing.');
    }
  }

  async function deletePig(id: string) {
    try {
      await deletePigDoc(id);
      notify('Pig listing removed from Firestore.');
    } catch {
      notify('Failed to remove pig listing.');
    }
  }

  async function updateFeed(id: string, patch: Partial<FeedProduct>) {
    try {
      await updateFeedDoc(id, patch);
      notify('Feed product updated in Firestore.');
    } catch {
      notify('Failed to update feed product.');
    }
  }

  async function createFeed(e: FormEvent) {
    e.preventDefault();
    try {
      await createFeedDoc({
        ...newFeed,
        photoAttribution:
          newFeed.photoSource === 'owner_upload'
            ? 'Farm owner photograph · OgunGreen Farms'
            : 'Reference photograph · Wikimedia Commons',
      });
      setShowNewFeed(false);
      notify('New feed product saved to Firestore.');
    } catch {
      notify('Failed to save feed product.');
    }
  }

  async function deleteFeed(id: string) {
    try {
      await deleteFeedDoc(id);
      notify('Feed product removed from Firestore.');
    } catch {
      notify('Failed to remove feed product.');
    }
  }

  async function addGalleryPhoto(e: FormEvent) {
    e.preventDefault();
    if (!newGallery.imageUrl) return;
    try {
      await createGalleryDoc({
        ...newGallery,
        photoSource: 'owner_upload',
        photoAttribution: 'Farm owner photograph · OgunGreen Farms',
      });
      setNewGallery({ title: '', section: 'Piggery Pens', caption: '', imageUrl: '' });
      notify('Added new photo to Firestore gallery.');
    } catch {
      notify('Failed to publish gallery photo.');
    }
  }

  async function updateGalleryPhoto(id: string, patch: Partial<GalleryPhoto>) {
    try {
      await updateGalleryDoc(id, patch);
      notify('Gallery photograph updated.');
    } catch {
      notify('Failed to update gallery photo.');
    }
  }

  async function deleteGalleryPhoto(id: string) {
    try {
      await deleteGalleryDoc(id);
      notify('Gallery photo removed.');
    } catch {
      notify('Failed to remove gallery photo.');
    }
  }

  async function saveSiteConfig(nextConfig: SiteConfig) {
    try {
      await saveSiteConfigDoc(nextConfig);
      notify('Homepage banners, bank details & About Us saved to Firestore.');
    } catch {
      notify('Failed to save site settings.');
    }
  }

  async function updateOrderStatus(id: string, status: FeedOrder['status']) {
    try {
      await updateOrderStatusDoc(id, status);
      notify(`Order marked ${status}.`);
    } catch {
      notify('Failed to update order status.');
    }
  }

  async function updateInquiryStatus(id: string, status: LivestockInquiry['status']) {
    try {
      await updateInquiryStatusDoc(id, status);
      notify(`Inquiry marked ${status}.`);
    } catch {
      notify('Failed to update inquiry status.');
    }
  }

  if (!authReady) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 text-center text-sm text-[#5C5E56]">
        Checking Firebase admin session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white border border-[#E4E0D8] rounded-2xl p-7 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#ECE9E1] flex items-center justify-center text-[#1B4D3E]">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs text-[#5C5E56]">OgunGreen Farms Management</p>
              <h1 className="font-display text-xl font-bold text-[#181A16]">
                Farm Owner Sign In
              </h1>
            </div>
          </div>

          <p className="text-sm text-[#5C5E56] leading-relaxed">
            Sign in with your verified Google farm administrator account to manage live Firestore pigs, feeds, photos, bank details, orders, and inquiries.
          </p>

          {authError && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {authError}
            </p>
          )}

          <button
            type="button"
            disabled={authBusy}
            onClick={handleGoogleSignIn}
            className="w-full py-2.5 px-4 rounded-lg bg-[#1B4D3E] text-white text-sm font-semibold hover:bg-[#153D31] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {authBusy ? 'Signing In...' : 'Sign In with Google'}
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white border border-[#E4E0D8] rounded-2xl p-7 space-y-4">
          <h1 className="font-display text-xl font-bold text-[#181A16]">
            Access Restricted
          </h1>
          <p className="text-sm text-[#5C5E56] leading-relaxed">
            Signed in as <span className="font-mono text-[#181A16]">{user.email}</span>, which does not have farm administrator access. Please sign in with{' '}
            <span className="font-mono text-[#181A16]">{BOOTSTRAPPED_ADMIN_EMAIL}</span>.
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full py-2.5 px-4 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] text-sm font-semibold text-[#181A16] hover:bg-[#ECE9E1] cursor-pointer"
          >
            Sign Out &amp; Switch Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 bg-white border border-[#E4E0D8] rounded-xl p-4 space-y-4">
          <div className="pb-3 border-b border-[#E4E0D8]">
            <p className="text-xs text-[#5C5E56]">Farm Owner Console</p>
            <h1 className="font-display text-lg font-bold text-[#181A16]">
              Media &amp; Inventory
            </h1>
          </div>

          <nav className="space-y-1" aria-label="Admin sections">
            {[
              { id: 'pigs' as const, label: `Available Pigs (${farmData.pigs.length})`, icon: Package },
              { id: 'feeds' as const, label: `Pig Feeds (${farmData.feeds.length})`, icon: Package },
              { id: 'gallery' as const, label: `Farm Gallery (${farmData.gallery.length})`, icon: ImageIcon },
              { id: 'banners_about' as const, label: 'Banners & About Us', icon: LayoutTemplate },
              {
                id: 'activity' as const,
                label: `Orders & Inquiries (${orders.length + inquiries.length})`,
                icon: ClipboardList,
              },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1B4D3E] text-white'
                      : 'text-[#181A16] hover:bg-[#F3F1EC]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-[#E4E0D8] space-y-2">
            <p className="px-3 text-[11px] font-mono text-[#5C5E56] truncate">
              {user.email}
            </p>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#5C5E56] hover:text-[#181A16] hover:bg-[#F3F1EC] cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <section className="lg:col-span-9 space-y-6">
          <div className="bg-white border border-[#E4E0D8] rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#5C5E56]">
                OgunGreen Admin /{' '}
                {activeTab === 'pigs'
                  ? 'Available Pigs'
                  : activeTab === 'feeds'
                    ? 'Pig Feeds Shop'
                    : activeTab === 'gallery'
                      ? 'Farm Photo Gallery'
                      : activeTab === 'banners_about'
                        ? 'Homepage Banners & About Us'
                        : 'Customer Orders & Inquiries'}
              </p>
              <p className="text-xs text-[#5C5E56] mt-0.5">
                {seeding
                  ? 'Syncing initial farm catalog to Cloud Firestore...'
                  : 'Connected to Cloud Firestore · Uploaded images are automatically optimized to WebP/JPEG.'}
              </p>
            </div>
            {bannerMessage && (
              <p className="text-xs font-semibold text-[#1B4D3E] bg-[#ECE9E1] px-3 py-1.5 rounded-lg">
                {bannerMessage}
              </p>
            )}
          </div>

          {/* TAB 1: PIGS */}
          {activeTab === 'pigs' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[#181A16]">
                  Individual Pig Photos &amp; Stock
                </h2>
                <button
                  type="button"
                  onClick={() => setShowNewPig((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold hover:bg-[#153D31] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{showNewPig ? 'Cancel' : 'Add Pig Listing'}</span>
                </button>
              </div>

              {showNewPig && (
                <form
                  onSubmit={createPig}
                  className="bg-white border border-[#E4E0D8] rounded-xl p-5 space-y-4"
                >
                  <h3 className="font-display text-base font-semibold text-[#181A16]">
                    New Pig Listing
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Tag Code (e.g. OG-LW-401)"
                      value={newPig.tagCode}
                      onChange={(e) => setNewPig({ ...newPig, tagCode: e.target.value })}
                      className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Listing Name"
                      value={newPig.name}
                      onChange={(e) => setNewPig({ ...newPig, name: e.target.value })}
                      className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg sm:col-span-2"
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <select
                      value={newPig.breed}
                      onChange={(e) =>
                        setNewPig({ ...newPig, breed: e.target.value as PigBreed })
                      }
                      className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                    >
                      <option value="Large White">Large White</option>
                      <option value="Landrace">Landrace</option>
                      <option value="Duroc">Duroc</option>
                      <option value="Crossbred">Crossbred</option>
                    </select>
                    <select
                      value={newPig.category}
                      onChange={(e) =>
                        setNewPig({ ...newPig, category: e.target.value as PigCategory })
                      }
                      className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                    >
                      <option value="piglets">Young Piglets</option>
                      <option value="growers">Growers</option>
                      <option value="breeding_stock">Breeding Stock</option>
                      <option value="ready_for_sale">Ready for Sale</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      placeholder="Weight (kg)"
                      value={newPig.weightKg}
                      onChange={(e) => setNewPig({ ...newPig, weightKg: Number(e.target.value) })}
                      className="px-3 py-2 text-sm font-mono border border-[#E4E0D8] rounded-lg"
                    />
                    <input
                      type="number"
                      min={1000}
                      placeholder="Price (₦)"
                      value={newPig.priceNaira}
                      onChange={(e) =>
                        setNewPig({ ...newPig, priceNaira: Number(e.target.value) })
                      }
                      className="px-3 py-2 text-sm font-mono border border-[#E4E0D8] rounded-lg"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Description & feeding background..."
                    value={newPig.description}
                    onChange={(e) => setNewPig({ ...newPig, description: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <AdminImageUploader
                      prefix="pig"
                      buttonLabel="Upload Pig Photo"
                      onUploaded={(url) =>
                        setNewPig({ ...newPig, imageUrl: url, photoSource: 'owner_upload' })
                      }
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold cursor-pointer"
                    >
                      Save New Pig
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {farmData.pigs.map((pig) => (
                  <div
                    key={pig.id}
                    className="bg-white border border-[#E4E0D8] rounded-xl p-4 flex flex-col md:flex-row gap-4 items-start md:items-center"
                  >
                    <div className="w-full md:w-36 aspect-[4/3] rounded-lg overflow-hidden shrink-0 border border-[#E4E0D8]">
                      <FarmImage src={pig.imageUrl} alt={pig.name} />
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-mono text-[#5C5E56]">
                            {pig.tagCode} · {pig.breed} ·{' '}
                            {pig.photoSource === 'owner_upload'
                              ? 'Owner photo'
                              : 'Reference photo'}
                          </p>
                          <h3 className="font-display text-base font-semibold text-[#181A16]">
                            {pig.name}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => deletePig(pig.id)}
                          aria-label={`Delete ${pig.name}`}
                          className="p-1.5 text-[#5C5E56] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <label className="flex items-center gap-1.5">
                          <span className="text-[#5C5E56]">Price ₦</span>
                          <input
                            type="number"
                            defaultValue={pig.priceNaira}
                            onBlur={(e) => {
                              const val = Number(e.target.value);
                              if (val && val !== pig.priceNaira) {
                                updatePig(pig.id, { priceNaira: val });
                              }
                            }}
                            className="w-28 px-2 py-1 font-mono tabular-nums border border-[#E4E0D8] rounded"
                          />
                        </label>
                        <label className="flex items-center gap-1.5">
                          <span className="text-[#5C5E56]">Head</span>
                          <input
                            type="number"
                            min={0}
                            defaultValue={pig.quantityAvailable}
                            onBlur={(e) => {
                              const val = Number(e.target.value);
                              if (Number.isFinite(val) && val !== pig.quantityAvailable) {
                                updatePig(pig.id, { quantityAvailable: val });
                              }
                            }}
                            className="w-16 px-2 py-1 font-mono tabular-nums border border-[#E4E0D8] rounded"
                          />
                        </label>
                        <select
                          value={pig.availability}
                          onChange={(e) =>
                            updatePig(pig.id, {
                              availability: e.target.value as PigListing['availability'],
                            })
                          }
                          className="px-2 py-1 border border-[#E4E0D8] rounded bg-[#FAF9F6]"
                        >
                          <option value="Available">Available</option>
                          <option value="Reserved">Reserved</option>
                          <option value="Sold">Sold</option>
                        </select>
                      </div>

                      <AdminImageUploader
                        prefix={`pig-${pig.tagCode}`}
                        buttonLabel="Replace Pig Photo"
                        onUploaded={(url) =>
                          updatePig(pig.id, {
                            imageUrl: url,
                            photoSource: 'owner_upload',
                            photoAttribution: 'Uploaded by OgunGreen Farms',
                          })
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: FEEDS */}
          {activeTab === 'feeds' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[#181A16]">
                  Pig Feed Products &amp; Bag Photos
                </h2>
                <button
                  type="button"
                  onClick={() => setShowNewFeed((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold hover:bg-[#153D31] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{showNewFeed ? 'Cancel' : 'Add Feed Product'}</span>
                </button>
              </div>

              {showNewFeed && (
                <form
                  onSubmit={createFeed}
                  className="bg-white border border-[#E4E0D8] rounded-xl p-5 space-y-4"
                >
                  <h3 className="font-display text-base font-semibold text-[#181A16]">
                    New Feed SKU
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="SKU (e.g. OGF-FIN-25)"
                      value={newFeed.sku}
                      onChange={(e) => setNewFeed({ ...newFeed, sku: e.target.value })}
                      className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Product Name"
                      value={newFeed.name}
                      onChange={(e) => setNewFeed({ ...newFeed, name: e.target.value })}
                      className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg sm:col-span-2"
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <select
                      value={newFeed.category}
                      onChange={(e) =>
                        setNewFeed({
                          ...newFeed,
                          category: e.target.value as FeedProduct['category'],
                        })
                      }
                      className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                    >
                      <option value="starter">Starter</option>
                      <option value="grower">Grower</option>
                      <option value="finisher">Finisher</option>
                      <option value="breeder">Breeder</option>
                      <option value="concentrate">Concentrate</option>
                    </select>
                    <input
                      type="number"
                      placeholder="Bag Weight (kg)"
                      value={newFeed.bagWeightKg}
                      onChange={(e) =>
                        setNewFeed({ ...newFeed, bagWeightKg: Number(e.target.value) })
                      }
                      className="px-3 py-2 text-sm font-mono border border-[#E4E0D8] rounded-lg"
                    />
                    <input
                      type="number"
                      placeholder="Price (₦)"
                      value={newFeed.priceNaira}
                      onChange={(e) =>
                        setNewFeed({ ...newFeed, priceNaira: Number(e.target.value) })
                      }
                      className="px-3 py-2 text-sm font-mono border border-[#E4E0D8] rounded-lg"
                    />
                    <input
                      type="number"
                      placeholder="Bags in Stock"
                      value={newFeed.bagsInStock}
                      onChange={(e) =>
                        setNewFeed({ ...newFeed, bagsInStock: Number(e.target.value) })
                      }
                      className="px-3 py-2 text-sm font-mono border border-[#E4E0D8] rounded-lg"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <AdminImageUploader
                      prefix="feed"
                      buttonLabel="Upload Feed Photo"
                      onUploaded={(url) =>
                        setNewFeed({ ...newFeed, imageUrl: url, photoSource: 'owner_upload' })
                      }
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold cursor-pointer"
                    >
                      Save New Feed
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {farmData.feeds.map((feed) => (
                  <div
                    key={feed.id}
                    className="bg-white border border-[#E4E0D8] rounded-xl p-4 flex flex-col md:flex-row gap-4 items-start md:items-center"
                  >
                    <div className="w-full md:w-36 aspect-[4/3] rounded-lg overflow-hidden shrink-0 border border-[#E4E0D8]">
                      <FarmImage src={feed.imageUrl} alt={feed.name} />
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-mono text-[#5C5E56]">
                            {feed.sku} · {feed.bagWeightKg}kg ·{' '}
                            {feed.photoSource === 'owner_upload'
                              ? 'Owner photo'
                              : 'Reference photo'}
                          </p>
                          <h3 className="font-display text-base font-semibold text-[#181A16]">
                            {feed.name}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteFeed(feed.id)}
                          aria-label={`Delete ${feed.name}`}
                          className="p-1.5 text-[#5C5E56] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <label className="flex items-center gap-1.5">
                          <span className="text-[#5C5E56]">Bag Price ₦</span>
                          <input
                            type="number"
                            defaultValue={feed.priceNaira}
                            onBlur={(e) => {
                              const val = Number(e.target.value);
                              if (val && val !== feed.priceNaira) {
                                updateFeed(feed.id, { priceNaira: val });
                              }
                            }}
                            className="w-28 px-2 py-1 font-mono tabular-nums border border-[#E4E0D8] rounded"
                          />
                        </label>
                        <label className="flex items-center gap-1.5">
                          <span className="text-[#5C5E56]">Depot Stock</span>
                          <input
                            type="number"
                            min={0}
                            defaultValue={feed.bagsInStock}
                            onBlur={(e) => {
                              const val = Number(e.target.value);
                              if (Number.isFinite(val) && val !== feed.bagsInStock) {
                                updateFeed(feed.id, { bagsInStock: val });
                              }
                            }}
                            className="w-20 px-2 py-1 font-mono tabular-nums border border-[#E4E0D8] rounded"
                          />
                        </label>
                      </div>

                      <AdminImageUploader
                        prefix={`feed-${feed.sku}`}
                        buttonLabel="Replace Feed Photo"
                        onUploaded={(url) =>
                          updateFeed(feed.id, {
                            imageUrl: url,
                            photoSource: 'owner_upload',
                            photoAttribution: 'Uploaded by OgunGreen Farms',
                          })
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: FARM GALLERY */}
          {activeTab === 'gallery' && (
            <div className="space-y-6">
              <form
                onSubmit={addGalleryPhoto}
                className="bg-white border border-[#E4E0D8] rounded-xl p-5 space-y-4"
              >
                <h2 className="font-display text-lg font-bold text-[#181A16]">
                  Upload New Farm Gallery Photograph
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Photo Title (e.g. Morning Feeding in Pen B)"
                    value={newGallery.title}
                    onChange={(e) => setNewGallery({ ...newGallery, title: e.target.value })}
                    className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                  />
                  <select
                    value={newGallery.section}
                    onChange={(e) =>
                      setNewGallery({
                        ...newGallery,
                        section: e.target.value as GalleryPhoto['section'],
                      })
                    }
                    className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                  >
                    <option value="Piggery Pens">Piggery Pens</option>
                    <option value="Piglets & Stock">Piglets &amp; Stock</option>
                    <option value="Feed Mill & Storage">Feed Mill &amp; Storage</option>
                    <option value="Farmers & Care">Farmers &amp; Care</option>
                  </select>
                </div>
                <input
                  type="text"
                  placeholder="Short realistic caption..."
                  value={newGallery.caption}
                  onChange={(e) => setNewGallery({ ...newGallery, caption: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                />
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <AdminImageUploader
                    prefix="gallery"
                    buttonLabel={
                      newGallery.imageUrl ? 'Photo Ready · Change File' : 'Select & Optimize Photo'
                    }
                    onUploaded={(url) => setNewGallery({ ...newGallery, imageUrl: url })}
                  />
                  <button
                    type="submit"
                    disabled={!newGallery.imageUrl}
                    className="px-4 py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    Publish to Gallery
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {farmData.gallery.map((photo) => (
                  <div
                    key={photo.id}
                    className="bg-white border border-[#E4E0D8] rounded-xl overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden">
                      <FarmImage src={photo.imageUrl} alt={photo.title} />
                    </div>
                    <div className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs text-[#5C5E56]">
                            {photo.section} ·{' '}
                            {photo.photoSource === 'owner_upload'
                              ? 'Owner photo'
                              : 'Reference photo'}
                          </p>
                          <h3 className="font-display text-sm font-semibold text-[#181A16]">
                            {photo.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteGalleryPhoto(photo.id)}
                          aria-label={`Remove ${photo.title}`}
                          className="p-1.5 text-[#5C5E56] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <AdminImageUploader
                        prefix="gallery-replace"
                        buttonLabel="Replace Gallery Photo"
                        onUploaded={(url) =>
                          updateGalleryPhoto(photo.id, {
                            imageUrl: url,
                            photoSource: 'owner_upload',
                            photoAttribution: 'Uploaded by OgunGreen Farms',
                          })
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: BANNERS & ABOUT US */}
          {activeTab === 'banners_about' && (
            <div className="space-y-6">
              {/* Homepage Hero Banner */}
              <div className="bg-white border border-[#E4E0D8] rounded-xl p-5 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#181A16]">
                  Homepage Hero Banner
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  <div className="md:col-span-5 aspect-[16/10] rounded-lg overflow-hidden border border-[#E4E0D8]">
                    <FarmImage
                      src={siteDraft.heroBanner.imageUrl}
                      alt="Homepage Hero Banner"
                    />
                  </div>
                  <div className="md:col-span-7 space-y-3">
                    <input
                      type="text"
                      value={siteDraft.heroBanner.title}
                      onChange={(e) =>
                        setSiteDraft({
                          ...siteDraft,
                          heroBanner: { ...siteDraft.heroBanner, title: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                    />
                    <textarea
                      rows={2}
                      value={siteDraft.heroBanner.subtitle}
                      onChange={(e) =>
                        setSiteDraft({
                          ...siteDraft,
                          heroBanner: { ...siteDraft.heroBanner, subtitle: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                    />
                    <AdminImageUploader
                      prefix="hero-banner"
                      maxDimension={1600}
                      buttonLabel="Replace Hero Banner Photo"
                      onUploaded={(url) => {
                        const updated: SiteConfig = {
                          ...siteDraft,
                          heroBanner: {
                            ...siteDraft.heroBanner,
                            imageUrl: url,
                            photoSource: 'owner_upload',
                            photoAttribution: 'Uploaded by OgunGreen Farms',
                          },
                        };
                        setSiteDraft(updated);
                        saveSiteConfig(updated);
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Secondary Homepage Banner */}
              <div className="bg-white border border-[#E4E0D8] rounded-xl p-5 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#181A16]">
                  Homepage Secondary Biosecurity Banner
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  <div className="md:col-span-5 aspect-[16/10] rounded-lg overflow-hidden border border-[#E4E0D8]">
                    <FarmImage
                      src={siteDraft.secondaryBanner.imageUrl}
                      alt="Secondary Farm Banner"
                    />
                  </div>
                  <div className="md:col-span-7 space-y-3">
                    <input
                      type="text"
                      value={siteDraft.secondaryBanner.title}
                      onChange={(e) =>
                        setSiteDraft({
                          ...siteDraft,
                          secondaryBanner: {
                            ...siteDraft.secondaryBanner,
                            title: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                    />
                    <textarea
                      rows={2}
                      value={siteDraft.secondaryBanner.subtitle}
                      onChange={(e) =>
                        setSiteDraft({
                          ...siteDraft,
                          secondaryBanner: {
                            ...siteDraft.secondaryBanner,
                            subtitle: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                    />
                    <AdminImageUploader
                      prefix="secondary-banner"
                      maxDimension={1600}
                      buttonLabel="Replace Secondary Banner Photo"
                      onUploaded={(url) => {
                        const updated: SiteConfig = {
                          ...siteDraft,
                          secondaryBanner: {
                            ...siteDraft.secondaryBanner,
                            imageUrl: url,
                            photoSource: 'owner_upload',
                            photoAttribution: 'Uploaded by OgunGreen Farms',
                          },
                        };
                        setSiteDraft(updated);
                        saveSiteConfig(updated);
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* About Us Section */}
              <div className="bg-white border border-[#E4E0D8] rounded-xl p-5 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#181A16]">
                  About Us Photos &amp; Farm Details
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-[#5C5E56]">
                      About Us — Piggery Pen Photo
                    </p>
                    <div className="aspect-[16/10] rounded-lg overflow-hidden border border-[#E4E0D8]">
                      <FarmImage
                        src={siteDraft.aboutSection.primaryImageUrl}
                        alt="About Us piggery"
                      />
                    </div>
                    <AdminImageUploader
                      prefix="about-pens"
                      buttonLabel="Replace About Piggery Photo"
                      onUploaded={(url) => {
                        const updated: SiteConfig = {
                          ...siteDraft,
                          aboutSection: {
                            ...siteDraft.aboutSection,
                            primaryImageUrl: url,
                            primaryPhotoSource: 'owner_upload',
                            primaryPhotoAttribution: 'Uploaded by OgunGreen Farms',
                          },
                        };
                        setSiteDraft(updated);
                        saveSiteConfig(updated);
                      }}
                    />
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-medium text-[#5C5E56]">
                      About Us — Feed Storage Photo
                    </p>
                    <div className="aspect-[16/10] rounded-lg overflow-hidden border border-[#E4E0D8]">
                      <FarmImage
                        src={siteDraft.aboutSection.feedImageUrl}
                        alt="About Us feed storage"
                      />
                    </div>
                    <AdminImageUploader
                      prefix="about-feed"
                      buttonLabel="Replace About Feed Photo"
                      onUploaded={(url) => {
                        const updated: SiteConfig = {
                          ...siteDraft,
                          aboutSection: {
                            ...siteDraft.aboutSection,
                            feedImageUrl: url,
                            feedPhotoSource: 'owner_upload',
                            feedPhotoAttribution: 'Uploaded by OgunGreen Farms',
                          },
                        };
                        setSiteDraft(updated);
                        saveSiteConfig(updated);
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <input
                    type="text"
                    value={siteDraft.aboutSection.headline}
                    onChange={(e) =>
                      setSiteDraft({
                        ...siteDraft,
                        aboutSection: { ...siteDraft.aboutSection, headline: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                  />
                  <textarea
                    rows={3}
                    value={siteDraft.aboutSection.storyParagraphOne}
                    onChange={(e) =>
                      setSiteDraft({
                        ...siteDraft,
                        aboutSection: {
                          ...siteDraft.aboutSection,
                          storyParagraphOne: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      placeholder="Farm Location"
                      value={siteDraft.locationLabel}
                      onChange={(e) =>
                        setSiteDraft({ ...siteDraft, locationLabel: e.target.value })
                      }
                      className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Phone Number"
                      value={siteDraft.phoneNumber}
                      onChange={(e) =>
                        setSiteDraft({ ...siteDraft, phoneNumber: e.target.value })
                      }
                      className="px-3 py-2 text-sm font-mono border border-[#E4E0D8] rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="WhatsApp Checkout Number"
                      value={siteDraft.whatsappNumber}
                      onChange={(e) =>
                        setSiteDraft({ ...siteDraft, whatsappNumber: e.target.value })
                      }
                      className="px-3 py-2 text-sm font-mono border border-[#E4E0D8] rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      placeholder="Bank Name"
                      value={siteDraft.bankDetails?.bankName || ''}
                      onChange={(e) =>
                        setSiteDraft({
                          ...siteDraft,
                          bankDetails: {
                            bankName: e.target.value,
                            accountName: siteDraft.bankDetails?.accountName || 'OgunGreen Farms',
                            accountNumber: siteDraft.bankDetails?.accountNumber || '',
                          },
                        })
                      }
                      className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Account Name"
                      value={siteDraft.bankDetails?.accountName || ''}
                      onChange={(e) =>
                        setSiteDraft({
                          ...siteDraft,
                          bankDetails: {
                            bankName: siteDraft.bankDetails?.bankName || '',
                            accountName: e.target.value,
                            accountNumber: siteDraft.bankDetails?.accountNumber || '',
                          },
                        })
                      }
                      className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Account Number"
                      value={siteDraft.bankDetails?.accountNumber || ''}
                      onChange={(e) =>
                        setSiteDraft({
                          ...siteDraft,
                          bankDetails: {
                            bankName: siteDraft.bankDetails?.bankName || '',
                            accountName: siteDraft.bankDetails?.accountName || 'OgunGreen Farms',
                            accountNumber: e.target.value,
                          },
                        })
                      }
                      className="px-3 py-2 text-sm font-mono border border-[#E4E0D8] rounded-lg"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => saveSiteConfig(siteDraft)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold hover:bg-[#153D31] cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Banner &amp; About Text</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ORDERS & INQUIRIES */}
          {activeTab === 'activity' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#E4E0D8] rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E4E0D8]">
                  <h2 className="font-display text-base font-bold text-[#181A16]">
                    Feed Bag Orders ({orders.length})
                  </h2>
                </div>
                {orders.length === 0 ? (
                  <p className="p-6 text-sm text-[#5C5E56]">No feed orders placed yet.</p>
                ) : (
                  <div className="divide-y divide-[#E4E0D8]">
                    {orders.map((ord) => (
                      <div
                        key={ord.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm"
                      >
                        <div className="space-y-1">
                          <p className="text-xs font-mono text-[#5C5E56]">
                            {ord.orderNumber} · {formatShortDate(ord.createdAt)} ·{' '}
                            {ord.paymentMethod}
                          </p>
                          <p className="font-semibold text-[#181A16]">
                            {ord.customerName} ({ord.customerPhone})
                          </p>
                          <p className="text-xs text-[#5C5E56]">
                            {ord.items
                              .map((i) => `${i.quantity}× ${i.name}`)
                              .join(', ')}{' '}
                            — {ord.deliveryZone}
                          </p>
                          {(ord.transferReference || ord.receiptImageUrl) && (
                            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                              {ord.transferReference && (
                                <span className="font-mono text-[#181A16]">
                                  Ref: {ord.transferReference}
                                </span>
                              )}
                              {ord.receiptImageUrl && (
                                <a
                                  href={ord.receiptImageUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#1B4D3E] font-semibold underline"
                                >
                                  View Payment Receipt
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono tabular-nums font-semibold text-[#181A16]">
                            {formatNaira(ord.totalNaira)}
                          </span>
                          <select
                            value={ord.status}
                            onChange={(e) =>
                              updateOrderStatus(ord.id, e.target.value as FeedOrder['status'])
                            }
                            className="px-2.5 py-1.5 text-xs border border-[#E4E0D8] rounded-lg bg-[#FAF9F6]"
                          >
                            <option value="Pending">Pending</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Dispatched">Dispatched</option>
                            <option value="Completed">Completed</option>
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#E4E0D8] rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E4E0D8]">
                  <h2 className="font-display text-base font-bold text-[#181A16]">
                    Livestock Pen Inspection Inquiries ({inquiries.length})
                  </h2>
                </div>
                {inquiries.length === 0 ? (
                  <p className="p-6 text-sm text-[#5C5E56]">No livestock inquiries yet.</p>
                ) : (
                  <div className="divide-y divide-[#E4E0D8]">
                    {inquiries.map((inq) => (
                      <div
                        key={inq.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm"
                      >
                        <div className="space-y-1">
                          <p className="text-xs font-mono text-[#5C5E56]">
                            {inq.referenceCode} · {inq.pigTagCode} · Visit:{' '}
                            {inq.preferredVisitDate}
                          </p>
                          <p className="font-semibold text-[#181A16]">
                            {inq.buyerName} ({inq.buyerPhone}) — {inq.requestedQuantity} head
                          </p>
                          <p className="text-xs text-[#5C5E56]">
                            {inq.pigName} · {inq.buyerLocation}
                            {inq.notes ? ` · "${inq.notes}"` : ''}
                          </p>
                        </div>
                        <select
                          value={inq.status}
                          onChange={(e) =>
                            updateInquiryStatus(
                              inq.id,
                              e.target.value as LivestockInquiry['status']
                            )
                          }
                          className="px-2.5 py-1.5 text-xs border border-[#E4E0D8] rounded-lg bg-[#FAF9F6] shrink-0"
                        >
                          <option value="New">New</option>
                          <option value="Scheduled">Scheduled</option>
                          <option value="Reserved">Reserved</option>
                          <option value="Closed">Closed</option>
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
