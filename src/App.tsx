import { onAuthStateChanged, type User } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { AboutFarmView } from './components/AboutFarmView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { CartDrawer } from './components/CartDrawer';
import { FeedsShopView } from './components/FeedsShopView';
import { HomeView } from './components/HomeView';
import { Navbar, type ActiveRoute } from './components/Navbar';
import { PigsCatalogView } from './components/PigsCatalogView';
import { DELIVERY_ZONES } from './data/defaultFarmCatalog';
import { auth } from './firebase';
import {
  checkIsVerifiedAdmin,
  subscribePublicFarmData,
} from './services/farmFirestore';
import type { CartItem, FarmDataset, PigListing } from './types/farm';

function getInitialRoute(): ActiveRoute {
  if (typeof window === 'undefined') return 'home';
  const hash = window.location.hash.replace('#', '').toLowerCase();
  const path = window.location.pathname.replace(/^\//, '').toLowerCase();
  const target = hash || path;
  if (target === 'pigs' || target === 'feeds' || target === 'about' || target === 'admin') {
    return target;
  }
  return 'home';
}

export default function App() {
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>(getInitialRoute);
  const [farmData, setFarmData] = useState<FarmDataset | null>(null);
  const [isLiveFromFirestore, setIsLiveFromFirestore] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [selectedPig, setSelectedPig] = useState<PigListing | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartToast, setCartToast] = useState('');

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        const verified = await checkIsVerifiedAdmin(user);
        setIsAdmin(verified);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubAuth;
  }, []);

  useEffect(() => {
    const unsubData = subscribePublicFarmData(
      (data, live) => {
        setFarmData(data);
        setIsLiveFromFirestore(live);
        setLoadError('');
      },
      () => {
        setLoadError('Unable to load OgunGreen Farms catalog from Firestore. Please refresh.');
      }
    );
    return unsubData;
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '').toLowerCase();
      if (hash === 'home' || hash === 'pigs' || hash === 'feeds' || hash === 'about' || hash === 'admin') {
        setActiveRoute(hash);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  function navigateTo(route: ActiveRoute) {
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleAddToCart(feedId: string) {
    const feed = farmData?.feeds.find((f) => f.id === feedId);
    if (!feed || feed.bagsInStock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.feedId === feedId);
      if (existing) {
        return prev.map((item) =>
          item.feedId === feedId
            ? { ...item, quantity: Math.min(feed.bagsInStock, item.quantity + 1) }
            : item
        );
      }
      return [...prev, { feedId, quantity: 1 }];
    });
    setCartToast(`Added 1 × ${feed.name} (${feed.bagWeightKg}kg)`);
    setTimeout(() => setCartToast(''), 2500);
  }

  function handleUpdateCartQty(feedId: string, delta: number) {
    const feed = farmData?.feeds.find((f) => f.id === feedId);
    const maxQty = feed?.bagsInStock ?? 99;
    setCart((prev) =>
      prev
        .map((item) =>
          item.feedId === feedId
            ? { ...item, quantity: Math.min(maxQty, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function handleRemoveCartItem(feedId: string) {
    setCart((prev) => prev.filter((item) => item.feedId !== feedId));
  }

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-white border border-[#E4E0D8] rounded-xl p-6 max-w-md text-center space-y-3">
          <p className="font-display text-lg font-semibold text-[#181A16]">
            Catalog Unavailable
          </p>
          <p className="text-sm text-[#5C5E56]">{loadError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-[#1B4D3E] text-white text-sm font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!farmData) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-[#5C5E56]">
        Loading OgunGreen Farms...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#181A16]">
      <Navbar
        farmName={farmData.siteConfig.farmName}
        activeRoute={activeRoute}
        onNavigate={setActiveRoute}
        cartCount={totalCartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      {cartToast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 bg-[#181A16] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 text-xs font-medium"
        >
          <span>{cartToast}</span>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="underline text-[#D1FAE5] font-semibold cursor-pointer"
          >
            View Cart
          </button>
        </div>
      )}

      <main className="flex-1">
        {activeRoute === 'home' && (
          <HomeView
            siteConfig={farmData.siteConfig}
            pigs={farmData.pigs}
            feeds={farmData.feeds}
            onNavigate={setActiveRoute}
            onSelectPig={(pig) => {
              setSelectedPig(pig);
              setActiveRoute('pigs');
            }}
            onAddToCart={handleAddToCart}
          />
        )}

        {activeRoute === 'pigs' && (
          <PigsCatalogView
            pigs={farmData.pigs}
            whatsappNumber={farmData.siteConfig.whatsappNumber}
            selectedPig={selectedPig}
            onSelectPig={setSelectedPig}
            onInquiryCreated={() => {
              // Inquiry persisted in Cloud Firestore
            }}
          />
        )}

        {activeRoute === 'feeds' && (
          <FeedsShopView feeds={farmData.feeds} onAddToCart={handleAddToCart} />
        )}

        {activeRoute === 'about' && (
          <AboutFarmView
            siteConfig={farmData.siteConfig}
            gallery={farmData.gallery}
          />
        )}

        {activeRoute === 'admin' && (
          <AdminDashboardView
            user={authUser}
            authReady={authReady}
            isAdmin={isAdmin}
            farmData={farmData}
            isLiveFromFirestore={isLiveFromFirestore}
          />
        )}
      </main>

      <footer className="border-t border-[#E4E0D8] bg-white mt-auto">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5C5E56]">
          <div className="space-y-1">
            <p className="font-display text-sm font-semibold text-[#181A16]">
              {farmData.siteConfig.farmName}
            </p>
            <p>
              {farmData.siteConfig.locationLabel} · {farmData.siteConfig.phoneNumber} ·{' '}
              {farmData.siteConfig.email}
            </p>
            <p className="text-[11px] text-[#5C5E56]">
              Initial reference photographs are sourced from Wikimedia Commons under Creative Commons licenses and clearly labeled until replaced by farm-owner uploads.
            </p>
          </div>
          <div className="flex items-center gap-5 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('pigs')}
              className="hover:text-[#181A16] cursor-pointer"
            >
              Available Pigs
            </button>
            <button
              type="button"
              onClick={() => navigateTo('feeds')}
              className="hover:text-[#181A16] cursor-pointer"
            >
              Pig Feeds
            </button>
            <button
              type="button"
              onClick={() => navigateTo('about')}
              className="hover:text-[#181A16] cursor-pointer"
            >
              About Farm
            </button>
            <button
              type="button"
              onClick={() => navigateTo('admin')}
              className="hover:text-[#181A16] cursor-pointer"
            >
              Farm Admin
            </button>
          </div>
        </div>
      </footer>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        feeds={farmData.feeds}
        siteConfig={farmData.siteConfig}
        deliveryZones={DELIVERY_ZONES}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onOrderSuccess={() => {
          setCart([]);
        }}
      />
    </div>
  );
}
