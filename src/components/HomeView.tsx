import { ArrowRight, ChevronLeft, ChevronRight, Plus, ShieldCheck } from 'lucide-react';
import { type RefObject, useEffect, useMemo, useRef, useState } from 'react';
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

interface HeroSlide {
  imageUrl: string;
  kicker: string;
  title: string;
  subtitle: string;
  primaryCta: { label: string; route: ActiveRoute };
  secondaryCta: { label: string; route: ActiveRoute };
  photoSource?: SiteConfig['heroBanner']['photoSource'];
  photoAttribution?: string;
}

export function HomeView({
  siteConfig,
  pigs,
  feeds,
  onNavigate,
  onSelectPig,
  onAddToCart,
}: HomeViewProps) {
  const totalAvailableHead = pigs.reduce((sum, p) => sum + p.quantityAvailable, 0);

  const pigsTrackRef = useRef<HTMLDivElement>(null);
  const feedsTrackRef = useRef<HTMLDivElement>(null);

  const heroSlides = useMemo<HeroSlide[]>(() => {
    const candidates: HeroSlide[] = [
      {
        imageUrl: siteConfig.heroBanner.imageUrl,
        kicker: 'Best Pig Farm in Western Nigeria · 15 Years',
        title: siteConfig.heroBanner.title,
        subtitle: siteConfig.heroBanner.subtitle,
        primaryCta: { label: 'Browse Pigs', route: 'pigs' },
        secondaryCta: { label: 'Order Feeds', route: 'feeds' },
        photoSource: siteConfig.heroBanner.photoSource,
        photoAttribution: siteConfig.heroBanner.photoAttribution,
      },
      {
        imageUrl: siteConfig.secondaryBanner.imageUrl,
        kicker: 'Concrete Pen Raised · Vet Checked',
        title: siteConfig.secondaryBanner.title,
        subtitle: siteConfig.secondaryBanner.subtitle,
        primaryCta: { label: 'Browse Pigs', route: 'pigs' },
        secondaryCta: { label: 'About Farm', route: 'about' },
        photoSource: siteConfig.secondaryBanner.photoSource,
        photoAttribution: siteConfig.secondaryBanner.photoAttribution,
      },
      {
        imageUrl: siteConfig.aboutSection.primaryImageUrl,
        kicker: '15 Years of Livestock Care',
        title: 'Healthy pens managed by experienced Nigerian farmers.',
        subtitle:
          'Breeding boars, pregnant gilts, weaned piglets, and market hogs across Western Nigeria.',
        primaryCta: { label: 'Browse Pigs', route: 'pigs' },
        secondaryCta: { label: 'About Farm', route: 'about' },
        photoSource: siteConfig.aboutSection.primaryPhotoSource,
        photoAttribution: siteConfig.aboutSection.primaryPhotoAttribution,
      },
      {
        imageUrl: siteConfig.aboutSection.feedImageUrl,
        kicker: 'On-Site Feed Depot · 25kg & 50kg',
        title: 'Freshly milled Nigerian pig feeds ready every week.',
        subtitle:
          'Creep, weaner, grower, finisher, and lactating sow rations for pickup or delivery.',
        primaryCta: { label: 'Order Feeds', route: 'feeds' },
        secondaryCta: { label: 'Browse Pigs', route: 'pigs' },
        photoSource: siteConfig.aboutSection.feedPhotoSource,
        photoAttribution: siteConfig.aboutSection.feedPhotoAttribution,
      },
    ];

    const seen = new Set<string>();
    return candidates.filter((s) => {
      if (!s.imageUrl || seen.has(s.imageUrl)) return false;
      seen.add(s.imageUrl);
      return true;
    });
  }, [siteConfig]);

  const facilitySlides = useMemo(() => {
    const items = [
      {
        imageUrl: siteConfig.secondaryBanner.imageUrl,
        alt: siteConfig.secondaryBanner.title,
        photoSource: siteConfig.secondaryBanner.photoSource,
        photoAttribution: siteConfig.secondaryBanner.photoAttribution,
      },
      {
        imageUrl: siteConfig.aboutSection.primaryImageUrl,
        alt: 'Concrete piggery housing and livestock handling',
        photoSource: siteConfig.aboutSection.primaryPhotoSource,
        photoAttribution: siteConfig.aboutSection.primaryPhotoAttribution,
      },
      {
        imageUrl: siteConfig.aboutSection.feedImageUrl,
        alt: 'Grain sacks and livestock feed depot',
        photoSource: siteConfig.aboutSection.feedPhotoSource,
        photoAttribution: siteConfig.aboutSection.feedPhotoAttribution,
      },
    ];
    const seen = new Set<string>();
    return items.filter((item) => {
      if (!item.imageUrl || seen.has(item.imageUrl)) return false;
      seen.add(item.imageUrl);
      return true;
    });
  }, [siteConfig]);

  const [slideIndex, setSlideIndex] = useState(0);
  const [facilityIndex, setFacilityIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (heroSlides.length <= 1 || paused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % heroSlides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [heroSlides.length, paused]);

  const activeSlide = heroSlides[slideIndex % heroSlides.length] || heroSlides[0];
  const activeFacility =
    facilitySlides[facilityIndex % facilitySlides.length] || facilitySlides[0];

  const scrollTrack = (ref: RefObject<HTMLDivElement | null>, dir: -1 | 1) => {
    const el = ref.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.8));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  return (
    <div className="space-y-16 pb-16">
      {/* Section 1: Unified Full-Width Hero Carousel */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-6 sm:pt-10">
        <div
          className="relative rounded-2xl overflow-hidden border border-[#E4E0D8] h-[420px] sm:h-[460px] lg:h-[500px] bg-[#181A16]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={() => setPaused(false)}
        >
          {activeSlide && (
            <>
              <FarmImage
                key={activeSlide.imageUrl}
                src={activeSlide.imageUrl}
                alt={activeSlide.title}
                fallbackTitle={siteConfig.farmName}
                photoSource={activeSlide.photoSource}
                photoAttribution={activeSlide.photoAttribution}
                showSourceCaption={false}
                className="w-full h-full object-cover transition-opacity duration-300"
              />
              {/* Measured contrast scrim so white copy remains crisp over any farm photo */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/25"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20"
              />

              <div className="absolute inset-0 flex flex-col justify-between p-6 sm:p-10 md:px-16">
                <div className="my-auto max-w-xl space-y-4">
                  <p className="text-xs sm:text-sm font-medium text-white/85">
                    {activeSlide.kicker}
                  </p>
                  <h1 className="font-display text-[clamp(1.85rem,3.6vw,3.25rem)] font-bold leading-[1.08] tracking-tight text-white text-balance">
                    {activeSlide.title}
                  </h1>
                  <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-lg">
                    {activeSlide.subtitle}
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onNavigate(activeSlide.primaryCta.route)}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#1B4D3E] text-white text-sm font-semibold whitespace-nowrap shrink-0 hover:bg-[#153D31] transition-colors cursor-pointer"
                    >
                      <span>{activeSlide.primaryCta.label}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(activeSlide.secondaryCta.route)}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-white/35 bg-black/35 text-white text-sm font-semibold whitespace-nowrap shrink-0 hover:bg-black/55 transition-colors cursor-pointer"
                    >
                      <span>{activeSlide.secondaryCta.label}</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 pt-2">
                  <p className="text-[11px] text-white/80 truncate max-w-[65%]">
                    {activeSlide.photoSource === 'owner_upload'
                      ? 'Farm owner photograph · OgunGreen Farms'
                      : activeSlide.photoAttribution || 'Reference photograph · Wikimedia Commons'}
                  </p>

                  {heroSlides.length > 1 && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-label="Previous hero slide"
                        onClick={() =>
                          setSlideIndex(
                            (prev) => (prev - 1 + heroSlides.length) % heroSlides.length
                          )
                        }
                        className="w-9 h-9 rounded-full bg-black/55 border border-white/20 text-white flex items-center justify-center hover:bg-black/80 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      <div
                        className="flex items-center gap-1.5 bg-black/50 border border-white/15 px-2.5 py-1.5 rounded-full"
                        role="tablist"
                        aria-label="Hero slides"
                      >
                        {heroSlides.map((s, idx) => (
                          <button
                            key={s.imageUrl}
                            type="button"
                            role="tab"
                            aria-selected={idx === slideIndex}
                            aria-label={`Show slide ${idx + 1}`}
                            onClick={() => setSlideIndex(idx)}
                            className={`h-1.5 rounded-full transition-all cursor-pointer ${
                              idx === slideIndex
                                ? 'w-5 bg-white'
                                : 'w-2 bg-white/45 hover:bg-white/80'
                            }`}
                          />
                        ))}
                      </div>

                      <button
                        type="button"
                        aria-label="Next hero slide"
                        onClick={() =>
                          setSlideIndex((prev) => (prev + 1) % heroSlides.length)
                        }
                        className="w-9 h-9 rounded-full bg-black/55 border border-white/20 text-white flex items-center justify-center hover:bg-black/80 transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {heroSlides.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous slide"
                    onClick={() =>
                      setSlideIndex(
                        (prev) => (prev - 1 + heroSlides.length) % heroSlides.length
                      )
                    }
                    className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 border border-white/20 text-white items-center justify-center hover:bg-black/75 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next slide"
                    onClick={() =>
                      setSlideIndex((prev) => (prev + 1) % heroSlides.length)
                    }
                    className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 border border-white/20 text-white items-center justify-center hover:bg-black/75 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </>
          )}
        </div>

        {/* Full-width 4-column farm proof strip directly below hero carousel */}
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

      {/* Section 2: Available Pigs Carousel */}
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
          <div className="flex items-center gap-3 self-start sm:self-auto">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Scroll pigs left"
                onClick={() => scrollTrack(pigsTrackRef, -1)}
                className="w-9 h-9 rounded-lg border border-[#E4E0D8] bg-white text-[#181A16] flex items-center justify-center hover:bg-[#ECE9E1] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Scroll pigs right"
                onClick={() => scrollTrack(pigsTrackRef, 1)}
                className="w-9 h-9 rounded-lg border border-[#E4E0D8] bg-white text-[#181A16] flex items-center justify-center hover:bg-[#ECE9E1] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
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
        </div>

        <div
          ref={pigsTrackRef}
          className="flex gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-1"
        >
          {pigs.map((pig) => (
            <article
              key={pig.id}
              onClick={() => onSelectPig(pig)}
              className="group w-[84%] sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] shrink-0 snap-start bg-white border border-[#E4E0D8] rounded-xl overflow-hidden hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer flex flex-col"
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

      {/* Section 3: Pig Feeds Carousel */}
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
          <div className="flex items-center gap-3 self-start sm:self-auto">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Scroll feeds left"
                onClick={() => scrollTrack(feedsTrackRef, -1)}
                className="w-9 h-9 rounded-lg border border-[#E4E0D8] bg-white text-[#181A16] flex items-center justify-center hover:bg-[#ECE9E1] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Scroll feeds right"
                onClick={() => scrollTrack(feedsTrackRef, 1)}
                className="w-9 h-9 rounded-lg border border-[#E4E0D8] bg-white text-[#181A16] flex items-center justify-center hover:bg-[#ECE9E1] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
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
        </div>

        <div
          ref={feedsTrackRef}
          className="flex gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-1"
        >
          {feeds.map((feed) => (
            <article
              key={feed.id}
              className="w-[84%] sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] shrink-0 snap-start bg-white border border-[#E4E0D8] rounded-xl overflow-hidden flex flex-col"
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

      {/* Section 4: Farm Biosecurity & Facility Photo Carousel */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#E4E0D8] rounded-2xl overflow-hidden items-stretch">
          <div className="lg:col-span-6 relative h-[280px] sm:h-[340px] lg:h-auto lg:min-h-[360px]">
            {activeFacility && (
              <FarmImage
                key={activeFacility.imageUrl}
                src={activeFacility.imageUrl}
                alt={activeFacility.alt}
                fallbackTitle="Nigerian Piggery Facility"
                photoSource={activeFacility.photoSource}
                photoAttribution={activeFacility.photoAttribution}
                showSourceCaption
                className="w-full h-full object-cover"
              />
            )}

            {facilitySlides.length > 1 && (
              <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous facility photo"
                  onClick={() =>
                    setFacilityIndex(
                      (prev) => (prev - 1 + facilitySlides.length) % facilitySlides.length
                    )
                  }
                  className="w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/80 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next facility photo"
                  onClick={() =>
                    setFacilityIndex((prev) => (prev + 1) % facilitySlides.length)
                  }
                  className="w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/80 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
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
