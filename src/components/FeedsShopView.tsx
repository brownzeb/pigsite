import { Info, Plus, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FeedCategory, FeedProduct } from '../types/farm';
import { formatNaira } from '../utils/format';
import { FarmImage } from './FarmImage';

interface FeedsShopViewProps {
  feeds: FeedProduct[];
  onAddToCart: (feedId: string) => void;
}

const FEED_TABS: { id: 'all' | FeedCategory; label: string }[] = [
  { id: 'all', label: 'All Feeds' },
  { id: 'starter', label: 'Creep & Starter' },
  { id: 'grower', label: 'Grower' },
  { id: 'finisher', label: 'Finisher' },
  { id: 'breeder', label: 'Sow & Breeder' },
  { id: 'concentrate', label: 'Concentrates & Base' },
];

export function FeedsShopView({ feeds, onAddToCart }: FeedsShopViewProps) {
  const [category, setCategory] = useState<'all' | FeedCategory>('all');
  const [query, setQuery] = useState('');
  const [selectedFeed, setSelectedFeed] = useState<FeedProduct | null>(null);

  const filteredFeeds = useMemo(() => {
    const q = query.trim().toLowerCase();
    return feeds.filter((f) => {
      if (category !== 'all' && f.category !== category) return false;
      if (q) {
        const hay = `${f.name} ${f.sku} ${f.ingredientsSummary} ${f.form}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [feeds, category, query]);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-[#E4E0D8] pb-6 space-y-3">
        <p className="text-xs font-medium text-[#5C5E56]">
          25kg &amp; 50kg Woven Bags · Freshly Milled in Ogun State
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#181A16] text-balance">
          Pig Feeds Shop &amp; Ration Concentrates
        </h1>
        <p className="text-sm sm:text-base text-[#5C5E56] max-w-2xl">
          Balanced starter micro-pellets, grower/finisher rations, lactating sow meals, and local maize-soya concentrates formulated for Nigerian pig farms.
        </p>
      </div>

      {/* Filter & Search Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECE9E1] rounded-lg w-fit">
          {FEED_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === tab.id
                  ? 'bg-white text-[#181A16] shadow-xs'
                  : 'text-[#5C5E56] hover:text-[#181A16]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search
            className="w-4 h-4 text-[#5C5E56] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search feed, protein %, ingredient..."
            className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E4E0D8] rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
          />
        </div>
      </div>

      {/* Product Grid */}
      {filteredFeeds.length === 0 ? (
        <div className="bg-white border border-[#E4E0D8] rounded-xl p-12 text-center space-y-3">
          <p className="font-display text-lg font-semibold text-[#181A16]">
            No feed formulations match your filter
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setQuery('');
            }}
            className="px-4 py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold cursor-pointer"
          >
            Show All Feeds
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredFeeds.map((feed) => {
            const lowStock = feed.bagsInStock > 0 && feed.bagsInStock <= 25;
            const outOfStock = feed.bagsInStock <= 0;
            return (
              <article
                key={feed.id}
                className="bg-white border border-[#E4E0D8] rounded-xl overflow-hidden hover:-translate-y-0.5 hover:shadow-md transition-all flex flex-col"
              >
                <div
                  onClick={() => setSelectedFeed(feed)}
                  className="aspect-[4/3] w-full overflow-hidden cursor-pointer"
                >
                  <FarmImage
                    src={feed.imageUrl}
                    alt={feed.name}
                    fallbackTitle={feed.name}
                    photoSource={feed.photoSource}
                    photoAttribution={feed.photoAttribution}
                    showSourceCaption
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#5C5E56]">
                      <span className="font-mono">{feed.sku}</span>
                      <span aria-hidden="true">·</span>
                      <span>{feed.form}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{feed.bagWeightKg}kg</span>
                    </div>
                    <h2
                      onClick={() => setSelectedFeed(feed)}
                      className="font-display text-base font-semibold text-[#181A16] mt-1.5 cursor-pointer hover:text-[#1B4D3E]"
                    >
                      {feed.name}
                    </h2>
                    <p className="text-xs font-mono tabular-nums text-[#1B4D3E] mt-1">
                      Crude Protein: {feed.crudeProteinPct}%
                    </p>
                    <p className="text-sm text-[#5C5E56] mt-2 line-clamp-2">
                      {feed.ingredientsSummary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E4E0D8] flex items-center justify-between gap-3">
                    <div>
                      <p className="font-mono tabular-nums text-base font-semibold text-[#181A16]">
                        {formatNaira(feed.priceNaira)}
                      </p>
                      <p
                        className={`text-xs font-medium font-mono tabular-nums ${
                          outOfStock
                            ? 'text-red-700'
                            : lowStock
                              ? 'text-[#B45309]'
                              : 'text-[#5C5E56]'
                        }`}
                      >
                        {outOfStock
                          ? 'Out of stock'
                          : lowStock
                            ? `Low stock · ${feed.bagsInStock} bags`
                            : `${feed.bagsInStock} bags available`}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelectedFeed(feed)}
                        aria-label={`View nutrition facts for ${feed.name}`}
                        className="p-2 rounded-lg border border-[#E4E0D8] text-[#5C5E56] hover:text-[#181A16] hover:bg-[#F3F1EC] cursor-pointer"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => onAddToCart(feed.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold hover:bg-[#153D31] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add to Cart</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Feed Nutrition & Feeding Guide Modal */}
      {selectedFeed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={selectedFeed.name}
        >
          <div className="bg-[#FAF9F6] border border-[#E4E0D8] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="bg-white border-b border-[#E4E0D8] px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-[#5C5E56]">
                  {selectedFeed.sku} · {selectedFeed.bagWeightKg}kg Bag
                </p>
                <h2 className="font-display text-lg font-bold text-[#181A16]">
                  {selectedFeed.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFeed(null)}
                aria-label="Close feed specifications"
                className="p-2 rounded-lg text-[#5C5E56] hover:bg-[#F3F1EC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="aspect-[16/9] rounded-xl overflow-hidden border border-[#E4E0D8]">
                <FarmImage
                  src={selectedFeed.imageUrl}
                  alt={selectedFeed.name}
                  fallbackTitle={selectedFeed.name}
                  photoSource={selectedFeed.photoSource}
                  photoAttribution={selectedFeed.photoAttribution}
                  showSourceCaption
                />
              </div>

              <div className="grid grid-cols-3 bg-white border border-[#E4E0D8] rounded-xl divide-x divide-[#E4E0D8]">
                <div className="p-4">
                  <p className="text-xs text-[#5C5E56]">Crude Protein</p>
                  <p className="font-mono tabular-nums text-lg font-semibold text-[#181A16] mt-0.5">
                    {selectedFeed.crudeProteinPct}%
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-[#5C5E56]">Bag Weight</p>
                  <p className="font-mono tabular-nums text-lg font-semibold text-[#181A16] mt-0.5">
                    {selectedFeed.bagWeightKg} kg
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-[#5C5E56]">Unit Price</p>
                  <p className="font-mono tabular-nums text-lg font-semibold text-[#1B4D3E] mt-0.5">
                    {formatNaira(selectedFeed.priceNaira)}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#E4E0D8] rounded-xl p-5 space-y-3 text-sm">
                <div>
                  <h3 className="font-display font-semibold text-[#181A16]">
                    Key Nigerian Ingredients
                  </h3>
                  <p className="text-[#5C5E56] mt-1 leading-relaxed">
                    {selectedFeed.ingredientsSummary}
                  </p>
                </div>
                <div className="pt-3 border-t border-[#E4E0D8]">
                  <h3 className="font-display font-semibold text-[#181A16]">
                    Daily Feeding Guide
                  </h3>
                  <p className="text-[#5C5E56] mt-1 leading-relaxed">
                    {selectedFeed.feedingGuide}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={selectedFeed.bagsInStock <= 0}
                onClick={() => {
                  onAddToCart(selectedFeed.id);
                  setSelectedFeed(null);
                }}
                className="w-full py-3 px-4 rounded-lg bg-[#1B4D3E] text-white text-sm font-semibold hover:bg-[#153D31] disabled:opacity-50 transition-colors cursor-pointer"
              >
                Add {selectedFeed.bagWeightKg}kg Bag to Cart · {formatNaira(selectedFeed.priceNaira)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
