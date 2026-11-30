import { MapPin, Phone, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import type { GalleryPhoto, SiteConfig } from '../types/farm';
import { FarmImage } from './FarmImage';

interface AboutFarmViewProps {
  siteConfig: SiteConfig;
  gallery: GalleryPhoto[];
}

const GALLERY_SECTIONS: ('All' | GalleryPhoto['section'])[] = [
  'All',
  'Piggery Pens',
  'Piglets & Stock',
  'Feed Mill & Storage',
  'Farmers & Care',
];

export function AboutFarmView({ siteConfig, gallery }: AboutFarmViewProps) {
  const [sectionFilter, setSectionFilter] = useState<'All' | GalleryPhoto['section']>('All');
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryPhoto | null>(null);

  const visibleGallery =
    sectionFilter === 'All'
      ? gallery
      : gallery.filter((g) => g.section === sectionFilter);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-14">
      {/* Farm Story Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 bg-white border border-[#E4E0D8] rounded-2xl p-7 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#5C5E56]">
              About {siteConfig.farmName} · 15 Years in Western Nigeria · {siteConfig.locationLabel}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#181A16] leading-tight text-balance">
              {siteConfig.aboutSection.headline}
            </h1>
            <p className="text-sm sm:text-base text-[#5C5E56] leading-relaxed">
              {siteConfig.aboutSection.storyParagraphOne}
            </p>
            <p className="text-sm sm:text-base text-[#5C5E56] leading-relaxed">
              {siteConfig.aboutSection.storyParagraphTwo}
            </p>
          </div>

          <div className="pt-5 border-t border-[#E4E0D8] grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#1B4D3E] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#181A16]">Farm Location</p>
                <p className="text-xs text-[#5C5E56] mt-0.5">{siteConfig.locationLabel}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 text-[#1B4D3E] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#181A16]">Sales &amp; Pen Visits</p>
                <p className="text-xs font-mono text-[#5C5E56] mt-0.5">{siteConfig.phoneNumber}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-rows-2 gap-4">
          <div className="rounded-2xl overflow-hidden border border-[#E4E0D8] min-h-[220px]">
            <FarmImage
              src={siteConfig.aboutSection.primaryImageUrl}
              alt="Nigerian piggery concrete pens and livestock"
              fallbackTitle="Piggery Housing"
              photoSource={siteConfig.aboutSection.primaryPhotoSource}
              photoAttribution={siteConfig.aboutSection.primaryPhotoAttribution}
              showSourceCaption
              className="w-full h-full object-cover"
            />
          </div>
          <div className="rounded-2xl overflow-hidden border border-[#E4E0D8] min-h-[220px]">
            <FarmImage
              src={siteConfig.aboutSection.feedImageUrl}
              alt="Feed sack storage and raw grains"
              fallbackTitle="Feed Mill Storage"
              photoSource={siteConfig.aboutSection.feedPhotoSource}
              photoAttribution={siteConfig.aboutSection.feedPhotoAttribution}
              showSourceCaption
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Management & Biosecurity Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E4E0D8] rounded-xl p-6 space-y-2">
          <div className="flex items-center gap-2 text-[#1B4D3E] text-sm font-semibold">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>01. Concrete Pen Hygiene</span>
          </div>
          <p className="text-sm text-[#5C5E56] leading-relaxed">
            Sloped concrete flooring with drainage channels, daily wash-downs from our deep borehole, and limewash disinfection between batches.
          </p>
        </div>
        <div className="bg-white border border-[#E4E0D8] rounded-xl p-6 space-y-2">
          <div className="flex items-center gap-2 text-[#1B4D3E] text-sm font-semibold">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>02. Veterinary Schedule</span>
          </div>
          <p className="text-sm text-[#5C5E56] leading-relaxed">
            Day-3 and Day-14 iron injections for piglets, scheduled Ivermectin deworming, mange prophylaxis, and strict footbath entry for visitors.
          </p>
        </div>
        <div className="bg-white border border-[#E4E0D8] rounded-xl p-6 space-y-2">
          <div className="flex items-center gap-2 text-[#1B4D3E] text-sm font-semibold">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>03. Verified Feed Nutrition</span>
          </div>
          <p className="text-sm text-[#5C5E56] leading-relaxed">
            Aflatoxin-screened yellow maize, toasted full-fat soyabean, PKC, and wheat offal milled weekly so bags arrive fresh without rancidity.
          </p>
        </div>
      </section>

      {/* Farm Gallery */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E4E0D8] pb-4">
          <div>
            <p className="text-xs font-medium text-[#5C5E56]">
              Visual Documentation · Replaceable via Farm Admin
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#181A16] mt-1">
              Farm &amp; Feed Mill Photo Gallery
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECE9E1] rounded-lg w-fit">
            {GALLERY_SECTIONS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSectionFilter(sec)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sectionFilter === sec
                    ? 'bg-white text-[#181A16] shadow-xs'
                    : 'text-[#5C5E56] hover:text-[#181A16]'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleGallery.map((photo) => (
            <figure
              key={photo.id}
              onClick={() => setLightboxPhoto(photo)}
              className="group bg-white border border-[#E4E0D8] rounded-xl overflow-hidden cursor-pointer hover:-translate-y-0.5 hover:shadow-md transition-all"
            >
              <div className="aspect-[4/3] w-full overflow-hidden">
                <FarmImage
                  src={photo.imageUrl}
                  alt={photo.title}
                  fallbackTitle={photo.title}
                  photoSource={photo.photoSource}
                  photoAttribution={photo.photoAttribution}
                  showSourceCaption
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <figcaption className="p-4 space-y-1">
                <p className="text-xs text-[#5C5E56]">{photo.section}</p>
                <h3 className="font-display text-sm font-semibold text-[#181A16]">
                  {photo.title}
                </h3>
                <p className="text-xs text-[#5C5E56] line-clamp-2">{photo.caption}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPhoto.title}
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="bg-white border border-[#E4E0D8] rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#E4E0D8] flex items-center justify-between">
              <div>
                <p className="text-xs text-[#5C5E56]">{lightboxPhoto.section}</p>
                <h3 className="font-display text-base font-semibold text-[#181A16]">
                  {lightboxPhoto.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Close photo preview"
                className="p-2 rounded-lg text-[#5C5E56] hover:bg-[#F3F1EC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-[16/10] w-full bg-black">
              <FarmImage
                src={lightboxPhoto.imageUrl}
                alt={lightboxPhoto.title}
                photoSource={lightboxPhoto.photoSource}
                photoAttribution={lightboxPhoto.photoAttribution}
                showSourceCaption
                className="w-full h-full object-contain bg-[#181A16]"
              />
            </div>
            <div className="p-5 space-y-1">
              <p className="text-sm text-[#181A16]">{lightboxPhoto.caption}</p>
              <p className="text-xs text-[#5C5E56]">
                {lightboxPhoto.photoSource === 'owner_upload'
                  ? 'Uploaded directly by OgunGreen Farms'
                  : lightboxPhoto.photoAttribution}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
