import {
  Check,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  Mail,
  MessageSquarePlus,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Star,
  Tag,
  Trash2,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import {useState, type ChangeEvent, type FormEvent} from 'react';
import {
  formatINR,
  type AdminRole,
  type CartItem,
  type Coupon,
  type CouponDiscountType,
  type CouponEligibility,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type Product,
  type ProductReview,
  type ShippingClassRule,
  type ShippingZone,
  type StoreSettings,
  type TaxClassRule,
  type TaxMode,
} from '../../lib/storeTypes.ts';
import {validateAntiSpamPhone} from '../../lib/validationAndPricing.ts';

const TAX_MODE_OPTIONS: Array<{value: TaxMode; label: string}> = [
  {value: 'exclusive', label: 'Exclusive of Tax (Tax added on top of price)'},
  {value: 'inclusive', label: 'Inclusive of Tax (Tax included inside price)'},
  {value: 'exclusive_after_coupon', label: 'Exclusive Tax After Coupon Discount'},
  {value: 'exclusive_after_shipping', label: 'Exclusive Tax Including Shipping Fee'},
  {value: 'inclusive_after_coupon', label: 'Inclusive Tax Calculated After Coupon'},
  {value: 'inclusive_after_shipping', label: 'Inclusive Tax Covering Product + Shipping'},
];

export async function downloadAuthenticatedBlob(
  url: string,
  token: string,
  filename: string,
  onError: (msg: string) => void,
) {
  try {
    const res = await fetch(url, {headers: {Authorization: `Bearer ${token}`}});
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as {error?: string};
      onError(data.error || `Failed to download ${filename}`);
      return;
    }
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(objUrl);
  } catch {
    onError(`Network error downloading ${filename}.`);
  }
}

interface OrdersExtendedManagerProps {
  token: string;
  adminRole: AdminRole;
  orders: Order[];
  products: Product[];
  settings: StoreSettings | null;
  dispatchingOrderId: string;
  onRefresh: () => Promise<void>;
  onOrderStatusChange: (orderId: string, status: OrderStatus) => Promise<void>;
  onDispatchShiprocket: (orderId: string) => Promise<void>;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
}

