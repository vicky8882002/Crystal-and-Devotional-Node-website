import {CheckCircle2, FileDown, Package, Search, Truck} from 'lucide-react';
import {useState, type FormEvent} from 'react';
import {formatINR, type Order} from '../lib/storeTypes.ts';

export function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [contact, setContact] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);

  async function handleTrack(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setTrackedOrder(null);
    setLoading(true);
    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({orderNumber, contact}),
      });
      const data = (await res.json()) as {order?: Order; error?: string};
      if (!res.ok || !data.order) {
        setErrorMsg(data.error || 'Could not locate that order.');
        return;
      }
      setTrackedOrder(data.order);
    } catch {
      setErrorMsg('Network error while checking order status.');
    } finally {
      setLoading(false);
    }
  }

  const steps = ['processing', 'shipped', 'delivered'] as const;
  const activeIndex = trackedOrder
    ? Math.max(
        0,
        steps.indexOf(
          trackedOrder.status === 'cancelled' ||
            trackedOrder.status === 'refunded' ||
            trackedOrder.status === 'failed'
            ? 'processing'
            : trackedOrder.status,
        ),
      )
    : 0;

  return (
    <main className="w-full px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto py-12 space-y-8">
      <div>
        <p
          style={{color: 'var(--theme-accent, #9A6F26)'}}
          className="text-xs font-semibold tracking-[0.12em] uppercase mb-1.5"
        >
          Fast &amp; Secure National &amp; International Tracking
        </p>
        <h1 className="font-display text-4xl font-semibold mb-2">
          Track Your Sacred Order
        </h1>
        <p style={{color: 'var(--theme-muted-color, #6B5E52)'}} className="text-sm">
          Enter your Order ID (e.g. ORD-1001) and the phone number or email used during checkout.
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        style={{
          backgroundColor: 'var(--theme-surface-bg, #FFFFFF)',
          borderColor: 'var(--theme-border-color, #E4D9C8)',
        }}
        className="border rounded-xl p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
      >
        <div>
          <label className="block text-xs font-semibold mb-1">Order Number *</label>
          <input
            required
            type="text"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="ORD-1001"
            className="w-full px-3 py-2.5 text-sm font-mono-tabular border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">
            Phone or Email *
          </label>
          <input
            required
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="9876543210 or email"
            className="w-full px-3 py-2.5 text-sm border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="store-btn-primary h-[42px] inline-flex items-center justify-center gap-2 px-5 text-sm cursor-pointer"
        >
          <Search className="w-4 h-4" />
          <span>{loading ? 'Checking...' : 'Track Order'}</span>
        </button>
      </form>

      {errorMsg && (
        <div className="p-4 bg-[#7A241D]/10 border border-[#7A241D]/30 text-xs font-medium text-[#7A241D] rounded-lg">
          {errorMsg}
        </div>
      )}

      {trackedOrder && (
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#F3ECE1]">
            <div>
              <p className="font-mono-tabular text-lg font-bold text-[#1F1A16]">
                {trackedOrder.orderNumber}
              </p>
              <p className="text-xs text-[#6B5E52]">
                Placed by {trackedOrder.customerName} · {trackedOrder.city}, {trackedOrder.pinCode}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`/api/orders/${encodeURIComponent(trackedOrder.orderNumber)}/invoice.pdf?contact=${encodeURIComponent(contact.trim())}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 bg-[#1F1A16] text-white rounded hover:bg-[#342B24]"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Download Invoice PDF</span>
              </a>
              <span className="text-xs font-semibold uppercase tracking-wider px-3 py-1 bg-[#F3ECE1] text-[#7A241D] rounded">
                {trackedOrder.status}
              </span>
            </div>
          </div>

          {trackedOrder.status !== 'cancelled' && (
            <div className="grid grid-cols-3 gap-4">
              {[
                {label: 'Order Confirmed', icon: CheckCircle2},
                {label: 'Fast & Secure Dispatched', icon: Truck},
                {label: 'Delivered', icon: Package},
              ].map((step, idx) => {
                const Icon = step.icon;
                const done = idx <= activeIndex;
                return (
                  <div
                    key={step.label}
                    className={`p-3.5 rounded-lg border text-xs ${
                      done
                        ? 'bg-[#F8F2E6] border-[#B58938] text-[#1F1A16]'
                        : 'bg-[#FAF7F2] border-[#E4D9C8] text-[#8C7E70]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 mb-1.5 ${done ? 'text-[#7A241D]' : ''}`} />
                    <p className="font-semibold">{step.label}</p>
                  </div>
                );
              })}
            </div>
          )}

          {trackedOrder.shipment && (
            <div className="p-4 bg-[#FAF7F2] border border-[#E4D9C8] rounded-lg text-xs flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-[#1F1A16]">
                  {trackedOrder.shipment.courierName}
                </p>
                <p className="font-mono-tabular text-[#6B5E52] mt-0.5">
                  AWB Tracking: {trackedOrder.shipment.awbCode}
                </p>
              </div>
              <span className="text-[#2E6F40] font-semibold">
                Est. Delivery: {trackedOrder.shipment.estimatedDays}
              </span>
            </div>
          )}

          {trackedOrder.notes && trackedOrder.notes.filter((n) => n.visibility === 'customer').length > 0 && (
            <div className="p-4 bg-[#FFF8EC] border border-[#DFC48C] rounded-lg space-y-1.5">
              <p className="text-xs font-semibold text-[#7A241D]">Store Updates &amp; Notes</p>
              {trackedOrder.notes
                .filter((n) => n.visibility === 'customer')
                .map((n) => (
                  <p key={n.id} className="text-xs text-[#4A3F35]">
                    {n.message}
                  </p>
                ))}
            </div>
          )}

          <div className="space-y-2 pt-2 border-t border-[#F3ECE1] text-sm">
            {trackedOrder.items.map((item, i) => (
              <div key={`${item.sku}-${i}`} className="flex justify-between">
                <span>
                  {item.productName} × {item.quantity}
                </span>
                <span className="tabular-nums font-medium">
                  {item.isFreeGift ? 'FREE' : formatINR(item.lineTotal)}
                </span>
              </div>
            ))}
            <div className="pt-2 border-t border-[#F3ECE1] flex justify-between font-bold">
              <span>Total ({trackedOrder.paymentGatewayName})</span>
              <span className="tabular-nums">{formatINR(trackedOrder.totalAmount)}</span>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
