import { ArrowRight, Plus, ShieldCheck } from 'lucide-react';
import type { FeedProduct, PigListing, SiteConfig } from '../types/farm';
import { formatNaira } from '../utils/format';
import type { ActiveRoute } from './Navbar';
import { FarmImage } from './FarmImage';

interface HomeViewProps {
  siteConfig: SiteConfig;
  pigs: PigListing[];
  feeds: FeedProduct[];
  onNavigate: (route: ActiveRoute) => void;
  onSelectPig: (pig: PigListing) => void;
  onAddToCart: (feedId: string) => void;
}

export function HomeView({
  siteConfig,
  pigs,
  feeds,
  onNavigate,
  onSelectPig,
  onAddToCart,
}: HomeViewProps) {
  const featuredPigs = pigs.slice(0, 3);
  const featuredFeeds = feeds.slice(0, 3);
  const totalAvailableHead = pigs.reduce((sum, p) => sum + p.quantityAvailable, 0);

  return (
    <div className="space-y-16 pb-16">
      {/* Section 1: Storefront Split Hero */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-[#E4E0D8] rounded-2xl p-7 sm:p-10">
            <div className="space-y-5">
              <p className="text-xs font-medium tracking-wide text-[#5C5E56]">
                15 Years in Business · Leading Pig Farm in Western Nigeria · {siteConfig.locationLabel}
              </p>
              <h1 className="font-display text-[clamp(2.1rem,3.6vw,3.3rem)] font-bold leading-[1.08] tracking-tight text-[#181A16] text-balance">
                {siteConfig.heroBanner.title}
              </h1>
              <p className="text-base text-[#5C5E56] leading-relaxed max-w-xl">
                {siteConfig.heroBanner.subtitle}
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-[#E4E0D8] flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('pigs')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#1B4D3E] text-white text-sm font-semibold whitespace-nowrap shrink-0 hover:bg-[#153D31] transition-colors cursor-pointer"
              >
                <span>Browse Available Pigs</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('feeds')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] text-[#181A16] text-sm font-semibold whitespace-nowrap shrink-0 hover:bg-[#ECE9E1] transition-colors cursor-pointer"
              >
                <span>Order Pig Feeds</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-[#E4E0D8] min-h-[300px] lg:min-h-[420px]">
            <FarmImage
              src={siteConfig.heroBanner.imageUrl}
              alt={siteConfig.heroBanner.title}
              fallbackTitle={siteConfig.farmName}
              photoSource={siteConfig.heroBanner.photoSource}
              photoAttribution={siteConfig.heroBanner.photoAttribution}
              showSourceCaption
              className="w-full h-full lg:h-full object-cover"
            />
          </div>
        </div>

        {/* Full-width 4-column farm proof strip directly below hero split */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E4E0D8] rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#E4E0D8]">
          <div className="p-5">
            <p className="text-xs text-[#5C5E56]">Track Record in Western Nigeria</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#181A16] mt-1">
              15 Years
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#5C5E56]">Ready Stock on Farm</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#181A16] mt-1">
              {totalAvailableHead} Head
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#5C5E56]">Breeding &amp; Meat Lines</p>
            <p className="font-display text-lg font-semibold text-[#181A16] mt-1">
              Large White · Duroc · Landrace
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#5C5E56]">On-Site Feed Milling</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#181A16] mt-1">
              25kg &amp; 50kg Bags
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Featured Available Pigs */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E4E0D8] pb-4">
          <div>
            <p className="text-xs font-medium text-[#5C5E56]">
              Livestock Inventory · Concrete Pen Raised
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#181A16] mt-1">
              Available Pigs &amp; Weaned Piglets
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pigs')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B4D3E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>View all {pigs.length} listings</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredPigs.map((pig) => (
            <article
              key={pig.id}
              onClick={() => onSelectPig(pig)}
              className="group bg-white border border-[#E4E0D8] rounded-xl overflow-hidden hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden">
                <FarmImage
                  src={pig.imageUrl}
                  alt={pig.name}
                  fallbackTitle={pig.name}
                  photoSource={pig.photoSource}
                  photoAttribution={pig.photoAttribution}
                  showSourceCaption
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#5C5E56]">
                    <span>{pig.breed}</span>
                    <span aria-hidden="true">·</span>
                    <span>{pig.ageLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{pig.weightKg} kg</span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#181A16] mt-1.5 leading-snug">
                    {pig.name}
                  </h3>
                  <p className="text-sm text-[#5C5E56] mt-1.5 line-clamp-2">
                    {pig.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E4E0D8] flex items-center justify-between gap-4">
                  <div>
                    <p className="font-mono tabular-nums text-base font-semibold text-[#181A16]">
                      {formatNaira(pig.priceNaira)}
                    </p>
                    <p className="text-xs text-[#5C5E56]">
                      {pig.availability} · {pig.quantityAvailable} available
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#1B4D3E] whitespace-nowrap shrink-0">
                    Inspect / Book
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Section 3: Featured Pig Feeds Shop */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E4E0D8] pb-4">
          <div>
            <p className="text-xs font-medium text-[#5C5E56]">
              OgunGreen Feed Mill · Weekly Fresh Batches
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#181A16] mt-1">
              Formulated Nigerian Pig Feeds
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('feeds')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B4D3E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open Feeds Shop</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredFeeds.map((feed) => (
            <article
              key={feed.id}
              className="bg-white border border-[#E4E0D8] rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden">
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
                    <span className="font-mono tabular-nums">{feed.bagWeightKg}kg</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{feed.crudeProteinPct}% CP</span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#181A16] mt-1.5">
                    {feed.name}
                  </h3>
                  <p className="text-sm text-[#5C5E56] mt-1.5 line-clamp-2">
                    {feed.ingredientsSummary}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E4E0D8] flex items-center justify-between gap-4">
                  <div>
                    <p className="font-mono tabular-nums text-base font-semibold text-[#181A16]">
                      {formatNaira(feed.priceNaira)}
                    </p>
                    <p className="text-xs text-[#5C5E56] font-mono tabular-nums">
                      {feed.bagsInStock} bags in depot
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={feed.bagsInStock <= 0}
                    onClick={() => onAddToCart(feed.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold hover:bg-[#153D31] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Bag</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Section 4: Farm Biosecurity & Secondary Banner */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#E4E0D8] rounded-2xl overflow-hidden items-stretch">
          <div className="lg:col-span-6 min-h-[280px]">
            <FarmImage
              src={siteConfig.secondaryBanner.imageUrl}
              alt={siteConfig.secondaryBanner.title}
              fallbackTitle="Nigerian Piggery Facility"
              photoSource={siteConfig.secondaryBanner.photoSource}
              photoAttribution={siteConfig.secondaryBanner.photoAttribution}
              showSourceCaption
              className="w-full h-full lg:h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#1B4D3E]">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Veterinary Biosecurity &amp; Farm Practices</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#181A16] text-balance">
                {siteConfig.secondaryBanner.title}
              </h2>
              <p className="text-sm sm:text-base text-[#5C5E56] leading-relaxed">
                {siteConfig.secondaryBanner.subtitle}
              </p>
              <p className="text-sm text-[#5C5E56] leading-relaxed border-t border-[#E4E0D8] pt-4">
                {siteConfig.biosecurityNote}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] text-sm font-semibold text-[#181A16] hover:bg-[#ECE9E1] transition-colors cursor-pointer"
              >
                <span>About Our Farm &amp; Photo Gallery</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