export function OrdersExtendedManager({
  token,
  adminRole,
  orders,
  products,
  settings,
  dispatchingOrderId,
  onRefresh,
  onOrderStatusChange,
  onDispatchShiprocket,
  onFeedback,
  onError,
}: OrdersExtendedManagerProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [showManualForm, setShowManualForm] = useState(false);

  // Manual Order State
  const [manName, setManName] = useState('');
  const [manPhone, setManPhone] = useState('');
  const [manEmail, setManEmail] = useState('');
  const [manAddress, setManAddress] = useState('');
  const [manCity, setManCity] = useState('');
  const [manState, setManState] = useState('');
  const [manCountry, setManCountry] = useState('India');
  const [manPin, setManPin] = useState('');
  const [manGotra, setManGotra] = useState('');
  const [manPayment, setManPayment] = useState<PaymentMethod>('prepaid');
  const [manCoupon, setManCoupon] = useState('');
  const [manNote, setManNote] = useState('');
  const [manItems, setManItems] = useState<CartItem[]>(() =>
    products[0]
      ? [{productId: products[0].id, variantId: products[0].variants[0]?.id || '', quantity: 1}]
      : [],
  );
  const [submittingManual, setSubmittingManual] = useState(false);

  // Active Order Drawer States (edit / refund / notes / shipping label preview)
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editCustomerName, setEditCustomerName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editState, setEditState] = useState('');
  const [editPin, setEditPin] = useState('');
  const [editShippingFee, setEditShippingFee] = useState('0');
  const [editTotalAmount, setEditTotalAmount] = useState('0');
  const [editStatus, setEditStatus] = useState<OrderStatus>('processing');
  const [editSendEmail, setEditSendEmail] = useState(true);
  const [editEmailSubject, setEditEmailSubject] = useState('');
  const [editEmailBody, setEditEmailBody] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [refundOrder, setRefundOrder] = useState<Order | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('Item unavailable / customer request');
  const [refundRestock, setRefundRestock] = useState(true);
  const [submittingRefund, setSubmittingRefund] = useState(false);

  const [notesOrder, setNotesOrder] = useState<Order | null>(null);
  const [noteMessage, setNoteMessage] = useState('');
  const [noteVisibility, setNoteVisibility] = useState<'private' | 'customer'>('private');
  const [savingNote, setSavingNote] = useState(false);

  const [labelPreviewHtml, setLabelPreviewHtml] = useState<string>('');
  const [labelOrderNumber, setLabelOrderNumber] = useState<string>('');
  const [busyId, setBusyId] = useState<string>('');

  const canModifyOrders = adminRole === 'super_admin' || adminRole === 'order_fulfillment' || adminRole === 'support';
  const canRefund = adminRole === 'super_admin' || adminRole === 'order_fulfillment';

  function openEditModal(o: Order) {
    setEditingOrder(o);
    setEditCustomerName(o.customerName);
    setEditPhone(o.phone);
    setEditEmail(o.email);
    setEditAddress(o.address);
    setEditCity(o.city);
    setEditState(o.state);
    setEditPin(o.pinCode);
    setEditShippingFee(String(o.shippingFee));
    setEditTotalAmount(String(o.totalAmount));
    setEditStatus(o.status);
    setEditSendEmail(Boolean(o.email));
    setEditEmailSubject(`Update on Order ${o.orderNumber} — ${settings?.websiteName || 'Store'}`);
    setEditEmailBody(
      `Namaste ${o.customerName},\n\nWe have updated your order ${o.orderNumber}. Please reply if you need assistance.\n\nWarm regards,\n${settings?.websiteName || 'Store Team'}`,
    );
  }

  async function handleSaveOrderEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingOrder) return;
    setSavingEdit(true);
    onError('');
    try {
      const res = await fetch(`/api/admin/orders/${editingOrder.id}/edit`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customerName: editCustomerName,
          phone: editPhone,
          email: editEmail,
          address: editAddress,
          city: editCity,
          state: editState,
          pinCode: editPin,
          shippingFee: Number(editShippingFee || 0),
          totalAmount: Number(editTotalAmount || 0),
          status: editStatus,
          sendEmailNotification: editSendEmail,
          customEmailSubject: editEmailSubject,
          customEmailMessage: editEmailBody,
        }),
      });
      const data = (await res.json()) as {order?: Order; error?: string};
      if (!res.ok || !data.order) {
        onError(data.error || 'Could not update order.');
        return;
      }
      setEditingOrder(null);
      await onRefresh();
      onFeedback(`Order ${data.order.orderNumber} updated${editSendEmail && data.order.email ? ' & customer notified by email' : ''}.`);
    } finally {
      setSavingEdit(false);
    }
  }

  async function handlePlaceManualOrder(e: FormEvent) {
    e.preventDefault();
    onError('');
    const phoneCheck = validateAntiSpamPhone(manPhone, manCountry);
    if (!phoneCheck.valid) {
      onError(phoneCheck.error || 'Enter a valid mobile number.');
      return;
    }
    if (manItems.length === 0) {
      onError('Add at least one product to place a manual order.');
      return;
    }
    setSubmittingManual(true);
    try {
      const res = await fetch('/api/admin/orders/manual', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customerName: manName,
          phone: phoneCheck.normalized,
          email: manEmail,
          address: manAddress,
          city: manCity,
          state: manState,
          country: manCountry,
          pinCode: manPin,
          gotraNote: manGotra,
          paymentMethod: manPayment,
          couponCode: manCoupon,
          items: manItems,
          note: manNote,
        }),
      });
      const data = (await res.json()) as {order?: Order; error?: string};
      if (!res.ok || !data.order) {
        onError(data.error || 'Failed to place manual order.');
        return;
      }
      setManName('');
      setManPhone('');
      setManEmail('');
      setManAddress('');
      setManCity('');
      setManState('');
      setManPin('');
      setManGotra('');
      setManCoupon('');
      setManNote('');
      setShowManualForm(false);
      await onRefresh();
      onFeedback(`Manual order ${data.order.orderNumber} created.`);
    } finally {
      setSubmittingManual(false);
    }
  }

  async function handleImportOrdersCsv(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    onError('');
    try {
      const csvText = await file.text();
      const res = await fetch('/api/admin/orders/import.csv', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({csv: csvText}),
      });
      const data = (await res.json()) as {created?: number; updated?: number; error?: string};
      if (!res.ok) {
        onError(data.error || 'CSV order import failed.');
        return;
      }
      await onRefresh();
      onFeedback(`Orders CSV processed: ${data.created || 0} created, ${data.updated || 0} corrected/updated.`);
    } finally {
      e.target.value = '';
    }
  }

  async function handleSubmitRefund(e: FormEvent) {
    e.preventDefault();
    if (!refundOrder) return;
    setSubmittingRefund(true);
    onError('');
    try {
      const res = await fetch(`/api/admin/orders/${refundOrder.id}/refund`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount: Number(refundAmount),
          reason: refundReason,
          restock: refundRestock,
        }),
      });
      const data = (await res.json()) as {order?: Order; error?: string};
      if (!res.ok || !data.order) {
        onError(data.error || 'Refund processing failed.');
        return;
      }
      setRefundOrder(null);
      await onRefresh();
      onFeedback(`Refund of ${formatINR(Number(refundAmount))} recorded for ${data.order.orderNumber}.`);
    } finally {
      setSubmittingRefund(false);
    }
  }

  async function handleAddOrderNote(e: FormEvent) {
    e.preventDefault();
    if (!notesOrder || !noteMessage.trim()) return;
    setSavingNote(true);
    onError('');
    try {
      const res = await fetch(`/api/admin/orders/${notesOrder.id}/notes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({message: noteMessage.trim(), visibility: noteVisibility}),
      });
      const data = (await res.json()) as {order?: Order; error?: string};
      if (!res.ok || !data.order) {
        onError(data.error || 'Could not save order note.');
        return;
      }
      setNotesOrder(data.order);
      setNoteMessage('');
      await onRefresh();
      onFeedback(
        noteVisibility === 'customer'
          ? `Customer note added & emailed for ${data.order.orderNumber}.`
          : `Private note saved for ${data.order.orderNumber}.`,
      );
    } finally {
      setSavingNote(false);
    }
  }

  async function handleSendReviewVerificationEmail(order: Order) {
    setBusyId(`rev-${order.id}`);
    onError('');
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/send-review-email`, {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {sent?: boolean; error?: string};
      if (!res.ok) {
        onError(data.error || 'Could not send review verification email.');
        return;
      }
      await onRefresh();
      onFeedback(`Verified buyer review email sent to ${order.email} for ${order.orderNumber}.`);
    } finally {
      setBusyId('');
    }
  }

  async function handlePreviewShippingLabel(order: Order) {
    setBusyId(`lbl-${order.id}`);
    onError('');
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/shipping-label`, {
        headers: {Authorization: `Bearer ${token}`},
      });
      if (!res.ok) {
        onError('Could not load shipping label.');
        return;
      }
      const html = await res.text();
      setLabelOrderNumber(order.orderNumber);
      setLabelPreviewHtml(html);
    } finally {
      setBusyId('');
    }
  }

  const filteredOrders = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.phone.toLowerCase().includes(q) ||
      (o.email || '').toLowerCase().includes(q) ||
      o.pinCode.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            Orders, Manual Bookings &amp; Shiprocket
          </h1>
          <p className="text-sm text-[#6B5E52]">
            Place phone/WhatsApp orders, import/export Excel CSV corrections, process refunds, download GST Invoice PDFs, and trigger verified delivery review emails.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canModifyOrders && (
            <button
              type="button"
              onClick={() => setShowManualForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showManualForm ? 'Close Manual Order' : '+ Manual Order / Devotee Booking'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              void downloadAuthenticatedBlob('/api/admin/orders/export.csv', token, 'orders-export.csv', onError)
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1F1A16] bg-white border border-[#CDBEAA] hover:border-[#9A6F26] rounded-md cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#2E6F40]" />
            <span>Export Orders CSV</span>
          </button>
          {canRefund && (
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1F1A16] bg-[#F3ECE1] border border-[#CDBEAA] hover:border-[#9A6F26] rounded-md cursor-pointer">
              <Upload className="w-4 h-4 text-[#7A241D]" />
              <span>Import CSV (Create/Fix)</span>
              <input type="file" accept=".csv,text/csv" onChange={handleImportOrdersCsv} className="sr-only" />
            </label>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-4 flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order #, customer, email, phone, PIN..."
          className="flex-1 min-w-[220px] px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
          className="px-3 py-2 text-xs font-semibold border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
        >
          <option value="all">All Statuses ({orders.length})</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="refunded">Refunded</option>
          <option value="cancelled">Cancelled</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {/* Manual Order Form */}
      {showManualForm && (
        <form onSubmit={handlePlaceManualOrder} className="bg-white border-2 border-[#7A241D]/30 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-3">
            <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
              + Manual Order / Devotee Phone &amp; WhatsApp Booking
            </h2>
            <button type="button" onClick={() => setShowManualForm(false)} className="text-xs text-[#6B5E52] cursor-pointer">
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <input required placeholder="Devotee Full Name *" value={manName} onChange={(e) => setManName(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            <input required placeholder="Phone (+91 or country) *" value={manPhone} onChange={(e) => setManPhone(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            <input type="email" placeholder="Customer Email (optional)" value={manEmail} onChange={(e) => setManEmail(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            <input placeholder="Gotra / Sankalp Puja Note" value={manGotra} onChange={(e) => setManGotra(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            <input required placeholder="Street Address *" value={manAddress} onChange={(e) => setManAddress(e.target.value)} className="sm:col-span-2 px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            <input required placeholder="City *" value={manCity} onChange={(e) => setManCity(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            <input placeholder="State" value={manState} onChange={(e) => setManState(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            <input placeholder="Country" value={manCountry} onChange={(e) => setManCountry(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            <input required placeholder="PIN / Postal Code *" value={manPin} onChange={(e) => setManPin(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            <select value={manPayment} onChange={(e) => setManPayment(e.target.value as PaymentMethod)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]">
              <option value="prepaid">Prepaid (UPI / Razorpay / Paid)</option>
              <option value="cod">Cash on Delivery (COD)</option>
            </select>
            <input placeholder="Coupon Code (optional)" value={manCoupon} onChange={(e) => setManCoupon(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
          </div>

          <div className="space-y-2 border-t border-[#F3ECE1] pt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#4A3F35]">Order Items</span>
              <button
                type="button"
                onClick={() => {
                  const p = products[0];
                  if (!p) return;
                  setManItems((prev) => [...prev, {productId: p.id, variantId: p.variants[0]?.id || '', quantity: 1}]);
                }}
                className="text-xs font-semibold text-[#7A241D] hover:underline cursor-pointer"
              >
                + Add Line Item
              </button>
            </div>
            {manItems.map((it, idx) => {
              const pObj = products.find((p) => p.id === it.productId) || products[0];
              return (
                <div key={`${it.productId}-${idx}`} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs">
                  <select
                    value={it.productId}
                    onChange={(e) => {
                      const nextP = products.find((pr) => pr.id === e.target.value);
                      const next = [...manItems];
                      next[idx] = {
                        productId: e.target.value,
                        variantId: nextP?.variants[0]?.id || '',
                        quantity: it.quantity,
                      };
                      setManItems(next);
                    }}
                    className="sm:col-span-5 px-2.5 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatINR(p.salePrice)})
                      </option>
                    ))}
                  </select>
                  <select
                    value={it.variantId}
                    onChange={(e) => {
                      const next = [...manItems];
                      next[idx] = {...it, variantId: e.target.value};
                      setManItems(next);
                    }}
                    className="sm:col-span-4 px-2.5 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  >
                    {(pObj?.variants || []).map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label} ({v.priceDelta >= 0 ? `+${v.priceDelta}` : v.priceDelta})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={it.quantity}
                    onChange={(e) => {
                      const next = [...manItems];
                      next[idx] = {...it, quantity: Math.max(1, Number(e.target.value || 1))};
                      setManItems(next);
                    }}
                    className="sm:col-span-2 px-2.5 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                  <button
                    type="button"
                    onClick={() => setManItems((prev) => prev.filter((_, i) => i !== idx))}
                    className="sm:col-span-1 p-2 text-[#7A241D] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between pt-2">
            <input
              placeholder="Private Admin Note (e.g. WhatsApp confirmed)"
              value={manNote}
              onChange={(e) => setManNote(e.target.value)}
              className="flex-1 px-3 py-2 text-xs border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
            <button
              type="submit"
              disabled={submittingManual}
              className="px-5 py-2.5 text-xs font-semibold text-[#FAF7F2] bg-[#1F1A16] hover:bg-[#342B24] rounded-md cursor-pointer"
            >
              {submittingManual ? 'Creating Order...' : 'Record Manual Order'}
            </button>
          </div>
        </form>
      )}

      {/* Orders Cards */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-12 text-center">
          <p className="font-display text-2xl text-[#1F1A16] mb-1">No matching orders</p>
          <p className="text-sm text-[#6B5E52]">
            Use &ldquo;+ Manual Order&rdquo;, CSV Import, or storefront checkout to create orders.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <div key={order.id} className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F3ECE1]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular text-sm font-bold text-[#1F1A16]">
                    {order.orderNumber}
                  </span>
                  <span className="text-sm font-semibold text-[#1F1A16]">{order.customerName}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[#6B5E52]">
                    {order.paymentGatewayName || order.paymentMethod.toUpperCase()}
                  </span>
                  {order.source && order.source !== 'storefront' && (
                    <span className="text-[11px] px-2 py-0.5 rounded bg-[#9A6F26]/10 text-[#7A241D] font-semibold uppercase">
                      {order.source}
                    </span>
                  )}
                  {(order.refundedAmount || 0) > 0 && (
                    <span className="text-[11px] px-2 py-0.5 rounded bg-[#7A241D]/10 text-[#7A241D] font-semibold">
                      Refunded {formatINR(order.refundedAmount || 0)}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void downloadAuthenticatedBlob(
                        `/api/admin/orders/${order.id}/invoice.pdf`,
                        token,
                        `Invoice-${order.orderNumber}.pdf`,
                        onError,
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#CDBEAA] bg-[#FAF7F2] hover:border-[#9A6F26] rounded cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#7A241D]" />
                    <span>Invoice PDF</span>
                  </button>

                  <button
                    type="button"
                    disabled={busyId === `lbl-${order.id}`}
                    onClick={() => void handlePreviewShippingLabel(order)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#CDBEAA] bg-white hover:border-[#9A6F26] rounded cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Shipping Label</span>
                  </button>

                  {canModifyOrders && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(order)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#E4D9C8] bg-white hover:border-[#1F1A16] rounded cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit &amp; Email</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setNotesOrder(order)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#E4D9C8] bg-white rounded cursor-pointer"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5" />
                        <span>Notes ({order.notes?.length || 0})</span>
                      </button>
                    </>
                  )}

                  {canRefund && (order.refundedAmount || 0) < order.totalAmount && (
                    <button
                      type="button"
                      onClick={() => {
                        setRefundOrder(order);
                        setRefundAmount(String(Math.max(1, order.totalAmount - (order.refundedAmount || 0))));
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#7A241D]/30 text-[#7A241D] bg-[#7A241D]/5 rounded cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Refund</span>
                    </button>
                  )}

                  {order.email && (
                    <button
                      type="button"
                      disabled={busyId === `rev-${order.id}`}
                      onClick={() => void handleSendReviewVerificationEmail(order)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#2E6F40]/35 text-[#2E6F40] bg-[#2E6F40]/5 rounded cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>
                        {busyId === `rev-${order.id}`
                          ? 'Sending...'
                          : order.reviewVerificationSentAt
                            ? 'Resend Review Email'
                            : 'Send Review Email'}
                      </span>
                    </button>
                  )}

                  {!order.shipment ? (
                    <button
                      type="button"
                      disabled={dispatchingOrderId === order.id}
                      onClick={() => void onDispatchShiprocket(order.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#1F1A16] hover:bg-[#342B24] rounded cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>{dispatchingOrderId === order.id ? 'Scheduling...' : 'Shiprocket'}</span>
                    </button>
                  ) : (
                    <span className="text-xs font-mono-tabular font-semibold text-[#2E6F40] bg-[#2E6F40]/10 px-2.5 py-1 rounded">
                      {order.shipment.courierName} · AWB: {order.shipment.awbCode}
                    </span>
                  )}

                  <select
                    value={order.status}
                    onChange={(e) => void onOrderStatusChange(order.id, e.target.value as OrderStatus)}
                    className="px-2.5 py-1.5 text-xs font-semibold border border-[#E4D9C8] rounded bg-[#FAF7F2] capitalize"
                  >
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="refunded">Refunded</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="failed">Failed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#4A3F35]">
                <div>
                  <p className="text-[#8C7E70] mb-1">Delivery Address</p>
                  <p>
                    {order.address}, {order.city}
                    {order.state ? `, ${order.state}` : ''} ({order.country || 'India'}) — {order.pinCode}
                  </p>
                  <p className="mt-1 text-[#6B5E52]">
                    Phone: {order.phone} {order.email ? `· ${order.email}` : ''}
                  </p>
                  {order.gotraNote && (
                    <p className="mt-1 text-[#7A241D]">
                      <strong>Sankalp / Gotra:</strong> {order.gotraNote}
                    </p>
                  )}
                  {order.shippingZoneName && (
                    <p className="mt-1 text-[#6B5E52]">
                      Zone: {order.shippingZoneName} · Shipping: {formatINR(order.shippingFee)}
                      {order.taxBreakdownLabel ? ` · ${order.taxBreakdownLabel}` : ''}
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-[#8C7E70] mb-1">Items ({order.items.length})</p>
                  <ul className="space-y-1">
                    {order.items.map((item, idx) => (
                      <li key={`${item.sku}-${idx}`} className="flex justify-between">
                        <span>
                          {item.productName} ({item.variantLabel}) × {item.quantity}
                        </span>
                        <span className="tabular-nums font-medium">
                          {item.isFreeGift ? 'FREE' : formatINR(item.lineTotal)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {(order.couponCode || (order.taxAmount || 0) > 0) && (
                    <div className="mt-2 pt-1.5 border-t border-dashed border-[#E4D9C8] space-y-0.5 text-[11px] text-[#6B5E52]">
                      {order.couponCode && (
                        <div className="flex justify-between text-[#2E6F40]">
                          <span>Coupon ({order.couponCode})</span>
                          <span>-{formatINR(order.couponDiscount || 0)}</span>
                        </div>
                      )}
                      {(order.taxAmount || 0) > 0 && (
                        <div className="flex justify-between">
                          <span>Tax / GST Included or Added</span>
                          <span>{formatINR(order.taxAmount || 0)}</span>
                        </div>
                      )}
                    </div>
                  )}
                  <p className="mt-2 pt-2 border-t border-[#F3ECE1] flex justify-between font-bold text-sm text-[#1F1A16] tabular-nums">
                    <span>Total ({order.displayCurrency || 'INR'} view)</span>
                    <span>{formatINR(order.totalAmount)}</span>
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Order & Send Custom Email Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveOrderEdit} className="bg-white border border-[#E4D9C8] rounded-xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-3">
              <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                Edit Order {editingOrder.orderNumber} &amp; Notify Customer
              </h3>
              <button type="button" onClick={() => setEditingOrder(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input value={editCustomerName} onChange={(e) => setEditCustomerName(e.target.value)} placeholder="Customer Name" className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
              <input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="Phone" className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
              <input value={editEmail} onChange={(e) => setEditEmail(e.target.value)} placeholder="Email" className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
              <select value={editStatus} onChange={(e) => setEditStatus(e.target.value as OrderStatus)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]">
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="refunded">Refunded</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <input value={editAddress} onChange={(e) => setEditAddress(e.target.value)} placeholder="Address" className="sm:col-span-2 px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
              <input value={editCity} onChange={(e) => setEditCity(e.target.value)} placeholder="City" className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
              <input value={editState} onChange={(e) => setEditState(e.target.value)} placeholder="State" className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
              <input value={editPin} onChange={(e) => setEditPin(e.target.value)} placeholder="PIN Code" className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-[#6B5E52] mb-0.5">Shipping (₹)</label>
                  <input type="number" value={editShippingFee} onChange={(e) => setEditShippingFee(e.target.value)} className="w-full px-2 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
                </div>
                <div>
                  <label className="block text-[10px] text-[#6B5E52] mb-0.5">Final Total (₹)</label>
                  <input type="number" value={editTotalAmount} onChange={(e) => setEditTotalAmount(e.target.value)} className="w-full px-2 py-1.5 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
                </div>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2.5 text-xs">
              <label className="flex items-center gap-2 font-semibold text-[#1F1A16] cursor-pointer">
                <input type="checkbox" checked={editSendEmail} onChange={(e) => setEditSendEmail(e.target.checked)} className="accent-[#7A241D]" />
                <span>Send custom update email (e.g. if an item is unavailable or delivery changed)</span>
              </label>
              {editSendEmail && (
                <>
                  <input value={editEmailSubject} onChange={(e) => setEditEmailSubject(e.target.value)} placeholder="Email Subject" className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white" />
                  <textarea rows={4} value={editEmailBody} onChange={(e) => setEditEmailBody(e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-white" />
                </>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingOrder(null)} className="px-4 py-2 text-xs font-semibold border border-[#CDBEAA] rounded cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={savingEdit} className="px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] rounded cursor-pointer">
                {savingEdit ? 'Saving...' : 'Save Order Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Refund Modal */}
      {refundOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleSubmitRefund} className="bg-white border border-[#E4D9C8] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2.5">
              <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                Issue Refund — {refundOrder.orderNumber}
              </h3>
              <button type="button" onClick={() => setRefundOrder(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#6B5E52]">
              Order Total: {formatINR(refundOrder.totalAmount)} · Already Refunded: {formatINR(refundOrder.refundedAmount || 0)}
            </p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Refund Amount (₹) *</label>
                <input
                  required
                  type="number"
                  min={1}
                  max={refundOrder.totalAmount - (refundOrder.refundedAmount || 0)}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Reason for Refund *</label>
                <input required value={refundReason} onChange={(e) => setRefundReason(e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={refundRestock} onChange={(e) => setRefundRestock(e.target.checked)} className="accent-[#7A241D]" />
                <span>Restock refunded items back to inventory</span>
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRefundOrder(null)} className="px-4 py-2 text-xs font-semibold border border-[#CDBEAA] rounded cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={submittingRefund} className="px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] rounded cursor-pointer">
                {submittingRefund ? 'Processing...' : 'Confirm Refund & Email'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Order Notes Modal */}
      {notesOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E4D9C8] rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2.5">
              <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                Order Notes — {notesOrder.orderNumber}
              </h3>
              <button type="button" onClick={() => setNotesOrder(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-56 overflow-y-auto space-y-2">
              {(notesOrder.notes || []).length === 0 ? (
                <p className="text-xs text-[#6B5E52]">No notes added yet.</p>
              ) : (
                (notesOrder.notes || []).map((n) => (
                  <div key={n.id} className="p-2.5 rounded border border-[#E4D9C8] bg-[#FAF7F2] text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-[#1F1A16]">
                        {n.author} ({n.visibility === 'customer' ? 'Customer Visible' : 'Private Admin Note'})
                      </span>
                      <span className="text-[11px] text-[#6B5E52]">{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-[#4A3F35]">{n.message}</p>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleAddOrderNote} className="space-y-2.5 text-xs border-t border-[#F3ECE1] pt-3">
              <select
                value={noteVisibility}
                onChange={(e) => setNoteVisibility(e.target.value as 'private' | 'customer')}
                className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              >
                <option value="private">Private Staff Note (internal only)</option>
                <option value="customer">Customer Note (shown on tracking + emailed)</option>
              </select>
              <textarea
                required
                rows={3}
                value={noteMessage}
                onChange={(e) => setNoteMessage(e.target.value)}
                placeholder="Write order note..."
                className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setNotesOrder(null)} className="px-3.5 py-2 border border-[#CDBEAA] rounded cursor-pointer">
                  Close
                </button>
                <button type="submit" disabled={savingNote} className="px-4 py-2 text-white bg-[#1F1A16] rounded font-semibold cursor-pointer">
                  {savingNote ? 'Saving...' : 'Add Note'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Shipping Label Print Modal (No window.open) */}
      {labelPreviewHtml && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E4D9C8] rounded-xl max-w-xl w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2.5">
              <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                Printable Shipping Label — {labelOrderNumber}
              </h3>
              <button type="button" onClick={() => setLabelPreviewHtml('')} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <iframe
              title={`Shipping Label ${labelOrderNumber}`}
              srcDoc={labelPreviewHtml}
              className="w-full h-[420px] border border-[#E4D9C8] rounded bg-white"
            />
            <div className="flex justify-end gap-2">
              <a
                href={`data:text/html;charset=utf-8,${encodeURIComponent(labelPreviewHtml)}`}
                download={`Shipping-Label-${labelOrderNumber}.html`}
                className="px-4 py-2 text-xs font-semibold border border-[#CDBEAA] rounded"
              >
                Download HTML Label
              </a>
              <button type="button" onClick={() => setLabelPreviewHtml('')} className="px-4 py-2 text-xs font-semibold text-white bg-[#1F1A16] rounded cursor-pointer">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface ReviewsManagerTabProps {
  token: string;
  reviews: ProductReview[];
  settings: StoreSettings;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
  onRefreshReviews: () => Promise<void>;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
}

export function ReviewsManagerTab({
  token,
  reviews,
  settings,
  onSaveSettings,
  onRefreshReviews,
  onFeedback,
  onError,
}: ReviewsManagerTabProps) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'published'>('all');
  const [busyId, setBusyId] = useState('');

  async function handleStatus(review: ProductReview, status: 'published' | 'pending') {
    setBusyId(review.id);
    onError('');
    try {
      const res = await fetch(`/api/admin/reviews/${review.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({status}),
      });
      if (!res.ok) {
        onError('Could not update review status.');
        return;
      }
      await onRefreshReviews();
      onFeedback(`Review by ${review.customerName} marked ${status}.`);
    } finally {
      setBusyId('');
    }
  }

  async function handleDelete(review: ProductReview) {
    setBusyId(review.id);
    onError('');
    try {
      const res = await fetch(`/api/admin/reviews/${review.id}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${token}`},
      });
      if (!res.ok) {
        onError('Could not delete review.');
        return;
      }
      await onRefreshReviews();
      onFeedback(`Deleted review from ${review.customerName}.`);
    } finally {
      setBusyId('');
    }
  }

  const filtered = reviews.filter((r) => (filter === 'all' ? true : r.status === filter));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            Product Ratings &amp; Verified Reviews
          </h1>
          <p className="text-sm text-[#6B5E52]">
            Toggle storefront ratings ON/OFF, enforce verified buyers only, and publish or delete submitted reviews.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onSaveSettings(settings)}
          className="px-4 py-2.5 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
        >
          Save Review Settings
        </button>
      </div>

      {/* Review Policy Toggle Card */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <label className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.reviews.enabled}
            onChange={(e) => {
              const next = {...settings, reviews: {...settings.reviews, enabled: e.target.checked}};
              void onSaveSettings(next);
            }}
            className="mt-0.5 accent-[#7A241D]"
          />
          <span>
            <strong className="block text-[#1F1A16]">Enable Product Ratings &amp; Reviews (ON/OFF)</strong>
            <span className="text-[#6B5E52]">Instantly shows or hides star ratings and review sections on product pages.</span>
          </span>
        </label>

        <label className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.reviews.verifiedBuyersOnly}
            onChange={(e) => {
              const next = {...settings, reviews: {...settings.reviews, verifiedBuyersOnly: e.target.checked}};
              void onSaveSettings(next);
            }}
            className="mt-0.5 accent-[#7A241D]"
          />
          <span>
            <strong className="block text-[#1F1A16]">Verified Buyers Only</strong>
            <span className="text-[#6B5E52]">Require matching purchase email/order number or delivery verification link.</span>
          </span>
        </label>

        <label className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.reviews.requireAdminApproval}
            onChange={(e) => {
              const next = {...settings, reviews: {...settings.reviews, requireAdminApproval: e.target.checked}};
              void onSaveSettings(next);
            }}
            className="mt-0.5 accent-[#7A241D]"
          />
          <span>
            <strong className="block text-[#1F1A16]">Require Admin Approval to Publish</strong>
            <span className="text-[#6B5E52]">New buyer reviews stay Pending until you click Publish below.</span>
          </span>
        </label>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {(['all', 'pending', 'published'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded border capitalize cursor-pointer ${
              filter === f
                ? 'bg-[#1F1A16] text-white border-[#1F1A16]'
                : 'bg-white text-[#4A3F35] border-[#E4D9C8]'
            }`}
          >
            {f} ({f === 'all' ? reviews.length : reviews.filter((r) => r.status === f).length})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-10 text-center text-sm text-[#6B5E52]">
          No customer reviews in this filter yet.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((rev) => (
            <div key={rev.id} className="bg-white border border-[#E4D9C8] rounded-xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-0.5 text-[#C58A28]">
                    {Array.from({length: rev.rating}).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <strong className="text-sm text-[#1F1A16]">{rev.title}</strong>
                  <span className={`px-2 py-0.5 rounded font-semibold ${rev.status === 'published' ? 'bg-[#2E6F40]/15 text-[#2E6F40]' : 'bg-[#9A6F26]/15 text-[#9A6F26]'}`}>
                    {rev.status === 'published' ? 'Published' : 'Pending Moderation'}
                  </span>
                  {rev.verifiedBuyer && (
                    <span className="px-2 py-0.5 rounded bg-[#2E6F40]/10 text-[#2E6F40] font-semibold">
                      Verified Buyer {rev.orderNumber ? `(${rev.orderNumber})` : ''}
                    </span>
                  )}
                </div>
                <p className="text-[#3A3027] text-sm">{rev.comment}</p>
                <p className="text-[#6B5E52]">
                  Product: <strong>{rev.productName}</strong> · By {rev.customerName} ({rev.customerEmail}) · {new Date(rev.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {rev.status === 'pending' ? (
                  <button
                    type="button"
                    disabled={busyId === rev.id}
                    onClick={() => void handleStatus(rev, 'published')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#2E6F40] rounded cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Publish</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === rev.id}
                    onClick={() => void handleStatus(rev, 'pending')}
                    className="px-3 py-1.5 text-xs font-semibold border border-[#CDBEAA] rounded cursor-pointer"
                  >
                    Unpublish
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyId === rev.id}
                  onClick={() => void handleDelete(rev)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#7A241D] border border-[#7A241D]/30 rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface CouponsManagerTabProps {
  token: string;
  coupons: Coupon[];
  products: Product[];
  onRefreshCoupons: () => Promise<void>;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
}

export function CouponsManagerTab({
  token,
  coupons,
  products,
  onRefreshCoupons,
  onFeedback,
  onError,
}: CouponsManagerTabProps) {
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<CouponDiscountType>('percentage');
  const [amount, setAmount] = useState('10');
  const [eligibility, setEligibility] = useState<CouponEligibility>('all');
  const [orderCount, setOrderCount] = useState('2');
  const [maxUses, setMaxUses] = useState('200');
  const [minSpend, setMinSpend] = useState('0');
  const [freeShipping, setFreeShipping] = useState(false);
  const [expiresAt, setExpiresAt] = useState('');
  const [selectedProdIds, setSelectedProdIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  async function handleCreateCoupon(e: FormEvent) {
    e.preventDefault();
    onError('');
    setSaving(true);
    try {
      const res = await fetch('/api/admin/coupons', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          description,
          discountType,
          amount: Number(amount || 10),
          eligibility,
          eligibilityOrderCount: Number(orderCount || 1),
          maxUses: Number(maxUses || 0),
          minSpend: Number(minSpend || 0),
          freeShipping,
          applicableProductIds: selectedProdIds,
          expiresAt,
        }),
      });
      const data = (await res.json()) as {coupon?: Coupon; error?: string};
      if (!res.ok || !data.coupon) {
        onError(data.error || 'Could not create coupon.');
        return;
      }
      setCode('');
      setDescription('');
      setSelectedProdIds([]);
      await onRefreshCoupons();
      onFeedback(`Coupon ${data.coupon.code} created.`);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleCoupon(c: Coupon) {
    const res = await fetch(`/api/admin/coupons/${c.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({enabled: !c.enabled}),
    });
    if (res.ok) {
      await onRefreshCoupons();
    }
  }

  async function handleDeleteCoupon(id: string) {
    const res = await fetch(`/api/admin/coupons/${id}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${token}`},
    });
    if (res.ok) {
      await onRefreshCoupons();
      onFeedback('Coupon deleted.');
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
          Coupons, Eligibility &amp; Store Promotions
        </h1>
        <p className="text-sm text-[#6B5E52]">
          Create percentage, fixed cart, or fixed product coupons targeted to all shoppers, 1st order, 2nd/3rd/4th orders, or returning customers.
        </p>
      </div>

      <form onSubmit={handleCreateCoupon} className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs">
        <h2 className="font-display text-xl font-semibold text-[#1F1A16] border-b border-[#F3ECE1] pb-2.5 flex items-center gap-2">
          <Tag className="w-4 h-4 text-[#9A6F26]" />
          <span>Create New Coupon</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block font-semibold mb-1">Coupon Code *</label>
            <input required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="SHIV10" className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular uppercase" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Discount Type</label>
            <select value={discountType} onChange={(e) => setDiscountType(e.target.value as CouponDiscountType)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]">
              <option value="percentage">Percentage (% off cart)</option>
              <option value="fixed_cart">Fixed Cart Discount (₹)</option>
              <option value="fixed_product">Fixed Per-Product Discount (₹)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Discount Value ({discountType === 'percentage' ? '%' : '₹'})</label>
            <input required type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Customer Eligibility Rule</label>
            <select value={eligibility} onChange={(e) => setEligibility(e.target.value as CouponEligibility)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]">
              <option value="all">All Customers</option>
              <option value="first_order">First Order Only</option>
              <option value="first_n_orders">First N Orders (e.g. 2nd, 3rd, 4th)</option>
              <option value="old_customer">Returning / Old Customers</option>
            </select>
          </div>
          {(eligibility === 'first_n_orders' || eligibility === 'old_customer') && (
            <div>
              <label className="block font-semibold mb-1">
                {eligibility === 'first_n_orders' ? 'Up to N Orders (e.g. 2, 3, 4)' : 'Minimum Prior Orders'}
              </label>
              <input type="number" min={1} value={orderCount} onChange={(e) => setOrderCount(e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            </div>
          )}
          <div>
            <label className="block font-semibold mb-1">Minimum Cart Spend (₹)</label>
            <input type="number" min={0} value={minSpend} onChange={(e) => setMinSpend(e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Usage Limit (0 = Unlimited)</label>
            <input type="number" min={0} value={maxUses} onChange={(e) => setMaxUses(e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Expiry Date (optional)</label>
            <input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input placeholder="Customer-facing description (e.g. Welcome 10% blessing discount)" value={description} onChange={(e) => setDescription(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
          <label className="flex items-center gap-2 px-3 py-2 rounded border border-[#E4D9C8] bg-[#FAF7F2] cursor-pointer">
            <input type="checkbox" checked={freeShipping} onChange={(e) => setFreeShipping(e.target.checked)} className="accent-[#7A241D]" />
            <span>Grant Free Shipping when this coupon is applied</span>
          </label>
        </div>
        <div>
          <p className="font-semibold mb-1.5">Restrict to Specific Products (leave unchecked for entire store):</p>
          <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto p-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]">
            {products.map((p) => (
              <label key={p.id} className="inline-flex items-center gap-1.5 px-2 py-1 bg-white border border-[#E4D9C8] rounded cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedProdIds.includes(p.id)}
                  onChange={(e) =>
                    setSelectedProdIds((prev) =>
                      e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id),
                    )
                  }
                  className="accent-[#7A241D]"
                />
                <span>{p.name}</span>
              </label>
            ))}
          </div>
        </div>
        <button type="submit" disabled={saving} className="px-5 py-2.5 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer">
          {saving ? 'Creating...' : 'Create Coupon'}
        </button>
      </form>

      <div className="bg-white border border-[#E4D9C8] rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-[#FAF7F2] border-b border-[#E4D9C8] text-[#6B5E52]">
              <th className="py-3 px-4">Code</th>
              <th className="py-3 px-4">Discount</th>
              <th className="py-3 px-4">Eligibility</th>
              <th className="py-3 px-4">Usage</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3ECE1]">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="py-3 px-4 font-mono-tabular font-bold text-[#1F1A16]">
                  {c.code}
                  {c.freeShipping && <span className="ml-2 text-[10px] text-[#2E6F40] font-sans">+Free Ship</span>}
                </td>
                <td className="py-3 px-4">
                  {c.discountType === 'percentage' ? `${c.amount}%` : formatINR(c.amount)} ({c.discountType})
                  {c.minSpend > 0 && <span className="block text-[11px] text-[#6B5E52]">Min: {formatINR(c.minSpend)}</span>}
                </td>
                <td className="py-3 px-4 capitalize">
                  {c.eligibility.replace(/_/g, ' ')}
                  {(c.eligibility === 'first_n_orders' || c.eligibility === 'old_customer') && ` (${c.eligibilityOrderCount})`}
                </td>
                <td className="py-3 px-4 tabular-nums">
                  {c.usedCount} / {c.maxUses === 0 ? '∞' : c.maxUses}
                </td>
                <td className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => void handleToggleCoupon(c)}
                    className={`px-2 py-1 rounded font-semibold cursor-pointer ${c.enabled ? 'bg-[#2E6F40]/15 text-[#2E6F40]' : 'bg-[#F3ECE1] text-[#6B5E52]'}`}
                  >
                    {c.enabled ? 'Active' : 'Disabled'}
                  </button>
                </td>
                <td className="py-3 px-4 text-right">
                  <button type="button" onClick={() => void handleDeleteCoupon(c.id)} className="text-[#7A241D] hover:underline cursor-pointer">
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface ShippingAndTaxTabProps {
  settings: StoreSettings;
  setSettings: (next: StoreSettings) => void;
  savingSettings: boolean;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
}

export function ShippingAndTaxTab({
  settings,
  setSettings,
  savingSettings,
  onSaveSettings,
}: ShippingAndTaxTabProps) {
  function addShippingZone() {
    const z: ShippingZone = {
      id: `zone-${Date.now().toString().slice(-5)}`,
      name: 'New Shipping Zone',
      countries: ['India'],
      states: [],
      pinPrefixes: [],
      flatRate: 99,
      freeShippingThreshold: 999,
      perKgRate: 25,
      carrierOptions: ['Shiprocket Surface', 'Shiprocket Express'],
      estimatedDays: '3–5 business days',
      enabled: true,
    };
    setSettings({...settings, shippingZones: [...settings.shippingZones, z]});
  }

  function addShippingClass() {
    const c: ShippingClassRule = {
      id: `sc-${Date.now().toString().slice(-5)}`,
      slug: `class-${settings.shippingClasses.length + 1}`,
      name: 'Fragile Sacred Idol Packing',
      surcharge: 75,
      description: 'Extra foam & wooden box protection',
    };
    setSettings({...settings, shippingClasses: [...settings.shippingClasses, c]});
  }

  function addTaxClass() {
    const t: TaxClassRule = {
      id: `tc-${Date.now().toString().slice(-5)}`,
      slug: `gst-${Date.now().toString().slice(-3)}`,
      name: 'Custom GST Slab',
      ratePercent: 5,
    };
    setSettings({
      ...settings,
      tax: {...settings.tax, classes: [...settings.tax.classes, t]},
    });
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            Shipping Zones, Classes &amp; Flexible Tax Automation
          </h1>
          <p className="text-sm text-[#6B5E52]">
            Configure region-based shipping rates, carrier options, local pickup, tax automation ON/OFF, and all 6 product/checkout tax calculation modes.
          </p>
        </div>
        <button
          type="button"
          disabled={savingSettings}
          onClick={() => void onSaveSettings(settings)}
          className="px-5 py-2.5 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
        >
          {savingSettings ? 'Saving...' : 'Save Shipping & Tax Rules'}
        </button>
      </div>

      {/* Tax Automation & 6 Modes */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-3">
          <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#9A6F26]" />
            <span>Flexible Tax Rules &amp; Automation</span>
          </h2>
          <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={settings.tax.automationEnabled}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  tax: {...settings.tax, automationEnabled: e.target.checked},
                })
              }
              className="accent-[#7A241D]"
            />
            <span>Automated Tax Calculation: {settings.tax.automationEnabled ? 'ON' : 'OFF'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <label className="block font-semibold mb-1">Default Product / Checkout Tax Mode (6 Modes)</label>
            <select
              value={settings.tax.defaultTaxMode}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  tax: {...settings.tax, defaultTaxMode: e.target.value as TaxMode},
                })
              }
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            >
              {TAX_MODE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Calculate Tax Based On</label>
            <select
              value={settings.tax.calculateBasedOn}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  tax: {
                    ...settings.tax,
                    calculateBasedOn: e.target.value as 'shipping' | 'billing' | 'shop',
                  },
                })
              }
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            >
              <option value="shipping">Customer Shipping Address</option>
              <option value="billing">Customer Billing Address</option>
              <option value="shop">Shop Base Address</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Shop Origin State</label>
            <input
              value={settings.tax.shopState}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  tax: {...settings.tax, shopState: e.target.value},
                })
              }
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-[#F3ECE1]">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#4A3F35]">Tax Classes &amp; Rates (%)</span>
            <button type="button" onClick={addTaxClass} className="text-[#7A241D] font-semibold hover:underline cursor-pointer">
              + Add Tax Class
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {settings.tax.classes.map((tc, idx) => (
              <div key={tc.id} className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] grid grid-cols-12 gap-2 items-center">
                <input
                  value={tc.name}
                  onChange={(e) => {
                    const next = [...settings.tax.classes];
                    next[idx] = {...tc, name: e.target.value};
                    setSettings({...settings, tax: {...settings.tax, classes: next}});
                  }}
                  placeholder="Tax Name"
                  className="col-span-5 px-2 py-1.5 border border-[#E4D9C8] rounded bg-white"
                />
                <input
                  value={tc.slug}
                  onChange={(e) => {
                    const next = [...settings.tax.classes];
                    next[idx] = {...tc, slug: e.target.value};
                    setSettings({...settings, tax: {...settings.tax, classes: next}});
                  }}
                  placeholder="slug"
                  className="col-span-3 px-2 py-1.5 border border-[#E4D9C8] rounded bg-white font-mono-tabular"
                />
                <input
                  type="number"
                  step="0.1"
                  value={tc.ratePercent}
                  onChange={(e) => {
                    const next = [...settings.tax.classes];
                    next[idx] = {...tc, ratePercent: Number(e.target.value || 0)};
                    setSettings({...settings, tax: {...settings.tax, classes: next}});
                  }}
                  className="col-span-3 px-2 py-1.5 border border-[#E4D9C8] rounded bg-white tabular-nums"
                />
                <button
                  type="button"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      tax: {...settings.tax, classes: settings.tax.classes.filter((_, i) => i !== idx)},
                    })
                  }
                  className="col-span-1 text-[#7A241D] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Local Pickup & Live Carrier Toggle */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-3 text-xs">
        <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
          Local Pickup &amp; Live Carrier Integration
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(settings.shiprocket.localPickupEnabled)}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  shiprocket: {...settings.shiprocket, localPickupEnabled: e.target.checked},
                })
              }
              className="accent-[#7A241D]"
            />
            <span className="font-semibold">Enable Free Temple / Store Local Pickup at Checkout</span>
          </label>
          <input
            value={settings.shiprocket.localPickupAddress || ''}
            onChange={(e) =>
              setSettings({
                ...settings,
                shiprocket: {...settings.shiprocket, localPickupAddress: e.target.value},
              })
            }
            placeholder="Local pickup warehouse / ashram address"
            className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          />
        </div>
      </div>

      {/* Shipping Zones */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2.5">
          <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
            Shipping Zones ({settings.shippingZones.length})
          </h2>
          <button type="button" onClick={addShippingZone} className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white bg-[#1F1A16] rounded cursor-pointer">
            <Plus className="w-3.5 h-3.5" />
            <span>Add Shipping Zone</span>
          </button>
        </div>

        <div className="space-y-4">
          {settings.shippingZones.map((zone, idx) => (
            <div key={zone.id} className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  value={zone.name}
                  onChange={(e) => {
                    const next = [...settings.shippingZones];
                    next[idx] = {...zone, name: e.target.value};
                    setSettings({...settings, shippingZones: next});
                  }}
                  className="font-semibold text-sm px-2.5 py-1 border border-[#E4D9C8] rounded bg-white"
                />
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={zone.enabled}
                      onChange={(e) => {
                        const next = [...settings.shippingZones];
                        next[idx] = {...zone, enabled: e.target.checked};
                        setSettings({...settings, shippingZones: next});
                      }}
                      className="accent-[#7A241D]"
                    />
                    <span>Enabled</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings({
                        ...settings,
                        shippingZones: settings.shippingZones.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-[#7A241D] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Countries (CSV or *)</label>
                  <input
                    value={zone.countries.join(', ')}
                    onChange={(e) => {
                      const next = [...settings.shippingZones];
                      next[idx] = {...zone, countries: e.target.value.split(',').map((s) => s.trim()).filter(Boolean)};
                      setSettings({...settings, shippingZones: next});
                    }}
                    className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">States (CSV)</label>
                  <input
                    value={zone.states.join(', ')}
                    onChange={(e) => {
                      const next = [...settings.shippingZones];
                      next[idx] = {...zone, states: e.target.value.split(',').map((s) => s.trim()).filter(Boolean)};
                      setSettings({...settings, shippingZones: next});
                    }}
                    placeholder="UP, MH, DL..."
                    className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">PIN Prefixes (CSV)</label>
                  <input
                    value={zone.pinPrefixes.join(', ')}
                    onChange={(e) => {
                      const next = [...settings.shippingZones];
                      next[idx] = {...zone, pinPrefixes: e.target.value.split(',').map((s) => s.trim()).filter(Boolean)};
                      setSettings({...settings, shippingZones: next});
                    }}
                    placeholder="221, 110, 400"
                    className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Estimated Delivery</label>
                  <input
                    value={zone.estimatedDays}
                    onChange={(e) => {
                      const next = [...settings.shippingZones];
                      next[idx] = {...zone, estimatedDays: e.target.value};
                      setSettings({...settings, shippingZones: next});
                    }}
                    className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Base Flat Rate (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={zone.flatRate}
                    onChange={(e) => {
                      const next = [...settings.shippingZones];
                      next[idx] = {...zone, flatRate: Number(e.target.value || 0)};
                      setSettings({...settings, shippingZones: next});
                    }}
                    className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Extra Per-Kg Rate (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={zone.perKgRate}
                    onChange={(e) => {
                      const next = [...settings.shippingZones];
                      next[idx] = {...zone, perKgRate: Number(e.target.value || 0)};
                      setSettings({...settings, shippingZones: next});
                    }}
                    className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Free Shipping Over (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={zone.freeShippingThreshold}
                    onChange={(e) => {
                      const next = [...settings.shippingZones];
                      next[idx] = {...zone, freeShippingThreshold: Number(e.target.value || 0)};
                      setSettings({...settings, shippingZones: next});
                    }}
                    className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Carriers (CSV)</label>
                  <input
                    value={zone.carrierOptions.join(', ')}
                    onChange={(e) => {
                      const next = [...settings.shippingZones];
                      next[idx] = {...zone, carrierOptions: e.target.value.split(',').map((s) => s.trim()).filter(Boolean)};
                      setSettings({...settings, shippingZones: next});
                    }}
                    className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Shipping Classes */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2.5">
          <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
            Shipping Classes ({settings.shippingClasses.length})
          </h2>
          <button type="button" onClick={addShippingClass} className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white bg-[#1F1A16] rounded cursor-pointer">
            <Plus className="w-3.5 h-3.5" />
            <span>Add Shipping Class</span>
          </button>
        </div>
        <div className="space-y-2.5">
          {settings.shippingClasses.map((sc, idx) => (
            <div key={sc.id} className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
              <input
                value={sc.name}
                onChange={(e) => {
                  const next = [...settings.shippingClasses];
                  next[idx] = {...sc, name: e.target.value};
                  setSettings({...settings, shippingClasses: next});
                }}
                placeholder="Class Name"
                className="md:col-span-3 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
              />
              <input
                value={sc.slug}
                onChange={(e) => {
                  const next = [...settings.shippingClasses];
                  next[idx] = {...sc, slug: e.target.value};
                  setSettings({...settings, shippingClasses: next});
                }}
                placeholder="slug"
                className="md:col-span-2 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white font-mono-tabular"
              />
              <input
                type="number"
                value={sc.surcharge}
                onChange={(e) => {
                  const next = [...settings.shippingClasses];
                  next[idx] = {...sc, surcharge: Number(e.target.value || 0)};
                  setSettings({...settings, shippingClasses: next});
                }}
                placeholder="Surcharge ₹"
                className="md:col-span-2 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white tabular-nums"
              />
              <input
                value={sc.description}
                onChange={(e) => {
                  const next = [...settings.shippingClasses];
                  next[idx] = {...sc, description: e.target.value};
                  setSettings({...settings, shippingClasses: next});
                }}
                placeholder="Description"
                className="md:col-span-4 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
              />
              <button
                type="button"
                onClick={() =>
                  setSettings({
                    ...settings,
                    shippingClasses: settings.shippingClasses.filter((_, i) => i !== idx),
                  })
                }
                className="md:col-span-1 text-[#7A241D] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
