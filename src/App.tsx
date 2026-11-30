import { useCallback, useEffect, useState } from 'react';
import { AboutFarmView } from './components/AboutFarmView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { CartDrawer } from './components/CartDrawer';
import { FeedsShopView } from './components/FeedsShopView';
import { HomeView } from './components/HomeView';
import { Navbar, type ActiveRoute } from './components/Navbar';
import { PigsCatalogView } from './components/PigsCatalogView';
import type { CartItem, FarmDataset, PigListing } from './types/farm';

interface DeliveryZoneOption {
  zone: string;
  feeNaira: number;
}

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
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZoneOption[]>([]);
  const [loadError, setLoadError] = useState('');

  const [selectedPig, setSelectedPig] = useState<PigListing | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartToast, setCartToast] = useState('');
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const fetchFarmData = useCallback(async () => {
    try {
      const res = await fetch('/api/farm-data');
      if (!res.ok) throw new Error('Failed to load farm catalog.');
      const data = (await res.json()) as FarmDataset & {
        deliveryZones?: DeliveryZoneOption[];
      };
      setFarmData({
        pigs: data.pigs,
        feeds: data.feeds,
        gallery: data.gallery,
        siteConfig: data.siteConfig,
      });
      setDeliveryZones(data.deliveryZones || []);
      setLoadError('');
    } catch {
      setLoadError('Unable to load OgunGreen Farms catalog. Please refresh.');
    }
  }, []);

  useEffect(() => {
    fetchFarmData();
  }, [fetchFarmData]);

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
            onClick={fetchFarmData}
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
              // Inquiry persisted on server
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
            token={adminToken}
            onSetToken={setAdminToken}
            farmData={farmData}
            onRefreshData={fetchFarmData}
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
        deliveryZones={deliveryZones}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onOrderSuccess={() => {
          setCart([]);
          fetchFarmData();
        }}
      />
    </div>
  );
}
