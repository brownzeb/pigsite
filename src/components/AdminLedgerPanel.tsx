import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Download,
  Plus,
  Search,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import {
  completeFeedOrderWithLedger,
  completeInquiryWithSale,
  createSalesRecordDoc,
  recordStockMovementDoc,
  updateInquiryStatusDoc,
  updateOrderStatusDoc,
  updateSalesRecordDoc,
} from '../services/farmFirestore';
import type {
  FeedOrder,
  FeedProduct,
  LivestockInquiry,
  PigListing,
  SalesRecord,
  StockMovement,
} from '../types/farm';
import { formatNaira, formatShortDate } from '../utils/format';

interface AdminLedgerPanelProps {
  adminEmail: string;
  pigs: PigListing[];
  feeds: FeedProduct[];
  orders: FeedOrder[];
  inquiries: LivestockInquiry[];
  salesRecords: SalesRecord[];
  stockMovements: StockMovement[];
  onNotify: (msg: string) => void;
}

type OrderStatusFilter = 'all' | 'pending' | 'closed' | 'cancelled';
type LedgerSection = 'orders' | 'sales' | 'movements';

function escapeCsvCell(value: string | number | undefined): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function AdminLedgerPanel({
  adminEmail,
  pigs,
  feeds,
  orders,
  inquiries,
  salesRecords,
  stockMovements,
  onNotify,
}: AdminLedgerPanelProps) {
  const [section, setSection] = useState<LedgerSection>('orders');
  const [orderFilter, setOrderFilter] = useState<OrderStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // New Sale / Purchase form state
  const [showSaleForm, setShowSaleForm] = useState(false);
  const [saleDirection, setSaleDirection] = useState<SalesRecord['direction']>('Outgoing Sale');
  const [saleAssetType, setSaleAssetType] = useState<SalesRecord['assetType']>('Pigs');
  const [saleItemSummary, setSaleItemSummary] = useState('');
  const [saleQuantity, setSaleQuantity] = useState(1);
  const [saleUnitLabel, setSaleUnitLabel] = useState<SalesRecord['unitLabel']>('Head');
  const [saleUnitPrice, setSaleUnitPrice] = useState(95000);
  const [saleCounterpartyName, setSaleCounterpartyName] = useState('');
  const [saleCounterpartyPhone, setSaleCounterpartyPhone] = useState('');
  const [salePaymentMethod, setSalePaymentMethod] =
    useState<SalesRecord['paymentMethod']>('Cash at Gate');
  const [saleOrderRef, setSaleOrderRef] = useState('');
  const [saleStatus, setSaleStatus] = useState<SalesRecord['status']>('Completed');
  const [saleNotes, setSaleNotes] = useState('');
  const [savingSale, setSavingSale] = useState(false);

  // Stock Movement (Pigs & Feed In/Out) form state
  const [showMovementForm, setShowMovementForm] = useState(false);
  const [movAssetType, setMovAssetType] = useState<StockMovement['assetType']>('Pigs');
  const [movDirection, setMovDirection] = useState<StockMovement['direction']>('In');
  const [movItemId, setMovItemId] = useState('');
  const [movCustomName, setMovCustomName] = useState('');
  const [movQuantity, setMovQuantity] = useState(1);
  const [movUnitValue, setMovUnitValue] = useState(95000);
  const [movCounterparty, setMovCounterparty] = useState('');
  const [movReason, setMovReason] = useState<StockMovement['reason']>('Farrowing / Birth');
  const [movNotes, setMovNotes] = useState('');
  const [syncLiveStock, setSyncLiveStock] = useState(true);
  const [savingMovement, setSavingMovement] = useState(false);

  // Filters for Sales & Movements sub-views
  const [salesFilter, setSalesFilter] = useState<'all' | 'Outgoing Sale' | 'Incoming Purchase'>('all');
  const [movFilter, setMovFilter] = useState<'all' | 'Pigs' | 'Pig Feed' | 'In' | 'Out'>('all');

  const stats = useMemo(() => {
    const pendingOrdersCount =
      orders.filter((o) => o.status === 'Pending' || o.status === 'Confirmed' || o.status === 'Dispatched').length +
      inquiries.filter((i) => i.status === 'New' || i.status === 'Scheduled' || i.status === 'Reserved').length;

    const closedOrdersCount =
      orders.filter((o) => o.status === 'Completed' || o.status === 'Cancelled').length +
      inquiries.filter((i) => i.status === 'Closed').length;

    const totalOutgoingSalesNaira = salesRecords
      .filter((s) => s.direction === 'Outgoing Sale')
      .reduce((sum, s) => sum + s.totalAmountNaira, 0);

    const totalIncomingPurchasesNaira = salesRecords
      .filter((s) => s.direction === 'Incoming Purchase')
      .reduce((sum, s) => sum + s.totalAmountNaira, 0);

    const pigsIn = stockMovements
      .filter((m) => m.assetType === 'Pigs' && m.direction === 'In')
      .reduce((sum, m) => sum + m.quantity, 0);

    const pigsOut = stockMovements
      .filter((m) => m.assetType === 'Pigs' && m.direction === 'Out')
      .reduce((sum, m) => sum + m.quantity, 0);

    const feedIn = stockMovements
      .filter((m) => m.assetType === 'Pig Feed' && m.direction === 'In')
      .reduce((sum, m) => sum + m.quantity, 0);

    const feedOut = stockMovements
      .filter((m) => m.assetType === 'Pig Feed' && m.direction === 'Out')
      .reduce((sum, m) => sum + m.quantity, 0);

    const livePigHead = pigs.reduce((sum, p) => sum + p.quantityAvailable, 0);
    const liveFeedBags = feeds.reduce((sum, f) => sum + f.bagsInStock, 0);

    return {
      totalOrdersAndInquiries: orders.length + inquiries.length,
      pendingOrdersCount,
      closedOrdersCount,
      totalOutgoingSalesNaira,
      totalIncomingPurchasesNaira,
      pigsIn,
      pigsOut,
      feedIn,
      feedOut,
      livePigHead,
      liveFeedBags,
    };
  }, [orders, inquiries, salesRecords, stockMovements, pigs, feeds]);

  const q = searchQuery.trim().toLowerCase();

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderFilter === 'pending') {
        if (o.status !== 'Pending' && o.status !== 'Confirmed' && o.status !== 'Dispatched') {
          return false;
        }
      } else if (orderFilter === 'closed') {
        if (o.status !== 'Completed') return false;
      } else if (orderFilter === 'cancelled') {
        if (o.status !== 'Cancelled') return false;
      }
      if (!q) return true;
      const hay = `${o.orderNumber} ${o.customerName} ${o.customerPhone} ${o.deliveryZone} ${o.items
        .map((i) => i.name)
        .join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [orders, orderFilter, q]);

  const filteredInquiries = useMemo(() => {
    return inquiries.filter((inq) => {
      if (orderFilter === 'pending') {
        if (inq.status === 'Closed') return false;
      } else if (orderFilter === 'closed') {
        if (inq.status !== 'Closed') return false;
      } else if (orderFilter === 'cancelled') {
        return false;
      }
      if (!q) return true;
      const hay = `${inq.referenceCode} ${inq.buyerName} ${inq.buyerPhone} ${inq.pigName} ${inq.pigTagCode} ${inq.buyerLocation}`.toLowerCase();
      return hay.includes(q);
    });
  }, [inquiries, orderFilter, q]);

  const filteredSales = useMemo(() => {
    return salesRecords.filter((s) => {
      if (salesFilter !== 'all' && s.direction !== salesFilter) return false;
      if (!q) return true;
      const hay = `${s.receiptNumber} ${s.itemSummary} ${s.counterpartyName} ${s.counterpartyPhone} ${s.orderReference}`.toLowerCase();
      return hay.includes(q);
    });
  }, [salesRecords, salesFilter, q]);

  const filteredMovements = useMemo(() => {
    return stockMovements.filter((m) => {
      if (movFilter === 'Pigs' || movFilter === 'Pig Feed') {
        if (m.assetType !== movFilter) return false;
      } else if (movFilter === 'In' || movFilter === 'Out') {
        if (m.direction !== movFilter) return false;
      }
      if (!q) return true;
      const hay = `${m.referenceCode} ${m.itemName} ${m.counterparty} ${m.reason} ${m.notes}`.toLowerCase();
      return hay.includes(q);
    });
  }, [stockMovements, movFilter, q]);

  async function handleOrderStatusChange(id: string, status: FeedOrder['status']) {
    try {
      await updateOrderStatusDoc(id, status);
      onNotify(`Order updated to ${status}.`);
    } catch {
      onNotify('Could not update order status.');
    }
  }

  async function handleCompleteOrder(order: FeedOrder) {
    try {
      await completeFeedOrderWithLedger(order, feeds, adminEmail);
      onNotify(`Order ${order.orderNumber} completed, sale logged & feed stock deducted.`);
    } catch {
      onNotify('Could not complete order and record sale.');
    }
  }

  async function handleInquiryStatusChange(id: string, status: LivestockInquiry['status']) {
    try {
      await updateInquiryStatusDoc(id, status);
      onNotify(`Inquiry updated to ${status}.`);
    } catch {
      onNotify('Could not update inquiry status.');
    }
  }

  async function handleCompleteInquiry(inq: LivestockInquiry) {
    const matchedPig = pigs.find((p) => p.id === inq.pigId);
    const unitPrice = matchedPig?.priceNaira ?? 95000;
    try {
      await completeInquiryWithSale(inq, matchedPig, unitPrice, 'Cash at Gate', adminEmail);
      onNotify(`Inquiry ${inq.referenceCode} closed, pig sale logged & pen stock updated.`);
    } catch {
      onNotify('Could not record pig sale from inquiry.');
    }
  }

  async function handleCreateSale(e: FormEvent) {
    e.preventDefault();
    setSavingSale(true);
    try {
      await createSalesRecordDoc(
        {
          direction: saleDirection,
          assetType: saleAssetType,
          itemSummary: saleItemSummary,
          quantity: saleQuantity,
          unitLabel: saleUnitLabel,
          unitPriceNaira: saleUnitPrice,
          totalAmountNaira: saleQuantity * saleUnitPrice,
          counterpartyName: saleCounterpartyName,
          counterpartyPhone: saleCounterpartyPhone,
          paymentMethod: salePaymentMethod,
          orderReference: saleOrderRef,
          status: saleStatus,
          notes: saleNotes,
        },
        adminEmail
      );
      setShowSaleForm(false);
      setSaleItemSummary('');
      setSaleCounterpartyName('');
      setSaleCounterpartyPhone('');
      setSaleOrderRef('');
      setSaleNotes('');
      onNotify('Sale / order record saved to Firestore.');
    } catch {
      onNotify('Failed to save sale record.');
    } finally {
      setSavingSale(false);
    }
  }

  async function handleCreateMovement(e: FormEvent) {
    e.preventDefault();
    setSavingMovement(true);
    try {
      const selectedPig = movAssetType === 'Pigs' ? pigs.find((p) => p.id === movItemId) : undefined;
      const selectedFeed =
        movAssetType === 'Pig Feed' ? feeds.find((f) => f.id === movItemId) : undefined;
      const resolvedName =
        selectedPig?.name || selectedFeed?.name || movCustomName || `${movAssetType} Batch`;
      const resolvedId = selectedPig?.id || selectedFeed?.id || 'manual-entry';
      const syncInfo =
        syncLiveStock && selectedPig
          ? { currentQty: selectedPig.quantityAvailable }
          : syncLiveStock && selectedFeed
            ? { currentQty: selectedFeed.bagsInStock }
            : undefined;

      await recordStockMovementDoc(
        {
          assetType: movAssetType,
          direction: movDirection,
          itemId: resolvedId,
          itemName: resolvedName,
          quantity: movQuantity,
          unitLabel: movAssetType === 'Pigs' ? 'Head' : 'Bags',
          unitValueNaira: movUnitValue,
          totalValueNaira: movQuantity * movUnitValue,
          counterparty: movCounterparty || 'OgunGreen Farm Operations',
          reason: movReason,
          notes: movNotes,
        },
        adminEmail,
        syncInfo
      );
      setShowMovementForm(false);
      setMovCustomName('');
      setMovCounterparty('');
      setMovNotes('');
      onNotify(`${movAssetType} (${movDirection}) movement logged to Firestore.`);
    } catch {
      onNotify('Failed to log stock movement.');
    } finally {
      setSavingMovement(false);
    }
  }

  function handleExportCsv() {
    const rows: string[][] = [
      [
        'Record Type',
        'Reference',
        'Date',
        'Direction',
        'Asset',
        'Item / Summary',
        'Quantity',
        'Unit',
        'Amount (NGN)',
        'Counterparty',
        'Phone',
        'Payment / Reason',
        'Status',
        'Notes',
      ],
    ];

    for (const o of orders) {
      const bags = o.items.reduce((s, i) => s + i.quantity, 0);
      rows.push([
        'Feed Order',
        o.orderNumber,
        o.createdAt,
        'Incoming Customer Order',
        'Pig Feed',
        o.items.map((i) => `${i.quantity}x ${i.name}`).join('; '),
        String(bags),
        'Bags',
        String(o.totalNaira),
        o.customerName,
        o.customerPhone,
        o.paymentMethod,
        o.status,
        `${o.deliveryZone} - ${o.deliveryAddress}`,
      ]);
    }

    for (const inq of inquiries) {
      rows.push([
        'Pig Inquiry',
        inq.referenceCode,
        inq.createdAt,
        'Incoming Buyer Inquiry',
        'Pigs',
        `${inq.pigName} (${inq.pigTagCode})`,
        String(inq.requestedQuantity),
        'Head',
        '',
        inq.buyerName,
        inq.buyerPhone,
        `Visit ${inq.preferredVisitDate}`,
        inq.status,
        inq.notes,
      ]);
    }

    for (const s of salesRecords) {
      rows.push([
        'Sales / Purchase Record',
        s.receiptNumber,
        s.createdAt,
        s.direction,
        s.assetType,
        s.itemSummary,
        String(s.quantity),
        s.unitLabel,
        String(s.totalAmountNaira),
        s.counterpartyName,
        s.counterpartyPhone,
        s.paymentMethod,
        s.status,
        s.notes,
      ]);
    }

    for (const m of stockMovements) {
      rows.push([
        'Stock In/Out Movement',
        m.referenceCode,
        m.createdAt,
        m.direction === 'In' ? 'Coming In' : 'Going Out',
        m.assetType,
        m.itemName,
        String(m.quantity),
        m.unitLabel,
        String(m.totalValueNaira),
        m.counterparty,
        '',
        m.reason,
        'Logged',
        m.notes,
      ]);
    }

    const csv = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ogungreen-farms-records-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('Exported complete orders, sales & stock movement CSV.');
  }

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4E0D8] rounded-xl p-4 space-y-1">
          <p className="text-xs text-[#5C5E56]">All Orders &amp; Inquiries</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#181A16]">
            {stats.totalOrdersAndInquiries}
          </p>
          <p className="text-xs text-[#5C5E56] font-mono tabular-nums">
            {stats.pendingOrdersCount} pending · {stats.closedOrdersCount} closed
          </p>
        </div>

        <div className="bg-white border border-[#E4E0D8] rounded-xl p-4 space-y-1">
          <p className="text-xs text-[#5C5E56]">Recorded Outgoing Sales</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#1B4D3E]">
            {formatNaira(stats.totalOutgoingSalesNaira)}
          </p>
          <p className="text-xs text-[#5C5E56] font-mono tabular-nums">
            Purchases in: {formatNaira(stats.totalIncomingPurchasesNaira)}
          </p>
        </div>

        <div className="bg-white border border-[#E4E0D8] rounded-xl p-4 space-y-1">
          <p className="text-xs text-[#5C5E56]">Pigs Coming In &amp; Out</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#181A16]">
            {stats.livePigHead} head in pens
          </p>
          <p className="text-xs text-[#5C5E56] font-mono tabular-nums">
            +{stats.pigsIn} head in · -{stats.pigsOut} head out
          </p>
        </div>

        <div className="bg-white border border-[#E4E0D8] rounded-xl p-4 space-y-1">
          <p className="text-xs text-[#5C5E56]">Pig Feed Coming In &amp; Out</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#181A16]">
            {stats.liveFeedBags} bags in depot
          </p>
          <p className="text-xs text-[#5C5E56] font-mono tabular-nums">
            +{stats.feedIn} bags in · -{stats.feedOut} bags out
          </p>
        </div>
      </div>

      {/* Sub-navigation & Export */}
      <div className="bg-white border border-[#E4E0D8] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECE9E1] rounded-lg w-fit">
          {[
            { id: 'orders' as const, label: `All Orders (${orders.length + inquiries.length})` },
            { id: 'sales' as const, label: `Sales & Purchases (${salesRecords.length})` },
            { id: 'movements' as const, label: `Pigs & Feed In/Out (${stockMovements.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                section === tab.id
                  ? 'bg-white text-[#181A16] shadow-xs'
                  : 'text-[#5C5E56] hover:text-[#181A16]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#5C5E56] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ref, buyer, item..."
              className="pl-9 pr-3 py-1.5 text-xs bg-[#FAF9F6] border border-[#E4E0D8] rounded-lg w-56 focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
            />
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] text-xs font-semibold text-[#181A16] hover:bg-[#ECE9E1] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: ALL ORDERS (PENDING, CONFIRMED, DISPATCHED, COMPLETED, CLOSED, CANCELLED) */}
      {section === 'orders' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Orders (Every Status)' },
                { id: 'pending', label: 'Pending & Active' },
                { id: 'closed', label: 'Completed & Closed' },
                { id: 'cancelled', label: 'Cancelled' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setOrderFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  orderFilter === f.id
                    ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                    : 'bg-white text-[#5C5E56] border-[#E4E0D8] hover:text-[#181A16]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Feed Bag Orders */}
          <div className="bg-white border border-[#E4E0D8] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4E0D8] flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#181A16]">
                Feed Bag Orders ({filteredOrders.length})
              </h2>
              <span className="text-xs text-[#5C5E56]">
                Incoming customer orders · Permanent history
              </span>
            </div>
            {filteredOrders.length === 0 ? (
              <p className="p-6 text-sm text-[#5C5E56]">No feed orders match this filter.</p>
            ) : (
              <div className="divide-y divide-[#E4E0D8]">
                {filteredOrders.map((ord) => {
                  const alreadyLogged = salesRecords.some(
                    (s) => s.orderReference === ord.orderNumber
                  );
                  return (
                    <div
                      key={ord.id}
                      className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-sm"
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
                          {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')} —{' '}
                          {ord.deliveryZone}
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

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <span className="font-mono tabular-nums font-semibold text-[#181A16]">
                          {formatNaira(ord.totalNaira)}
                        </span>
                        <select
                          aria-label={`Status for ${ord.orderNumber}`}
                          value={ord.status}
                          onChange={(e) =>
                            handleOrderStatusChange(
                              ord.id,
                              e.target.value as FeedOrder['status']
                            )
                          }
                          className="px-2.5 py-1.5 text-xs border border-[#E4E0D8] rounded-lg bg-[#FAF9F6]"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Dispatched">Dispatched</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                        {ord.status !== 'Completed' && ord.status !== 'Cancelled' && !alreadyLogged && (
                          <button
                            type="button"
                            onClick={() => handleCompleteOrder(ord)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold hover:bg-[#153D31] cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Complete &amp; Log Sale</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Livestock Pig Orders / Inquiries */}
          <div className="bg-white border border-[#E4E0D8] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4E0D8] flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#181A16]">
                Pig Inspection &amp; Livestock Orders ({filteredInquiries.length})
              </h2>
              <span className="text-xs text-[#5C5E56]">
                Includes New, Scheduled, Reserved &amp; Closed
              </span>
            </div>
            {filteredInquiries.length === 0 ? (
              <p className="p-6 text-sm text-[#5C5E56]">No livestock inquiries match this filter.</p>
            ) : (
              <div className="divide-y divide-[#E4E0D8]">
                {filteredInquiries.map((inq) => {
                  const alreadyLogged = salesRecords.some(
                    (s) => s.orderReference === inq.referenceCode
                  );
                  return (
                    <div
                      key={inq.id}
                      className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-sm"
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-mono text-[#5C5E56]">
                          {inq.referenceCode} · {inq.pigTagCode} · {formatShortDate(inq.createdAt)} ·
                          Visit: {inq.preferredVisitDate || 'Flexible'}
                        </p>
                        <p className="font-semibold text-[#181A16]">
                          {inq.buyerName} ({inq.buyerPhone}) — {inq.requestedQuantity} head
                        </p>
                        <p className="text-xs text-[#5C5E56]">
                          {inq.pigName} · {inq.buyerLocation}
                          {inq.notes ? ` · "${inq.notes}"` : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <select
                          aria-label={`Status for ${inq.referenceCode}`}
                          value={inq.status}
                          onChange={(e) =>
                            handleInquiryStatusChange(
                              inq.id,
                              e.target.value as LivestockInquiry['status']
                            )
                          }
                          className="px-2.5 py-1.5 text-xs border border-[#E4E0D8] rounded-lg bg-[#FAF9F6]"
                        >
                          <option value="New">New</option>
                          <option value="Scheduled">Scheduled</option>
                          <option value="Reserved">Reserved</option>
                          <option value="Closed">Closed</option>
                        </select>
                        {inq.status !== 'Closed' && !alreadyLogged && (
                          <button
                            type="button"
                            onClick={() => handleCompleteInquiry(inq)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold hover:bg-[#153D31] cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Close &amp; Log Pig Sale</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 2: SALES & INCOMING PURCHASE ORDERS */}
      {section === 'sales' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Transactions' },
                  { id: 'Outgoing Sale', label: 'Outgoing Sales' },
                  { id: 'Incoming Purchase', label: 'Incoming Supply Purchases' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSalesFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    salesFilter === f.id
                      ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                      : 'bg-white text-[#5C5E56] border-[#E4E0D8]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowSaleForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold hover:bg-[#153D31] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showSaleForm ? 'Cancel' : 'Record Sale / Purchase'}</span>
            </button>
          </div>

          {showSaleForm && (
            <form
              onSubmit={handleCreateSale}
              className="bg-white border border-[#E4E0D8] rounded-xl p-5 space-y-4"
            >
              <h3 className="font-display text-base font-bold text-[#181A16]">
                Log New Sale or Incoming Order Record
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={saleDirection}
                  onChange={(e) =>
                    setSaleDirection(e.target.value as SalesRecord['direction'])
                  }
                  className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                >
                  <option value="Outgoing Sale">Outgoing Sale (Customer)</option>
                  <option value="Incoming Purchase">Incoming Purchase (Supplier / Restock)</option>
                </select>
                <select
                  value={saleAssetType}
                  onChange={(e) => {
                    const next = e.target.value as SalesRecord['assetType'];
                    setSaleAssetType(next);
                    setSaleUnitLabel(next === 'Pigs' ? 'Head' : next === 'Pig Feed' ? 'Bags' : 'Units');
                  }}
                  className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                >
                  <option value="Pigs">Pigs</option>
                  <option value="Pig Feed">Pig Feed</option>
                  <option value="Mixed">Mixed</option>
                </select>
                <select
                  value={saleStatus}
                  onChange={(e) => setSaleStatus(e.target.value as SalesRecord['status'])}
                  className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                >
                  <option value="Completed">Completed</option>
                  <option value="Pending">Pending</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Item summary (e.g. 5x Large White Growers)"
                  value={saleItemSummary}
                  onChange={(e) => setSaleItemSummary(e.target.value)}
                  className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg sm:col-span-2"
                />
                <input
                  type="number"
                  min={1}
                  required
                  placeholder="Qty"
                  value={saleQuantity}
                  onChange={(e) => setSaleQuantity(Math.max(1, Number(e.target.value)))}
                  className="px-3 py-2 text-sm font-mono border border-[#E4E0D8] rounded-lg"
                />
                <input
                  type="number"
                  min={0}
                  required
                  placeholder="Unit Price (₦)"
                  value={saleUnitPrice}
                  onChange={(e) => setSaleUnitPrice(Math.max(0, Number(e.target.value)))}
                  className="px-3 py-2 text-sm font-mono border border-[#E4E0D8] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Buyer / Supplier Name"
                  value={saleCounterpartyName}
                  onChange={(e) => setSaleCounterpartyName(e.target.value)}
                  className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                />
                <input
                  type="tel"
                  placeholder="Phone Number"
                  value={saleCounterpartyPhone}
                  onChange={(e) => setSaleCounterpartyPhone(e.target.value)}
                  className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                />
                <select
                  value={salePaymentMethod}
                  onChange={(e) =>
                    setSalePaymentMethod(e.target.value as SalesRecord['paymentMethod'])
                  }
                  className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                >
                  <option value="Cash at Gate">Cash at Gate</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Pay on Delivery">Pay on Delivery</option>
                  <option value="Farm Pickup">Farm Pickup</option>
                </select>
                <input
                  type="text"
                  placeholder="Order / Ref # (optional)"
                  value={saleOrderRef}
                  onChange={(e) => setSaleOrderRef(e.target.value)}
                  className="px-3 py-2 text-sm font-mono border border-[#E4E0D8] rounded-lg"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  placeholder="Notes (e.g. weighbridge weight, transport details)"
                  value={saleNotes}
                  onChange={(e) => setSaleNotes(e.target.value)}
                  className="flex-1 min-w-[240px] px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                />
                <div className="flex items-center gap-3">
                  <span className="font-mono tabular-nums text-sm font-bold text-[#181A16]">
                    Total: {formatNaira(saleQuantity * saleUnitPrice)}
                  </span>
                  <button
                    type="submit"
                    disabled={savingSale}
                    className="px-4 py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold hover:bg-[#153D31] disabled:opacity-60 cursor-pointer"
                  >
                    {savingSale ? 'Saving...' : 'Save Record'}
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#E4E0D8] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4E0D8]">
              <h2 className="font-display text-base font-bold text-[#181A16]">
                Sales &amp; Incoming Order Records ({filteredSales.length})
              </h2>
            </div>
            {filteredSales.length === 0 ? (
              <p className="p-6 text-sm text-[#5C5E56]">
                No sales records logged yet. Complete an order above or click &ldquo;Record Sale / Purchase&rdquo; to log walk-in or supplier transactions.
              </p>
            ) : (
              <div className="divide-y divide-[#E4E0D8]">
                {filteredSales.map((s) => (
                  <div
                    key={s.id}
                    className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-sm"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-mono text-[#5C5E56]">
                        {s.receiptNumber} · {formatShortDate(s.createdAt)} · {s.direction} ·{' '}
                        {s.assetType} · {s.paymentMethod}
                        {s.orderReference ? ` · Ref ${s.orderReference}` : ''}
                      </p>
                      <p className="font-semibold text-[#181A16]">
                        {s.itemSummary} ({s.quantity} {s.unitLabel})
                      </p>
                      <p className="text-xs text-[#5C5E56]">
                        {s.counterpartyName}
                        {s.counterpartyPhone ? ` (${s.counterpartyPhone})` : ''}
                        {s.notes ? ` · ${s.notes}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`font-mono tabular-nums font-bold ${
                          s.direction === 'Outgoing Sale' ? 'text-[#1B4D3E]' : 'text-[#181A16]'
                        }`}
                      >
                        {s.direction === 'Outgoing Sale' ? '+' : '-'}
                        {formatNaira(s.totalAmountNaira)}
                      </span>
                      <select
                        aria-label={`Status for ${s.receiptNumber}`}
                        value={s.status}
                        onChange={(e) =>
                          updateSalesRecordDoc(
                            s.id,
                            e.target.value as SalesRecord['status'],
                            s.notes
                          )
                            .then(() => onNotify(`Record ${s.receiptNumber} updated.`))
                            .catch(() => onNotify('Could not update sales record.'))
                        }
                        className="px-2.5 py-1.5 text-xs border border-[#E4E0D8] rounded-lg bg-[#FAF9F6]"
                      >
                        <option value="Completed">Completed</option>
                        <option value="Pending">Pending</option>
                        <option value="Closed">Closed</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 3: PIGS & PIG FOOD COMING IN AND OUT */}
      {section === 'movements' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Movements' },
                  { id: 'Pigs', label: 'Pigs Only' },
                  { id: 'Pig Feed', label: 'Pig Feed Only' },
                  { id: 'In', label: 'Coming In (+)' },
                  { id: 'Out', label: 'Going Out (-)' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setMovFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    movFilter === f.id
                      ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                      : 'bg-white text-[#5C5E56] border-[#E4E0D8]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowMovementForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold hover:bg-[#153D31] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showMovementForm ? 'Cancel' : 'Log Pig / Feed In or Out'}</span>
            </button>
          </div>

          {showMovementForm && (
            <form
              onSubmit={handleCreateMovement}
              className="bg-white border border-[#E4E0D8] rounded-xl p-5 space-y-4"
            >
              <h3 className="font-display text-base font-bold text-[#181A16]">
                Record Pigs or Pig Feed Coming In / Going Out
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={movAssetType}
                  onChange={(e) => {
                    const next = e.target.value as StockMovement['assetType'];
                    setMovAssetType(next);
                    setMovItemId('');
                    setMovReason(
                      next === 'Pigs'
                        ? movDirection === 'In'
                          ? 'Farrowing / Birth'
                          : 'Customer Sale'
                        : movDirection === 'In'
                          ? 'Feed Milling'
                          : 'Pen Feeding'
                    );
                  }}
                  className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                >
                  <option value="Pigs">Pigs (Head)</option>
                  <option value="Pig Feed">Pig Feed (Bags)</option>
                </select>
                <select
                  value={movDirection}
                  onChange={(e) => {
                    const dir = e.target.value as StockMovement['direction'];
                    setMovDirection(dir);
                    setMovReason(
                      dir === 'In'
                        ? movAssetType === 'Pigs'
                          ? 'Farrowing / Birth'
                          : 'Feed Milling'
                        : movAssetType === 'Pigs'
                          ? 'Customer Sale'
                          : 'Pen Feeding'
                    );
                  }}
                  className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                >
                  <option value="In">Coming In (+)</option>
                  <option value="Out">Going Out (-)</option>
                </select>
                <select
                  value={movReason}
                  onChange={(e) => setMovReason(e.target.value as StockMovement['reason'])}
                  className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                >
                  <option value="Farrowing / Birth">Farrowing / Birth</option>
                  <option value="Restock / Purchase">Restock / Purchase</option>
                  <option value="Feed Milling">Feed Milling (Fresh Batch)</option>
                  <option value="Customer Sale">Customer Sale</option>
                  <option value="Order Dispatch">Order Dispatch</option>
                  <option value="Pen Feeding">Pen Feeding (Farm Use)</option>
                  <option value="Adjustment">Stock Adjustment</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <select
                  value={movItemId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setMovItemId(id);
                    const p = pigs.find((x) => x.id === id);
                    const f = feeds.find((x) => x.id === id);
                    if (p) setMovUnitValue(p.priceNaira);
                    if (f) setMovUnitValue(f.priceNaira);
                  }}
                  className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg sm:col-span-2"
                >
                  <option value="">Manual entry (not linked to catalog item)</option>
                  {movAssetType === 'Pigs'
                    ? pigs.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.tagCode} · {p.name} ({p.quantityAvailable} head)
                        </option>
                      ))
                    : feeds.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.sku} · {f.name} ({f.bagsInStock} bags)
                        </option>
                      ))}
                </select>
                <input
                  type="number"
                  min={1}
                  required
                  placeholder={movAssetType === 'Pigs' ? 'Head' : 'Bags'}
                  value={movQuantity}
                  onChange={(e) => setMovQuantity(Math.max(1, Number(e.target.value)))}
                  className="px-3 py-2 text-sm font-mono border border-[#E4E0D8] rounded-lg"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Unit Value (₦)"
                  value={movUnitValue}
                  onChange={(e) => setMovUnitValue(Math.max(0, Number(e.target.value)))}
                  className="px-3 py-2 text-sm font-mono border border-[#E4E0D8] rounded-lg"
                />
              </div>

              {!movItemId && (
                <input
                  type="text"
                  required
                  placeholder={
                    movAssetType === 'Pigs'
                      ? 'Pig batch description (e.g. New Nursery Weaners)'
                      : 'Feed batch description (e.g. Raw Yellow Maize 50kg)'
                  }
                  value={movCustomName}
                  onChange={(e) => setMovCustomName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                />
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Source / Buyer / Pen Wing (e.g. Farrowing Pen A3 or Feed Mill)"
                  value={movCounterparty}
                  onChange={(e) => setMovCounterparty(e.target.value)}
                  className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                />
                <input
                  type="text"
                  placeholder="Notes (batch weight, vet note, invoice #)"
                  value={movNotes}
                  onChange={(e) => setMovNotes(e.target.value)}
                  className="px-3 py-2 text-sm border border-[#E4E0D8] rounded-lg"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs text-[#5C5E56]">
                  <input
                    type="checkbox"
                    checked={syncLiveStock}
                    onChange={(e) => setSyncLiveStock(e.target.checked)}
                    disabled={!movItemId}
                    className="accent-[#1B4D3E]"
                  />
                  <span>Automatically update live storefront stock count for selected item</span>
                </label>

                <button
                  type="submit"
                  disabled={savingMovement}
                  className="px-4 py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold hover:bg-[#153D31] disabled:opacity-60 cursor-pointer"
                >
                  {savingMovement ? 'Recording...' : 'Record Movement'}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#E4E0D8] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4E0D8]">
              <h2 className="font-display text-base font-bold text-[#181A16]">
                Pigs &amp; Pig Feed Movement History ({filteredMovements.length})
              </h2>
            </div>
            {filteredMovements.length === 0 ? (
              <p className="p-6 text-sm text-[#5C5E56]">
                No pig or feed movements logged yet. Click &ldquo;Log Pig / Feed In or Out&rdquo; or complete an order to build your audit trail.
              </p>
            ) : (
              <div className="divide-y divide-[#E4E0D8]">
                {filteredMovements.map((m) => (
                  <div
                    key={m.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          m.direction === 'In'
                            ? 'bg-[#ECE9E1] text-[#1B4D3E]'
                            : 'bg-[#FAF9F6] border border-[#E4E0D8] text-[#B45309]'
                        }`}
                      >
                        {m.direction === 'In' ? (
                          <ArrowDownLeft className="w-4 h-4" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4" />
                        )}
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-xs font-mono text-[#5C5E56]">
                          {m.referenceCode} · {formatShortDate(m.createdAt)} · {m.assetType} ·{' '}
                          {m.reason}
                        </p>
                        <p className="font-semibold text-[#181A16]">{m.itemName}</p>
                        <p className="text-xs text-[#5C5E56]">
                          {m.counterparty}
                          {m.notes ? ` · ${m.notes}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={`font-mono tabular-nums font-bold ${
                          m.direction === 'In' ? 'text-[#1B4D3E]' : 'text-[#B45309]'
                        }`}
                      >
                        {m.direction === 'In' ? '+' : '-'}
                        {m.quantity} {m.unitLabel}
                      </p>
                      {m.totalValueNaira > 0 && (
                        <p className="text-xs font-mono tabular-nums text-[#5C5E56]">
                          {formatNaira(m.totalValueNaira)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
