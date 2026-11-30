import {
  CheckCircle2,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { CartItem, FeedOrder, FeedProduct, SiteConfig } from '../types/farm';
import { formatNaira, optimizeImageFile } from '../utils/format';
import { FarmImage } from './FarmImage';

interface DeliveryZoneOption {
  zone: string;
  feeNaira: number;
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  feeds: FeedProduct[];
  siteConfig: SiteConfig;
  deliveryZones: DeliveryZoneOption[];
  onUpdateQty: (feedId: string, delta: number) => void;
  onRemoveItem: (feedId: string) => void;
  onOrderSuccess: (order: FeedOrder) => void;
}

function buildWhatsAppDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('234')) return digits;
  if (digits.startsWith('0')) return `234${digits.slice(1)}`;
  return digits || '2349012443756';
}

function buildOrderWhatsAppUrl(order: FeedOrder, whatsappNumber: string): string {
  const digits = buildWhatsAppDigits(whatsappNumber);
  const itemLines = order.items
    .map(
      (i) =>
        `- ${i.quantity}x ${i.name} (${i.bagWeightKg}kg): ${formatNaira(
          i.unitPriceNaira * i.quantity
        )}`
    )
    .join('\n');

  const receiptLink =
    order.receiptImageUrl && typeof window !== 'undefined'
      ? `${window.location.origin}${order.receiptImageUrl}`
      : '';

  const lines = [
    `Hello OgunGreen Farms, I have placed an order:`,
    `Order No: ${order.orderNumber}`,
    `Customer: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    `Payment Method: ${order.paymentMethod}`,
    ...(order.transferReference ? [`Transfer Ref: ${order.transferReference}`] : []),
    ...(receiptLink ? [`Payment Receipt: ${receiptLink}`] : []),
    `Zone: ${order.deliveryZone}`,
    `Address: ${order.deliveryAddress}`,
    ``,
    `Items:`,
    itemLines,
    `Delivery Fee: ${formatNaira(order.deliveryFeeNaira)}`,
    `Total Amount: ${formatNaira(order.totalNaira)}`,
    ``,
    order.paymentMethod === 'Bank Transfer'
      ? `Please find my payment receipt attached/linked above for confirmation.`
      : `Please confirm dispatch/pickup timing.`,
  ];

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function CartDrawer({
  open,
  onClose,
  cart,
  feeds,
  siteConfig,
  deliveryZones,
  onUpdateQty,
  onRemoveItem,
  onOrderSuccess,
}: CartDrawerProps) {
  const receiptInputRef = useRef<HTMLInputElement>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryZone, setDeliveryZone] = useState(
    deliveryZones[0]?.zone || 'Farm Pickup (Abeokuta–Sagamu)'
  );
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<
    'Pay on Delivery' | 'Farm Pickup' | 'Bank Transfer'
  >('Pay on Delivery');
  const [transferReference, setTransferReference] = useState('');
  const [receiptImageUrl, setReceiptImageUrl] = useState('');
  const [receiptUploading, setReceiptUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<FeedOrder | null>(null);

  if (!open) return null;

  const lineItems = cart
    .map((item) => {
      const feed = feeds.find((f) => f.id === item.feedId);
      return feed ? { ...item, feed } : null;
    })
    .filter((x): x is { feedId: string; quantity: number; feed: FeedProduct } => x !== null);

  const subtotal = lineItems.reduce(
    (sum, item) => sum + item.feed.priceNaira * item.quantity,
    0
  );
  const selectedZone = deliveryZones.find((z) => z.zone === deliveryZone) || deliveryZones[0];
  const deliveryFee =
    paymentMethod === 'Farm Pickup'
      ? 0
      : lineItems.length > 0
        ? selectedZone?.feeNaira ?? 0
        : 0;
  const total = subtotal + deliveryFee;

  async function handleReceiptFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setReceiptUploading(true);
    try {
      const optimized = await optimizeImageFile(file, 1200, 0.82);
      const res = await fetch('/api/orders/receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataBase64: optimized.dataBase64 }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error || 'Could not upload payment receipt.');
        return;
      }
      setReceiptImageUrl(data.url);
    } catch {
      setError('Failed to process payment receipt image.');
    } finally {
      setReceiptUploading(false);
      if (receiptInputRef.current) receiptInputRef.current.value = '';
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (lineItems.length === 0) return;

    if (paymentMethod === 'Bank Transfer' && !receiptImageUrl && !transferReference.trim()) {
      setError('Please upload your bank transfer receipt photo or enter your transfer reference.');
      return;
    }

    const effectiveZone =
      paymentMethod === 'Farm Pickup' ? 'Farm Pickup (Abeokuta–Sagamu)' : deliveryZone;

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          deliveryZone: effectiveZone,
          deliveryAddress:
            paymentMethod === 'Farm Pickup'
              ? siteConfig.locationLabel
              : deliveryAddress,
          paymentMethod,
          transferReference: paymentMethod === 'Bank Transfer' ? transferReference : '',
          receiptImageUrl: paymentMethod === 'Bank Transfer' ? receiptImageUrl : '',
          items: lineItems.map((li) => ({
            feedId: li.feed.id,
            quantity: li.quantity,
          })),
        }),
      });
      const data = (await res.json()) as { order?: FeedOrder; error?: string };
      if (!res.ok || !data.order) {
        setError(data.error || 'Could not submit feed order.');
        return;
      }
      setConfirmedOrder(data.order);
      onOrderSuccess(data.order);
      setCustomerName('');
      setCustomerPhone('');
      setDeliveryAddress('');
      setTransferReference('');
      setReceiptImageUrl('');
    } catch {
      setError('Network error submitting order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const whatsappDisplay = siteConfig.whatsappNumber || '+234 901 244 3756';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Feed shopping cart"
    >
      <div className="w-full max-w-md bg-[#FAF9F6] h-full flex flex-col border-l border-[#E4E0D8] shadow-xl">
        <div className="px-6 py-4 border-b border-[#E4E0D8] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#1B4D3E]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#181A16]">
              Feed Bag Order
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmedOrder(null);
              onClose();
            }}
            aria-label="Close cart drawer"
            className="p-2 rounded-lg text-[#5C5E56] hover:text-[#181A16] hover:bg-[#F3F1EC] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {confirmedOrder ? (
            <div className="bg-white border border-[#E4E0D8] rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-3 text-[#1B4D3E]">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <div>
                  <p className="text-xs font-mono text-[#5C5E56]">
                    Order {confirmedOrder.orderNumber}
                  </p>
                  <h3 className="font-display text-lg font-semibold text-[#181A16]">
                    Order Saved — Send to WhatsApp
                  </h3>
                </div>
              </div>
              <p className="text-sm text-[#5C5E56] leading-relaxed">
                Send your order summary and payment receipt to our WhatsApp desk (
                <span className="font-mono font-medium text-[#181A16]">{whatsappDisplay}</span>
                ) for instant dispatch or pickup confirmation.
              </p>

              <div className="border-t border-[#E4E0D8] pt-4 space-y-2 text-sm">
                {confirmedOrder.items.map((item) => (
                  <div key={item.feedId} className="flex justify-between gap-4">
                    <span className="text-[#181A16]">
                      {item.quantity} × {item.name} ({item.bagWeightKg}kg)
                    </span>
                    <span className="font-mono tabular-nums text-[#181A16]">
                      {formatNaira(item.unitPriceNaira * item.quantity)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between text-[#5C5E56] pt-2 border-t border-[#E4E0D8]">
                  <span>Delivery ({confirmedOrder.deliveryZone})</span>
                  <span className="font-mono tabular-nums">
                    {formatNaira(confirmedOrder.deliveryFeeNaira)}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-[#181A16] pt-1">
                  <span>Total ({confirmedOrder.paymentMethod})</span>
                  <span className="font-mono tabular-nums">
                    {formatNaira(confirmedOrder.totalNaira)}
                  </span>
                </div>
                {confirmedOrder.transferReference && (
                  <p className="text-xs text-[#5C5E56] pt-1">
                    Transfer Ref: <span className="font-mono text-[#181A16]">{confirmedOrder.transferReference}</span>
                  </p>
                )}
              </div>

              {confirmedOrder.receiptImageUrl && (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#5C5E56]">Attached Payment Receipt</p>
                  <div className="h-32 rounded-lg overflow-hidden border border-[#E4E0D8]">
                    <FarmImage
                      src={confirmedOrder.receiptImageUrl}
                      alt="Uploaded payment receipt"
                    />
                  </div>
                </div>
              )}

              <a
                href={buildOrderWhatsAppUrl(confirmedOrder, whatsappDisplay)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#1B4D3E] text-white text-sm font-semibold hover:bg-[#153D31] transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Send Order &amp; Receipt on WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                }}
                className="w-full py-2.5 px-4 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] text-[#181A16] text-sm font-medium hover:bg-[#ECE9E1] transition-colors cursor-pointer"
              >
                Continue Browsing
              </button>
            </div>
          ) : lineItems.length === 0 ? (
            <div className="text-center py-14 px-4 bg-white border border-[#E4E0D8] rounded-xl">
              <ShoppingBag className="w-8 h-8 mx-auto text-[#5C5E56] mb-3" />
              <p className="font-display text-base font-semibold text-[#181A16]">
                Your feed cart is empty
              </p>
              <p className="text-sm text-[#5C5E56] mt-1">
                Add 25kg or 50kg bags from the Pig Feeds shop to schedule farm pickup or delivery.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {lineItems.map(({ feed, quantity }) => (
                  <div
                    key={feed.id}
                    className="flex gap-3.5 bg-white border border-[#E4E0D8] rounded-xl p-3"
                  >
                    <div className="w-20 h-16 rounded-lg overflow-hidden shrink-0">
                      <FarmImage
                        src={feed.imageUrl}
                        alt={feed.name}
                        fallbackTitle={feed.name}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#181A16] truncate">
                        {feed.name}
                      </p>
                      <p className="text-xs text-[#5C5E56] mt-0.5">
                        {feed.bagWeightKg}kg bag · {formatNaira(feed.priceNaira)}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#E4E0D8] rounded-lg bg-[#FAF9F6]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(feed.id, -1)}
                            aria-label={`Decrease quantity for ${feed.name}`}
                            className="p-1.5 text-[#181A16] hover:bg-[#ECE9E1] rounded-l-lg cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-mono tabular-nums text-[#181A16]">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(feed.id, 1)}
                            aria-label={`Increase quantity for ${feed.name}`}
                            className="p-1.5 text-[#181A16] hover:bg-[#ECE9E1] rounded-r-lg cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(feed.id)}
                          aria-label={`Remove ${feed.name}`}
                          className="p-1.5 text-[#5C5E56] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 border-t border-[#E4E0D8] pt-5">
                <h3 className="font-display text-base font-semibold text-[#181A16]">
                  Checkout &amp; Payment Confirmation
                </h3>

                <div>
                  <label className="block text-xs font-medium text-[#5C5E56] mb-1">
                    Full Name / Farm Name
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Tunde Bakare Farms"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E4E0D8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5C5E56] mb-1">
                    Your Phone / WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+234 803 000 0000"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E4E0D8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5C5E56] mb-1">
                    Payment Type
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Pay on Delivery', 'Farm Pickup', 'Bank Transfer'] as const).map(
                      (method) => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentMethod(method)}
                          className={`px-2 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                            paymentMethod === method
                              ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                              : 'bg-white text-[#181A16] border-[#E4E0D8] hover:bg-[#F3F1EC]'
                          }`}
                        >
                          {method}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {paymentMethod === 'Bank Transfer' && (
                  <div className="bg-white border border-[#E4E0D8] rounded-xl p-4 space-y-3">
                    <div className="space-y-1 text-xs">
                      <p className="font-semibold text-[#181A16]">
                        Bank Transfer &amp; Receipt Confirmation
                      </p>
                      <p className="text-[#5C5E56]">
                        Bank: <span className="text-[#181A16] font-medium">{siteConfig.bankDetails?.bankName || 'Confirm on WhatsApp'}</span>
                      </p>
                      <p className="text-[#5C5E56]">
                        Account Name: <span className="text-[#181A16] font-medium">{siteConfig.bankDetails?.accountName || siteConfig.farmName}</span>
                      </p>
                      <p className="text-[#5C5E56]">
                        Account Number: <span className="font-mono text-[#181A16] font-medium">{siteConfig.bankDetails?.accountNumber || whatsappDisplay}</span>
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#5C5E56] mb-1">
                        Transfer Reference / Sender Name
                      </label>
                      <input
                        type="text"
                        value={transferReference}
                        onChange={(e) => setTransferReference(e.target.value)}
                        placeholder="e.g. Session ID or sender account name"
                        className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#E4E0D8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
                      />
                    </div>

                    <div className="space-y-2">
                      <input
                        ref={receiptInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleReceiptFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={receiptUploading}
                        onClick={() => receiptInputRef.current?.click()}
                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] text-xs font-semibold text-[#181A16] hover:bg-[#ECE9E1] disabled:opacity-60 cursor-pointer"
                      >
                        {receiptUploading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1B4D3E]" />
                        ) : (
                          <Upload className="w-3.5 h-3.5 text-[#1B4D3E]" />
                        )}
                        <span>
                          {receiptUploading
                            ? 'Uploading Receipt...'
                            : receiptImageUrl
                              ? 'Receipt Uploaded · Replace File'
                              : 'Upload Payment Receipt Screenshot'}
                        </span>
                      </button>

                      {receiptImageUrl && (
                        <div className="h-24 rounded-lg overflow-hidden border border-[#E4E0D8]">
                          <FarmImage src={receiptImageUrl} alt="Payment receipt preview" />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {paymentMethod !== 'Farm Pickup' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-[#5C5E56] mb-1">
                        Delivery Zone
                      </label>
                      <select
                        value={deliveryZone}
                        onChange={(e) => setDeliveryZone(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-[#E4E0D8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
                      >
                        {deliveryZones.map((z) => (
                          <option key={z.zone} value={z.zone}>
                            {z.zone} ({z.feeNaira === 0 ? 'Free' : formatNaira(z.feeNaira)})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#5C5E56] mb-1">
                        Delivery Address or Farm Landmark
                      </label>
                      <input
                        type="text"
                        required={deliveryZone !== 'Farm Pickup (Abeokuta–Sagamu)'}
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="Street, town, and nearest bus stop / junction"
                        className="w-full px-3 py-2 text-sm bg-white border border-[#E4E0D8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
                      />
                    </div>
                  </>
                )}

                <div className="bg-white border border-[#E4E0D8] rounded-xl p-4 space-y-2 text-sm">
                  <div className="flex justify-between text-[#5C5E56]">
                    <span>Feed Subtotal</span>
                    <span className="font-mono tabular-nums">{formatNaira(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#5C5E56]">
                    <span>
                      {paymentMethod === 'Farm Pickup'
                        ? 'Farm Pickup (Abeokuta–Sagamu)'
                        : 'Transport / Dispatch'}
                    </span>
                    <span className="font-mono tabular-nums">{formatNaira(deliveryFee)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-[#181A16] pt-2 border-t border-[#E4E0D8]">
                    <span>Total Order</span>
                    <span className="font-mono tabular-nums text-base">
                      {formatNaira(total)}
                    </span>
                  </div>
                </div>

                {error && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || receiptUploading}
                  className="w-full py-3 px-4 rounded-lg bg-[#1B4D3E] text-white text-sm font-semibold hover:bg-[#153D31] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'Saving Order...'
                    : `Confirm & Send to WhatsApp · ${formatNaira(total)}`}
                </button>
                <p className="text-[11px] text-center text-[#5C5E56]">
                  Orders route to WhatsApp <span className="font-mono">{whatsappDisplay}</span> for confirmation.
                </p>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
