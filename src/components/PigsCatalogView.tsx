import { CalendarCheck2, CheckCircle2, MessageCircle, Search, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import type {
  LivestockInquiry,
  PigBreed,
  PigCategory,
  PigListing,
} from '../types/farm';
import { formatNaira } from '../utils/format';
import { FarmImage } from './FarmImage';

interface PigsCatalogViewProps {
  pigs: PigListing[];
  whatsappNumber: string;
  selectedPig: PigListing | null;
  onSelectPig: (pig: PigListing | null) => void;
  onInquiryCreated: (inquiry: LivestockInquiry) => void;
}

const CATEGORY_TABS: { id: 'all' | PigCategory; label: string }[] = [
  { id: 'all', label: 'All Stock' },
  { id: 'piglets', label: 'Young Piglets' },
  { id: 'growers', label: 'Growers' },
  { id: 'breeding_stock', label: 'Breeding Stock' },
  { id: 'ready_for_sale', label: 'Ready for Sale' },
];

const BREED_FILTERS: ('All Breeds' | PigBreed)[] = [
  'All Breeds',
  'Large White',
  'Landrace',
  'Duroc',
  'Crossbred',
];

export function PigsCatalogView({
  pigs,
  whatsappNumber,
  selectedPig,
  onSelectPig,
  onInquiryCreated,
}: PigsCatalogViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | PigCategory>('all');
  const [breedFilter, setBreedFilter] = useState<'All Breeds' | PigBreed>('All Breeds');
  const [query, setQuery] = useState('');

  // Inquiry form state inside detail modal
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerLocation, setBuyerLocation] = useState('');
  const [preferredVisitDate, setPreferredVisitDate] = useState('');
  const [requestedQuantity, setRequestedQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedInquiry, setSubmittedInquiry] = useState<LivestockInquiry | null>(null);

  const filteredPigs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pigs.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (breedFilter !== 'All Breeds' && p.breed !== breedFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.breed} ${p.tagCode} ${p.description} ${p.penLocation}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [pigs, categoryFilter, breedFilter, query]);

  async function handleInquirySubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedPig) return;
    setFormError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pigId: selectedPig.id,
          buyerName,
          buyerPhone,
          buyerLocation,
          preferredVisitDate,
          requestedQuantity,
          notes,
        }),
      });
      const data = (await res.json()) as { inquiry?: LivestockInquiry; error?: string };
      if (!res.ok || !data.inquiry) {
        setFormError(data.error || 'Unable to submit booking inquiry.');
        return;
      }
      setSubmittedInquiry(data.inquiry);
      onInquiryCreated(data.inquiry);
      setBuyerName('');
      setBuyerPhone('');
      setBuyerLocation('');
      setPreferredVisitDate('');
      setRequestedQuantity(1);
      setNotes('');
    } catch {
      setFormError('Network error submitting inquiry.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-[#E4E0D8] pb-6 space-y-3">
        <p className="text-xs font-medium text-[#5C5E56]">
          Live Nigerian Piggery Stock · Inspected &amp; Dewormed
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#181A16] text-balance">
          Available Pigs for Breeding, Grow-Out &amp; Market Sale
        </h1>
        <p className="text-sm sm:text-base text-[#5C5E56] max-w-2xl">
          Browse Large White, Landrace, Duroc, and high-gain crossbred stock across weaned piglets, growers, and slaughter-ready finishers.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECE9E1] rounded-lg w-fit">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === tab.id
                  ? 'bg-white text-[#181A16] shadow-xs'
                  : 'text-[#5C5E56] hover:text-[#181A16]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by pig breed"
            value={breedFilter}
            onChange={(e) => setBreedFilter(e.target.value as 'All Breeds' | PigBreed)}
            className="px-3 py-2 text-sm bg-white border border-[#E4E0D8] rounded-lg text-[#181A16] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
          >
            {BREED_FILTERS.map((breed) => (
              <option key={breed} value={breed}>
                {breed}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search
              className="w-4 h-4 text-[#5C5E56] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search breed, tag, age..."
              className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E4E0D8] rounded-lg w-60 focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
            />
          </div>
        </div>
      </div>

      {/* Catalog Grid */}
      {filteredPigs.length === 0 ? (
        <div className="bg-white border border-[#E4E0D8] rounded-xl p-12 text-center space-y-3">
          <p className="font-display text-lg font-semibold text-[#181A16]">
            No pigs match the selected filters
          </p>
          <p className="text-sm text-[#5C5E56]">
            Clear your search or switch breed/stage filters to see all available stock.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('all');
              setBreedFilter('All Breeds');
              setQuery('');
            }}
            className="px-4 py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPigs.map((pig) => (
            <article
              key={pig.id}
              onClick={() => {
                setSubmittedInquiry(null);
                setFormError('');
                onSelectPig(pig);
              }}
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
                    <span className="font-mono">{pig.tagCode}</span>
                    <span aria-hidden="true">·</span>
                    <span>{pig.breed}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{pig.weightKg} kg</span>
                  </div>
                  <h2 className="font-display text-base font-semibold text-[#181A16] mt-1.5 leading-snug">
                    {pig.name}
                  </h2>
                  <p className="text-xs text-[#5C5E56] mt-1">
                    {pig.ageLabel} · {pig.sex} · {pig.penLocation}
                  </p>
                  <p className="text-sm text-[#5C5E56] mt-2 line-clamp-2">
                    {pig.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E4E0D8] flex items-center justify-between gap-4">
                  <div>
                    <p className="font-mono tabular-nums text-base font-semibold text-[#181A16]">
                      {formatNaira(pig.priceNaira)}
                    </p>
                    <p
                      className={`text-xs font-medium ${
                        pig.availability === 'Available'
                          ? 'text-[#1B4D3E]'
                          : 'text-[#B45309]'
                      }`}
                    >
                      {pig.availability} · {pig.quantityAvailable} head
                    </p>
                  </div>
                  <button
                    type="button"
                    className="px-3.5 py-2 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] text-xs font-semibold text-[#181A16] group-hover:bg-[#1B4D3E] group-hover:text-white group-hover:border-[#1B4D3E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Details &amp; Reserve
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pig Detail & Pen Inspection Modal */}
      {selectedPig && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={selectedPig.name}
        >
          <div className="bg-[#FAF9F6] border border-[#E4E0D8] rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 bg-white border-b border-[#E4E0D8] px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-[#5C5E56]">
                  {selectedPig.tagCode} · {selectedPig.penLocation}
                </p>
                <h2 className="font-display text-lg font-bold text-[#181A16]">
                  {selectedPig.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onSelectPig(null)}
                aria-label="Close pig details"
                className="p-2 rounded-lg text-[#5C5E56] hover:bg-[#F3F1EC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 space-y-4">
                <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E4E0D8]">
                  <FarmImage
                    src={selectedPig.imageUrl}
                    alt={selectedPig.name}
                    fallbackTitle={selectedPig.name}
                    photoSource={selectedPig.photoSource}
                    photoAttribution={selectedPig.photoAttribution}
                    showSourceCaption
                  />
                </div>

                <div className="bg-white border border-[#E4E0D8] rounded-xl p-4 space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#5C5E56]">Breed Line</span>
                    <span className="font-medium text-[#181A16]">{selectedPig.breed}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C5E56]">Age &amp; Sex</span>
                    <span className="font-medium text-[#181A16]">
                      {selectedPig.ageLabel} · {selectedPig.sex}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C5E56]">Average Liveweight</span>
                    <span className="font-mono tabular-nums font-medium text-[#181A16]">
                      {selectedPig.weightKg} kg
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C5E56]">Price per Head</span>
                    <span className="font-mono tabular-nums font-semibold text-[#1B4D3E]">
                      {formatNaira(selectedPig.priceNaira)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[#E4E0D8]">
                    <p className="text-xs font-medium text-[#5C5E56]">Veterinary &amp; Feed Notes</p>
                    <p className="text-sm text-[#181A16] mt-1 leading-relaxed">
                      {selectedPig.healthNote}
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                {submittedInquiry ? (
                  <div className="bg-white border border-[#E4E0D8] rounded-xl p-6 space-y-4">
                    <div className="flex items-center gap-3 text-[#1B4D3E]">
                      <CheckCircle2 className="w-6 h-6 shrink-0" />
                      <div>
                        <p className="text-xs font-mono text-[#5C5E56]">
                          Reference {submittedInquiry.referenceCode}
                        </p>
                        <h3 className="font-display text-lg font-semibold text-[#181A16]">
                          Pen Inspection &amp; Hold Recorded
                        </h3>
                      </div>
                    </div>
                    <p className="text-sm text-[#5C5E56] leading-relaxed">
                      Thank you, <strong className="text-[#181A16]">{submittedInquiry.buyerName}</strong>. Our farm manager will reach out on{' '}
                      <strong className="text-[#181A16]">{submittedInquiry.buyerPhone}</strong> to confirm your visit and liveweight weighing for{' '}
                      <strong className="text-[#181A16]">{submittedInquiry.requestedQuantity} head</strong>.
                    </p>
                    <a
                      href={`https://wa.me/${(whatsappNumber.replace(/\D/g, '').startsWith('234') ? whatsappNumber.replace(/\D/g, '') : '2349012443756')}?text=${encodeURIComponent(
                        `Hello OgunGreen Farms, I submitted pig inquiry ${submittedInquiry.referenceCode} for ${submittedInquiry.requestedQuantity}x ${submittedInquiry.pigName} (${submittedInquiry.pigTagCode}). Name: ${submittedInquiry.buyerName}, Phone: ${submittedInquiry.buyerPhone}, Visit Date: ${submittedInquiry.preferredVisitDate}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#1B4D3E] text-white text-sm font-semibold hover:bg-[#153D31]"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Message Farm on WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onSelectPig(null)}
                      className="w-full py-2.5 px-4 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] text-[#181A16] text-sm font-medium hover:bg-[#ECE9E1] cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleInquirySubmit}
                    className="bg-white border border-[#E4E0D8] rounded-xl p-5 space-y-4"
                  >
                    <div className="flex items-center gap-2 text-[#1B4D3E]">
                      <CalendarCheck2 className="w-4 h-4" aria-hidden="true" />
                      <h3 className="font-display text-base font-semibold text-[#181A16]">
                        Book Farm Inspection or Reserve Stock
                      </h3>
                    </div>
                    <p className="text-xs text-[#5C5E56] leading-relaxed">
                      Visit our Abeokuta–Sagamu pens to inspect health records and verify weighbridge weight before pickup.
                    </p>

                    <div>
                      <label className="block text-xs font-medium text-[#5C5E56] mb-1">
                        Your Name / Business
                      </label>
                      <input
                        type="text"
                        required
                        value={buyerName}
                        onChange={(e) => setBuyerName(e.target.value)}
                        placeholder="e.g. Mr. Chinedu Okafor"
                        className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E4E0D8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#5C5E56] mb-1">
                          Phone / WhatsApp
                        </label>
                        <input
                          type="tel"
                          required
                          value={buyerPhone}
                          onChange={(e) => setBuyerPhone(e.target.value)}
                          placeholder="+234 803 000 0000"
                          className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E4E0D8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#5C5E56] mb-1">
                          Quantity (Head)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={500}
                          value={requestedQuantity}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            setRequestedQuantity(Number.isNaN(val) ? 1 : Math.max(1, val));
                          }}
                          className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAF9F6] border border-[#E4E0D8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
                        />
                        {requestedQuantity > selectedPig.quantityAvailable && (
                          <p className="text-[11px] text-[#5C5E56] mt-1">
                            Bulk request ({requestedQuantity} head) will be matched across our farm pens.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#5C5E56] mb-1">
                          Your Location (State / Town)
                        </label>
                        <input
                          type="text"
                          value={buyerLocation}
                          onChange={(e) => setBuyerLocation(e.target.value)}
                          placeholder="e.g. Ibadan, Oyo State"
                          className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E4E0D8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#5C5E56] mb-1">
                          Preferred Inspection Date
                        </label>
                        <input
                          type="date"
                          value={preferredVisitDate}
                          onChange={(e) => setPreferredVisitDate(e.target.value)}
                          className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E4E0D8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#5C5E56] mb-1">
                        Notes (Sex preference, transport request, etc.)
                      </label>
                      <textarea
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Optional details for our livestock officer..."
                        className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E4E0D8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
                      />
                    </div>

                    {formError && (
                      <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                        {formError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#1B4D3E] text-white text-sm font-semibold hover:bg-[#153D31] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {submitting ? 'Submitting Inquiry...' : 'Submit Livestock Inquiry'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
