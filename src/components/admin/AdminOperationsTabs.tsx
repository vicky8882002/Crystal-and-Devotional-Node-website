import {
  Check,
  Columns,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  Globe2,
  HelpCircle,
  KeyRound,
  LayoutGrid,
  List,
  Mail,
  MessageSquarePlus,
  PackageCheck,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Rows3,
  Send,
  ShieldCheck,
  Smartphone,
  Star,
  Tag,
  Trash2,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import {useEffect, useState, type ChangeEvent, type FormEvent} from 'react';
import {readFileAsTextSafe} from '../../lib/safeFileRead';
import {ALL_SMS_TRIGGER_META, type SmsTriggerKey} from '../../lib/smsProviders.ts';
import {PortalModal} from '../PortalModal.tsx';
import {
  DEFAULT_COURIER_PARTNERS,
  DEFAULT_SHIPPING_METHODS,
  DEFAULT_STOREFRONT_SHIPPING_DISPLAY,
  ORDER_STATUS_LABELS,
  TAX_MODE_OPTIONS,
  formatINR,
  getTaxModeMeta,
  type AdminRole,
  type CartItem,
  type CategoryShippingOverride,
  type Coupon,
  type CouponDiscountType,
  type CouponEligibility,
  type CourierPartnerConfig,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type Product,
  type ProductQuestion,
  type ProductReview,
  type ShippingClassRule,
  type ShippingMethodOption,
  type ShippingZone,
  type StoreSettings,
  type StorefrontShippingDisplayConfig,
  type TaxClassRule,
  type TaxMode,
} from '../../lib/storeTypes.ts';
import {validateAntiSpamPhone} from '../../lib/validationAndPricing.ts';

type OrderViewMode = 'full' | 'detail' | 'grid' | 'list' | 'compact';

const ALL_ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'on_hold',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
  'partial_refund',
  'failed',
];

function statusBadgeClasses(status: OrderStatus): string {
  switch (status) {
    case 'delivered':
      return 'bg-[#2E6F40]/15 text-[#2E6F40] border-[#2E6F40]/30';
    case 'shipped':
      return 'bg-[#1D4ED8]/10 text-[#1D4ED8] border-[#1D4ED8]/25';
    case 'on_hold':
    case 'pending':
      return 'bg-[#B45309]/12 text-[#92400E] border-[#B45309]/30';
    case 'cancelled':
    case 'failed':
      return 'bg-[#B91C1C]/10 text-[#991B1B] border-[#B91C1C]/25';
    case 'refunded':
    case 'partial_refund':
      return 'bg-[#7A241D]/12 text-[#7A241D] border-[#7A241D]/30';
    default:
      return 'bg-[#9A6F26]/12 text-[#7A241D] border-[#9A6F26]/30';
  }
}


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
  const [manOrderNumber, setManOrderNumber] = useState('');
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
  const [manShippingMethodId, setManShippingMethodId] = useState<string>(
    () => settings?.shippingMethods?.[0]?.id || DEFAULT_SHIPPING_METHODS[0]?.id || '',
  );
  const [manCustomShippingFee, setManCustomShippingFee] = useState('');
  const [manCourierId, setManCourierId] = useState('shiprocket');
  const [manAwb, setManAwb] = useState('');
  const [manNote, setManNote] = useState('');
  const [manItems, setManItems] = useState<CartItem[]>(() =>
    products[0]
      ? [{productId: products[0].id, variantId: products[0].variants[0]?.id || '', quantity: 1}]
      : [],
  );
  const [submittingManual, setSubmittingManual] = useState(false);

  // Active Order Drawer States (edit / refund / notes / shipping label preview / courier swap)
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editOrderNumber, setEditOrderNumber] = useState('');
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

  const [courierModalOrder, setCourierModalOrder] = useState<Order | null>(null);
  const [courierOrderNumber, setCourierOrderNumber] = useState('');
  const [courierCarrierId, setCourierCarrierId] = useState('shiprocket');
  const [courierCustomName, setCourierCustomName] = useState('');
  const [courierAwb, setCourierAwb] = useState('');
  const [courierTrackingUrl, setCourierTrackingUrl] = useState('');
  const [courierStatus, setCourierStatus] = useState<OrderStatus>('shipped');
  const [courierNotifyEmail, setCourierNotifyEmail] = useState(true);
  const [savingCourier, setSavingCourier] = useState(false);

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

  // View Switcher (Detail, Grid, List, Compact, Full) persisted locally
  const [orderViewMode, setOrderViewMode] = useState<OrderViewMode>(() => {
    try {
      const saved = window.localStorage.getItem('advitya_admin_order_view_mode');
      if (
        saved === 'full' ||
        saved === 'detail' ||
        saved === 'grid' ||
        saved === 'list' ||
        saved === 'compact'
      ) {
        return saved;
      }
    } catch {
      // ignore storage failure
    }
    return 'full';
  });
  const [expandedOrderIds, setExpandedOrderIds] = useState<Record<string, boolean>>({});

  // Manual Status Email + Custom Order Email Modal + UPI UTR Editor + Tracking Sync State
  const [statusEmailModalOrder, setStatusEmailModalOrder] = useState<Order | null>(null);
  const [statusEmailTarget, setStatusEmailTarget] = useState<OrderStatus>('on_hold');
  const [statusEmailNote, setStatusEmailNote] = useState('');
  const [statusEmailAlsoUpdateOrder, setStatusEmailAlsoUpdateOrder] = useState(true);
  const [sendingStatusEmail, setSendingStatusEmail] = useState(false);

  const [customEmailOrder, setCustomEmailOrder] = useState<Order | null>(null);
  const [customEmailSubject, setCustomEmailSubject] = useState('');
  const [customEmailMessage, setCustomEmailMessage] = useState('');
  const [customEmailIncludeTable, setCustomEmailIncludeTable] = useState(true);
  const [sendingCustomEmail, setSendingCustomEmail] = useState(false);

  const [statusSmsModalOrder, setStatusSmsModalOrder] = useState<Order | null>(null);
  const [statusSmsTarget, setStatusSmsTarget] = useState<SmsTriggerKey>('order_confirmation');
  const [statusSmsNote, setStatusSmsNote] = useState('');
  const [statusSmsAlsoUpdateOrder, setStatusSmsAlsoUpdateOrder] = useState(false);
  const [sendingStatusSms, setSendingStatusSms] = useState(false);

  const [customSmsOrder, setCustomSmsOrder] = useState<Order | null>(null);
  const [customSmsPhone, setCustomSmsPhone] = useState('');
  const [customSmsMessage, setCustomSmsMessage] = useState('');
  const [sendingCustomSms, setSendingCustomSms] = useState(false);

  const [editingUpiOrderId, setEditingUpiOrderId] = useState<string>('');
  const [editUpiTxnId, setEditUpiTxnId] = useState('');
  const [editUpiApp, setEditUpiApp] = useState('');
  const [editUpiEmailCustomer, setEditUpiEmailCustomer] = useState(false);

  const [bulkSyncingTracking, setBulkSyncingTracking] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem('advitya_admin_order_view_mode', orderViewMode);
    } catch {
      // ignore
    }
  }, [orderViewMode]);

  const canModifyOrders = adminRole === 'super_admin' || adminRole === 'order_fulfillment' || adminRole === 'support';
  const canRefund = adminRole === 'super_admin' || adminRole === 'order_fulfillment';

  const courierCatalog: CourierPartnerConfig[] =
    settings?.courierPartners && settings.courierPartners.length > 0
      ? settings.courierPartners
      : DEFAULT_COURIER_PARTNERS;
  const availableShippingOptions: ShippingMethodOption[] =
    settings?.shippingMethods && settings.shippingMethods.length > 0
      ? settings.shippingMethods
      : DEFAULT_SHIPPING_METHODS;

  function openCourierModal(o: Order) {
    setCourierModalOrder(o);
    setCourierOrderNumber(o.orderNumber);
    setCourierCarrierId(o.shipment?.carrierId || 'shiprocket');
    setCourierCustomName(o.shipment?.courierName || '');
    setCourierAwb(o.shipment?.awbCode || '');
    setCourierTrackingUrl(o.shipment?.trackingUrl || '');
    setCourierStatus(o.status === 'processing' ? 'shipped' : o.status);
    setCourierNotifyEmail(Boolean(o.email));
  }

  async function handleSaveCourierSwap(e: FormEvent) {
    e.preventDefault();
    if (!courierModalOrder) return;
    setSavingCourier(true);
    onError('');
    try {
      const selectedPartner = courierCatalog.find((c) => c.id === courierCarrierId);
      const res = await fetch(`/api/admin/orders/${courierModalOrder.id}/courier`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderNumber: courierOrderNumber.trim(),
          carrierId: courierCarrierId,
          courierName: courierCustomName.trim() || selectedPartner?.name || courierCarrierId,
          awbCode: courierAwb.trim(),
          trackingUrl: courierTrackingUrl.trim(),
          status: courierStatus,
          notifyCustomer: courierNotifyEmail,
        }),
      });
      const data = (await res.json()) as {order?: Order; error?: string};
      if (!res.ok || !data.order) {
        onError(data.error || 'Could not update courier assignment.');
        return;
      }
      setCourierModalOrder(null);
      await onRefresh();
      onFeedback(
        `Courier updated to ${data.order.shipment?.courierName || courierCarrierId} for ${data.order.orderNumber}.`,
      );
    } finally {
      setSavingCourier(false);
    }
  }

  function openEditModal(o: Order) {
    setEditingOrder(o);
    setEditOrderNumber(o.orderNumber);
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
    const savedScrollY = window.scrollY;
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
          orderNumber: editOrderNumber.trim(),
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
      window.requestAnimationFrame(() => {
        window.scrollTo({top: savedScrollY, behavior: 'instant'});
      });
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
      const courierPartner = courierCatalog.find((c) => c.id === manCourierId);
      const res = await fetch('/api/admin/orders/manual', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          manualOrderNumber: manOrderNumber.trim() || undefined,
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
          selectedShippingMethodId: manShippingMethodId || undefined,
          customShippingFee: manCustomShippingFee.trim() !== '' ? Number(manCustomShippingFee) : undefined,
          preferredCarrierId: manCourierId || undefined,
          preferredCourierName: courierPartner?.name || undefined,
          awbCode: manAwb.trim() || undefined,
          items: manItems,
          note: manNote,
        }),
      });
      const data = (await res.json()) as {order?: Order; error?: string};
      if (!res.ok || !data.order) {
        onError(data.error || 'Failed to place manual order.');
        return;
      }
      setManOrderNumber('');
      setManName('');
      setManPhone('');
      setManEmail('');
      setManAddress('');
      setManCity('');
      setManState('');
      setManPin('');
      setManGotra('');
      setManCoupon('');
      setManCustomShippingFee('');
      setManAwb('');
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
      const csvText = await readFileAsTextSafe(file);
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
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to read CSV file.');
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

  async function handleDuplicateOrder(order: Order) {
    setBusyId(`dup-${order.id}`);
    onError('');
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(order.id)}/duplicate`, {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {order?: Order; error?: string};
      if (!res.ok || !data.order) {
        onError(data.error || 'Could not duplicate order.');
        return;
      }
      await onRefresh();
      onFeedback(`Duplicated order ${order.orderNumber} as ${data.order.orderNumber}.`);
    } finally {
      setBusyId('');
    }
  }

  async function handleVerifyUpiPayment(
    order: Order,
    nextStatus: 'verified' | 'rejected' | 'pending_verification',
    opts?: {upiTransactionId?: string; upiAppUsed?: string; sendEmail?: boolean},
  ) {
    setBusyId(`upi-${order.id}`);
    onError('');
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(order.id)}/verify-upi`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          paymentVerificationStatus: nextStatus,
          ...(opts?.upiTransactionId !== undefined ? {upiTransactionId: opts.upiTransactionId} : {}),
          ...(opts?.upiAppUsed !== undefined ? {upiAppUsed: opts.upiAppUsed} : {}),
          ...(opts?.sendEmail ? {sendEmail: true} : {}),
        }),
      });
      const data = (await res.json()) as {order?: Order; error?: string};
      if (!res.ok || !data.order) {
        onError(data.error || 'Could not update UPI details.');
        return;
      }
      setEditingUpiOrderId('');
      await onRefresh();
      const label =
        nextStatus === 'verified'
          ? 'Verified'
          : nextStatus === 'rejected'
            ? 'Rejected'
            : 'Pending Verification (Unverified / Unrejected)';
      onFeedback(`BHIM UPI for ${order.orderNumber} updated (${label}).`);
    } finally {
      setBusyId('');
    }
  }

  async function handleSaveUpiTransactionEdit(order: Order) {
    setBusyId(`upi-${order.id}`);
    onError('');
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(order.id)}/verify-upi`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          upiTransactionId: editUpiTxnId.trim(),
          upiAppUsed: editUpiApp.trim(),
          paymentVerificationStatus: order.paymentVerificationStatus || 'pending_verification',
          sendEmail: editUpiEmailCustomer,
        }),
      });
      const data = (await res.json()) as {order?: Order; error?: string};
      if (!res.ok || !data.order) {
        onError(data.error || 'Could not save Transaction ID update.');
        return;
      }
      setEditingUpiOrderId('');
      await onRefresh();
      onFeedback(`Updated UPI Transaction ID (UTR) for ${order.orderNumber}.`);
    } finally {
      setBusyId('');
    }
  }

  async function handleSyncSingleTracking(order: Order) {
    setBusyId(`sync-${order.id}`);
    onError('');
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(order.id)}/sync-tracking`, {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {
        order?: Order;
        statusChanged?: boolean;
        emailSent?: boolean;
        summary?: string;
        error?: string;
      };
      if (!res.ok) {
        onError(data.error || 'Tracking sync failed.');
        return;
      }
      await onRefresh();
      onFeedback(
        `${order.orderNumber}: ${data.summary || 'Synced'}${data.statusChanged ? ` · Status -> ${ORDER_STATUS_LABELS[data.order?.status || order.status]}` : ''}${data.emailSent ? ' · Customer emailed automatically' : ''}`,
      );
    } finally {
      setBusyId('');
    }
  }

  async function handleSyncAllActiveCouriers() {
    setBulkSyncingTracking(true);
    onError('');
    try {
      const res = await fetch('/api/admin/orders/sync-all-tracking', {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {
        checkedCount?: number;
        updatedCount?: number;
        emailedCount?: number;
        error?: string;
      };
      if (!res.ok) {
        onError(data.error || 'Bulk courier sync failed.');
        return;
      }
      await onRefresh();
      onFeedback(
        `Courier sync finished: ${data.checkedCount || 0} active AWB shipments checked, ${data.updatedCount || 0} statuses updated, ${data.emailedCount || 0} emails sent.`,
      );
    } finally {
      setBulkSyncingTracking(false);
    }
  }

  function openStatusEmailModal(order: Order) {
    setStatusEmailModalOrder(order);
    setStatusEmailTarget(order.status);
    setStatusEmailNote('');
    setStatusEmailAlsoUpdateOrder(true);
  }

  async function handleSendStatusEmail(e: FormEvent) {
    e.preventDefault();
    if (!statusEmailModalOrder) return;
    setSendingStatusEmail(true);
    onError('');
    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(statusEmailModalOrder.id)}/send-status-email`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: statusEmailTarget,
            customNote: statusEmailNote.trim(),
            updateOrderStatus: statusEmailAlsoUpdateOrder,
          }),
        },
      );
      const data = (await res.json()) as {order?: Order; log?: {status?: string; detail?: string}; error?: string};
      if (!res.ok) {
        onError(data.error || 'Could not send status email.');
        return;
      }
      setStatusEmailModalOrder(null);
      await onRefresh();
      onFeedback(
        `Status email (${ORDER_STATUS_LABELS[statusEmailTarget]}) processed for ${statusEmailModalOrder.orderNumber}: ${data.log?.status || 'ok'}`,
      );
    } finally {
      setSendingStatusEmail(false);
    }
  }

  function openCustomEmailModal(order: Order) {
    setCustomEmailOrder(order);
    setCustomEmailSubject(
      `Regarding Your Order ${order.orderNumber} — ${settings?.websiteName || 'Advitya Sanatani Store'}`,
    );
    setCustomEmailMessage(
      `Namaste ${order.customerName},\n\nWe are reaching out regarding your order ${order.orderNumber}. Please find your item summary below.\n\n`,
    );
    setCustomEmailIncludeTable(true);
  }

  async function handleSendCustomOrderEmail(e: FormEvent) {
    e.preventDefault();
    if (!customEmailOrder) return;
    setSendingCustomEmail(true);
    onError('');
    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(customEmailOrder.id)}/send-custom-email`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            subject: customEmailSubject.trim(),
            message: customEmailMessage.trim(),
            includeProductTable: customEmailIncludeTable,
          }),
        },
      );
      const data = (await res.json()) as {log?: {status?: string; detail?: string}; error?: string};
      if (!res.ok) {
        onError(data.error || 'Could not send custom email.');
        return;
      }
      setCustomEmailOrder(null);
      await onRefresh();
      onFeedback(`Custom email dispatched to ${customEmailOrder.email} (${data.log?.status || 'ok'}).`);
    } finally {
      setSendingCustomEmail(false);
    }
  }

  function openStatusSmsModal(order: Order) {
    setStatusSmsModalOrder(order);
    setStatusSmsTarget(order.status);
    setStatusSmsNote('');
    setStatusSmsAlsoUpdateOrder(false);
  }

  async function handleSendStatusSms(e: FormEvent) {
    e.preventDefault();
    if (!statusSmsModalOrder) return;
    setSendingStatusSms(true);
    onError('');
    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(statusSmsModalOrder.id)}/send-status-sms`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            triggerKey: statusSmsTarget,
            customNote: statusSmsNote.trim(),
            updateOrderStatus: statusSmsAlsoUpdateOrder,
          }),
        },
      );
      const data = (await res.json()) as {log?: {status?: string; detail?: string}; error?: string};
      if (!res.ok) {
        onError(data.error || 'Could not send status SMS.');
        return;
      }
      setStatusSmsModalOrder(null);
      await onRefresh();
      onFeedback(
        `Status SMS (${statusSmsTarget}) processed for ${statusSmsModalOrder.orderNumber}: ${data.log?.status || 'ok'}`,
      );
    } finally {
      setSendingStatusSms(false);
    }
  }

  function openCustomSmsModal(order: Order) {
    setCustomSmsOrder(order);
    setCustomSmsPhone(order.phone || '');
    setCustomSmsMessage(
      `Namaste ${order.customerName}, update on your order ${order.orderNumber} from ${settings?.websiteName || 'Advitya Sanatani Store'}: `,
    );
  }

  async function handleSendCustomOrderSms(e: FormEvent) {
    e.preventDefault();
    if (!customSmsOrder) return;
    setSendingCustomSms(true);
    onError('');
    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(customSmsOrder.id)}/send-custom-sms`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            phone: customSmsPhone.trim(),
            message: customSmsMessage.trim(),
          }),
        },
      );
      const data = (await res.json()) as {log?: {status?: string; detail?: string}; error?: string};
      if (!res.ok) {
        onError(data.error || 'Could not send custom SMS.');
        return;
      }
      setCustomSmsOrder(null);
      await onRefresh();
      onFeedback(`Custom SMS processed for ${customSmsPhone} (${data.log?.status || 'ok'}).`);
    } finally {
      setSendingCustomSms(false);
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
      (o.upiTransactionId || '').toLowerCase().includes(q) ||
      (o.shipment?.awbCode || '').toLowerCase().includes(q) ||
      o.pinCode.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            Orders, Bookings &amp; Multi-Courier Dispatch
          </h1>
          <p className="text-sm text-[#6B5E52]">
            Manage bookings across 5 view layouts, send status/custom table emails, sync live courier tracking, reverse or edit BHIM UPI UTRs, and track complete audit logs.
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
              <span>{showManualForm ? 'Close Manual Order' : '+ Manual Order / Booking'}</span>
            </button>
          )}
          {canModifyOrders && (
            <button
              type="button"
              disabled={bulkSyncingTracking}
              onClick={() => void handleSyncAllActiveCouriers()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#1F1A16] hover:bg-[#342B24] rounded-md cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${bulkSyncingTracking ? 'animate-spin' : ''}`} />
              <span>{bulkSyncingTracking ? 'Syncing Couriers...' : 'Sync All Couriers API'}</span>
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

      {/* Filter & 5-Mode View Bar */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-4 flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order #, customer, email, phone, AWB, UTR, PIN..."
          className="flex-1 min-w-[220px] px-3 py-2 text-xs border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
          className="px-3 py-2 text-xs font-semibold border border-[#E4D9C8] rounded-md bg-[#FAF7F2]"
        >
          <option value="all">All Statuses ({orders.length})</option>
          {ALL_ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS_LABELS[st]} ({orders.filter((o) => o.status === st).length})
            </option>
          ))}
        </select>
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8]">
          {(
            [
              {id: 'full', label: 'Full', icon: Rows3},
              {id: 'detail', label: 'Detail', icon: Columns},
              {id: 'grid', label: 'Grid', icon: LayoutGrid},
              {id: 'list', label: 'List', icon: List},
              {id: 'compact', label: 'Compact', icon: FileText},
            ] as const
          ).map((vm) => {
            const Icon = vm.icon;
            const active = orderViewMode === vm.id;
            return (
              <button
                key={vm.id}
                type="button"
                onClick={() => setOrderViewMode(vm.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded cursor-pointer ${
                  active
                    ? 'bg-[#7A241D] text-white'
                    : 'text-[#4A3F35] hover:bg-[#EFE7DA]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{vm.label}</span>
              </button>
            );
          })}
        </div>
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
            <input placeholder="Manual Order ID (optional e.g. WH-105)" value={manOrderNumber} onChange={(e) => setManOrderNumber(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular" />
            <input required placeholder="Devotee Full Name *" value={manName} onChange={(e) => setManName(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            <input required placeholder="Phone (+91 or country) *" value={manPhone} onChange={(e) => setManPhone(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            <input type="email" placeholder="Customer Email (optional)" value={manEmail} onChange={(e) => setManEmail(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            <input placeholder="Order Comment / Specific Requirement" value={manGotra} onChange={(e) => setManGotra(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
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
            <select value={manShippingMethodId} onChange={(e) => setManShippingMethodId(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]">
              <option value="">Auto-Match Shipping Zone</option>
              {availableShippingOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({formatINR(m.price)})
                </option>
              ))}
            </select>
            <input type="number" min={0} placeholder="Custom Shipping Fee ₹ (opt)" value={manCustomShippingFee} onChange={(e) => setManCustomShippingFee(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
            <select value={manCourierId} onChange={(e) => setManCourierId(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]">
              {courierCatalog.map((c) => (
                <option key={c.id} value={c.id}>
                  Courier: {c.name} ({c.region.toUpperCase()})
                </option>
              ))}
            </select>
            <input placeholder="Initial AWB / Tracking # (opt)" value={manAwb} onChange={(e) => setManAwb(e.target.value)} className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular" />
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

      {/* Orders View Switcher Rendering (Full / Detail / Grid / List / Compact) */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-[#E4D9C8] rounded-xl p-12 text-center">
          <p className="font-display text-2xl text-[#1F1A16] mb-1">No matching orders</p>
          <p className="text-sm text-[#6B5E52]">
            Use &ldquo;+ Manual Order&rdquo;, CSV Import, or storefront checkout to create orders.
          </p>
        </div>
      ) : orderViewMode === 'list' ? (
        <div className="bg-white border border-[#E4D9C8] rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[920px]">
            <thead>
              <tr className="bg-[#FAF7F2] border-b border-[#E4D9C8] text-[11px] uppercase tracking-wider text-[#6B5E52]">
                <th className="py-3 px-4">Order # &amp; Date</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Items &amp; Total</th>
                <th className="py-3 px-3">Payment / UPI</th>
                <th className="py-3 px-3">Courier &amp; AWB</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => (
                <tr key={order.id} className="border-b border-[#F3ECE1] hover:bg-[#FAF7F2]/70">
                  <td className="py-3 px-4 align-top">
                    <div className="font-mono-tabular font-bold text-[#1F1A16]">{order.orderNumber}</div>
                    <div className="text-[11px] text-[#6B5E52]">{new Date(order.createdAt).toLocaleDateString()}</div>
                  </td>
                  <td className="py-3 px-3 align-top">
                    <div className="font-semibold text-[#1F1A16]">{order.customerName}</div>
                    <div className="text-[11px] text-[#6B5E52]">{order.phone}</div>
                    {order.email && <div className="text-[11px] text-[#6B5E52] truncate max-w-[180px]">{order.email}</div>}
                  </td>
                  <td className="py-3 px-3 align-top">
                    <div className="font-bold tabular-nums text-[#1F1A16]">{formatINR(order.totalAmount)}</div>
                    <div className="text-[11px] text-[#6B5E52]">{order.items.length} item(s)</div>
                  </td>
                  <td className="py-3 px-3 align-top">
                    <div>{order.paymentGatewayName || order.paymentMethod.toUpperCase()}</div>
                    {(order.upiTransactionId || order.paymentGatewayId === 'upi_direct') && (
                      <div className="text-[10px] font-mono-tabular mt-0.5 text-[#7A241D]">
                        UTR: {order.upiTransactionId || 'Pending'} ({order.paymentVerificationStatus || 'pending'})
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 align-top">
                    {order.shipment ? (
                      <div>
                        <div className="font-semibold">{order.shipment.courierName}</div>
                        <div className="text-[10px] font-mono-tabular text-[#6B5E52]">{order.shipment.awbCode}</div>
                      </div>
                    ) : (
                      <span className="text-[#8C7E70]">Not assigned</span>
                    )}
                  </td>
                  <td className="py-3 px-3 align-top">
                    <select
                      value={order.status}
                      onChange={(e) => void onOrderStatusChange(order.id, e.target.value as OrderStatus)}
                      className={`px-2 py-1 text-[11px] font-semibold border rounded ${statusBadgeClasses(order.status)}`}
                    >
                      {ALL_ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {ORDER_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 align-top text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1">
                      {order.email && canModifyOrders && (
                        <>
                          <button type="button" onClick={() => openStatusEmailModal(order)} className="px-2 py-1 text-[11px] font-semibold border border-[#E4D9C8] bg-white rounded cursor-pointer" title="Send Status Email">
                            Status Mail
                          </button>
                          <button type="button" onClick={() => openCustomEmailModal(order)} className="px-2 py-1 text-[11px] font-semibold border border-[#E4D9C8] bg-white rounded cursor-pointer" title="Send Custom Email">
                            Custom Mail
                          </button>
                        </>
                      )}
                      {order.phone && canModifyOrders && (
                        <>
                          <button type="button" onClick={() => openStatusSmsModal(order)} className="px-2 py-1 text-[11px] font-semibold border border-[#B6E0BA] bg-[#EDF7EE] text-[#1D5E2A] rounded cursor-pointer" title="Send Status SMS">
                            SMS
                          </button>
                          <button type="button" onClick={() => openCustomSmsModal(order)} className="px-2 py-1 text-[11px] font-semibold border border-[#E4D9C8] bg-white rounded cursor-pointer" title="Send Custom SMS">
                            Custom SMS
                          </button>
                        </>
                      )}
                      {order.shipment && canModifyOrders && (
                        <button
                          type="button"
                          disabled={busyId === `sync-${order.id}`}
                          onClick={() => void handleSyncSingleTracking(order)}
                          className="px-2 py-1 text-[11px] font-semibold border border-[#E4D9C8] bg-[#FAF7F2] rounded cursor-pointer"
                        >
                          {busyId === `sync-${order.id}` ? 'Sync...' : 'Sync API'}
                        </button>
                      )}
                      {canModifyOrders && (
                        <>
                          <button type="button" onClick={() => openEditModal(order)} className="px-2 py-1 text-[11px] font-semibold border border-[#E4D9C8] bg-white rounded cursor-pointer">
                            Edit
                          </button>
                          <button type="button" onClick={() => setNotesOrder(order)} className="px-2 py-1 text-[11px] font-semibold border border-[#E4D9C8] bg-white rounded cursor-pointer">
                            Notes ({order.notes?.length || 0})
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : orderViewMode === 'compact' ? (
        <div className="space-y-2">
          {filteredOrders.map((order) => {
            const isExpanded = Boolean(expandedOrderIds[order.id]);
            return (
              <div key={order.id} className="bg-white border border-[#E4D9C8] rounded-lg px-4 py-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedOrderIds((prev) => ({...prev, [order.id]: !prev[order.id]}))}
                      className="font-mono-tabular font-bold text-[#7A241D] hover:underline cursor-pointer"
                    >
                      {isExpanded ? '▾' : '▸'} {order.orderNumber}
                    </button>
                    <span className="font-semibold text-[#1F1A16]">{order.customerName}</span>
                    <span className="text-[#6B5E52]">{order.city}</span>
                    <span className={`px-2 py-0.5 text-[10px] font-semibold border rounded ${statusBadgeClasses(order.status)}`}>
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                    {order.shipment?.awbCode && (
                      <span className="font-mono-tabular text-[11px] text-[#6B5E52]">AWB: {order.shipment.awbCode}</span>
                    )}
                    <span className="font-bold tabular-nums text-[#1F1A16]">{formatINR(order.totalAmount)}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {order.email && canModifyOrders && (
                      <button type="button" onClick={() => openStatusEmailModal(order)} className="px-2 py-1 text-[11px] font-semibold border border-[#E4D9C8] rounded bg-[#FAF7F2] cursor-pointer">
                        Send Email
                      </button>
                    )}
                    {order.phone && canModifyOrders && (
                      <button type="button" onClick={() => openStatusSmsModal(order)} className="px-2 py-1 text-[11px] font-semibold border border-[#B6E0BA] text-[#1D5E2A] rounded bg-[#EDF7EE] cursor-pointer">
                        Send SMS
                      </button>
                    )}
                    {order.shipment && canModifyOrders && (
                      <button type="button" disabled={busyId === `sync-${order.id}`} onClick={() => void handleSyncSingleTracking(order)} className="px-2 py-1 text-[11px] font-semibold border border-[#E4D9C8] rounded bg-white cursor-pointer">
                        Sync
                      </button>
                    )}
                    <button type="button" onClick={() => setNotesOrder(order)} className="px-2 py-1 text-[11px] font-semibold border border-[#E4D9C8] rounded bg-white cursor-pointer">
                      Notes ({order.notes?.length || 0})
                    </button>
                    <select
                      value={order.status}
                      onChange={(e) => void onOrderStatusChange(order.id, e.target.value as OrderStatus)}
                      className="px-2 py-1 text-[11px] font-semibold border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    >
                      {ALL_ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {ORDER_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {isExpanded && (
                  <div className="mt-2.5 pt-2.5 border-t border-[#F3ECE1] grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px] text-[#4A3F35]">
                    <div>
                      <strong>Address:</strong> {order.address}, {order.city} {order.pinCode} · {order.phone} {order.email ? `· ${order.email}` : ''}
                    </div>
                    <div>
                      <strong>Items:</strong> {order.items.map((it) => `${it.productName} ×${it.quantity}`).join(', ')}
                    </div>
                    <div className="flex flex-wrap gap-1.5 justify-end items-start">
                      {canModifyOrders && (
                        <>
                          <button type="button" onClick={() => openEditModal(order)} className="px-2 py-1 border border-[#E4D9C8] rounded bg-white cursor-pointer">Edit</button>
                          <button type="button" onClick={() => openCustomEmailModal(order)} className="px-2 py-1 border border-[#E4D9C8] rounded bg-white cursor-pointer">Custom Mail</button>
                          {order.phone && (
                            <button type="button" onClick={() => openCustomSmsModal(order)} className="px-2 py-1 border border-[#E4D9C8] rounded bg-white cursor-pointer">Custom SMS</button>
                          )}
                          <button type="button" onClick={() => openCourierModal(order)} className="px-2 py-1 border border-[#E4D9C8] rounded bg-white cursor-pointer">Courier</button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className={
            orderViewMode === 'grid'
              ? 'grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4'
              : 'space-y-4'
          }
        >
          {filteredOrders.map((order) => {
            const isGrid = orderViewMode === 'grid';
            const isDetail = orderViewMode === 'detail';
            return (
              <div
                key={order.id}
                className={`bg-white border border-[#E4D9C8] rounded-xl ${isGrid ? 'p-4' : 'p-5 sm:p-6'} space-y-4`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F3ECE1]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tabular text-sm font-bold text-[#1F1A16]">
                      {order.orderNumber}
                    </span>
                    <span className="text-sm font-semibold text-[#1F1A16]">{order.customerName}</span>
                    <span className={`text-[11px] px-2 py-0.5 rounded border font-semibold ${statusBadgeClasses(order.status)}`}>
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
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

                  <div className="flex flex-wrap items-center gap-1.5">
                    {!isGrid && (
                      <>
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
                          <span>Label</span>
                        </button>
                      </>
                    )}

                    {canModifyOrders && (
                      <>
                        {order.email && (
                          <>
                            <button
                              type="button"
                              onClick={() => openStatusEmailModal(order)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#9A6F26]/50 text-[#7A241D] bg-[#FFF8EB] hover:bg-[#F8EDCC] rounded cursor-pointer"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              <span>Send Status Email</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openCustomEmailModal(order)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#E4D9C8] bg-white hover:border-[#1F1A16] rounded cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5 text-[#1D4ED8]" />
                              <span>Custom Email</span>
                            </button>
                          </>
                        )}
                        {order.phone && (
                          <>
                            <button
                              type="button"
                              onClick={() => openStatusSmsModal(order)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#B6E0BA] text-[#1D5E2A] bg-[#EDF7EE] hover:bg-[#DEF2E0] rounded cursor-pointer"
                            >
                              <Smartphone className="w-3.5 h-3.5" />
                              <span>Send SMS</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openCustomSmsModal(order)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#E4D9C8] bg-white hover:border-[#1F1A16] rounded cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5 text-[#1D5E2A]" />
                              <span>Custom SMS</span>
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => openEditModal(order)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#E4D9C8] bg-white hover:border-[#1F1A16] rounded cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setNotesOrder(order)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#E4D9C8] bg-white hover:border-[#1F1A16] rounded cursor-pointer"
                        >
                          <MessageSquarePlus className="w-3.5 h-3.5" />
                          <span>Notes Log ({order.notes?.length || 0})</span>
                        </button>

                        {!isGrid && (
                          <button
                            type="button"
                            disabled={busyId === `dup-${order.id}`}
                            onClick={() => void handleDuplicateOrder(order)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#E4D9C8] bg-white hover:border-[#1F1A16] rounded cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Duplicate</span>
                          </button>
                        )}
                      </>
                    )}

                    {canRefund && (order.refundedAmount || 0) < order.totalAmount && !isGrid && (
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

                    {order.email && !isGrid && (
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
                              ? 'Resend Review Mail'
                              : 'Review Mail'}
                        </span>
                      </button>
                    )}

                    {!order.shipment && !isGrid && (
                      <button
                        type="button"
                        disabled={dispatchingOrderId === order.id}
                        onClick={() => void onDispatchShiprocket(order.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#1F1A16] hover:bg-[#342B24] rounded cursor-pointer"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>{dispatchingOrderId === order.id ? 'Scheduling...' : 'Auto Shiprocket'}</span>
                      </button>
                    )}

                    {canModifyOrders && (
                      <button
                        type="button"
                        onClick={() => openCourierModal(order)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold border border-[#9A6F26] text-[#7A241D] bg-[#F8F2E6] hover:bg-[#EFE2CB] rounded cursor-pointer"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>
                          {order.shipment
                            ? `${order.shipment.courierName}${order.shipment.awbCode ? ` (${order.shipment.awbCode})` : ''} · Swap`
                            : 'Assign Courier'}
                        </span>
                      </button>
                    )}

                    {order.shipment && canModifyOrders && (
                      <button
                        type="button"
                        disabled={busyId === `sync-${order.id}`}
                        onClick={() => void handleSyncSingleTracking(order)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#2E6F40]/40 text-[#2E6F40] bg-[#2E6F40]/5 hover:bg-[#2E6F40]/15 rounded cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${busyId === `sync-${order.id}` ? 'animate-spin' : ''}`} />
                        <span>{busyId === `sync-${order.id}` ? 'Syncing...' : 'Sync Courier'}</span>
                      </button>
                    )}

                    <select
                      value={order.status}
                      onChange={(e) => void onOrderStatusChange(order.id, e.target.value as OrderStatus)}
                      className="px-2.5 py-1.5 text-xs font-semibold border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                    >
                      {ALL_ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {ORDER_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className={`grid grid-cols-1 ${isGrid ? '' : 'md:grid-cols-2'} gap-4 text-xs text-[#4A3F35]`}>
                  <div>
                    <p className="text-[#8C7E70] mb-1">Delivery Address &amp; Timestamp</p>
                    <p>
                      {order.address}, {order.city}
                      {order.state ? `, ${order.state}` : ''} ({order.country || 'India'}) — {order.pinCode}
                    </p>
                    <p className="mt-1 text-[#6B5E52]">
                      Phone: {order.phone} {order.email ? `· ${order.email}` : ''}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#8C7E70]">
                      Created: {new Date(order.createdAt).toLocaleString()}
                      {order.updatedAt ? ` · Updated: ${new Date(order.updatedAt).toLocaleString()}` : ''}
                    </p>
                    {order.gotraNote && (
                      <p className="mt-1 text-[#7A241D]">
                        <strong>Order Comment / Requirement:</strong> {order.gotraNote}
                      </p>
                    )}

                    {/* BHIM UPI Verification, Reversal (Unverify / Reject / Unreject) & UTR Transaction Editor */}
                    {(order.upiTransactionId || order.upiAppUsed || order.paymentGatewayId === 'upi_direct') && (
                      <div className="mt-2 p-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-[#1F1A16] flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#7A241D]" />
                            BHIM UPI:{' '}
                            <span
                              className={
                                order.paymentVerificationStatus === 'verified'
                                  ? 'text-[#2E6F40]'
                                  : order.paymentVerificationStatus === 'rejected'
                                    ? 'text-[#B91C1C]'
                                    : 'text-[#9A6F26]'
                              }
                            >
                              {order.paymentVerificationStatus === 'verified'
                                ? 'Verified'
                                : order.paymentVerificationStatus === 'rejected'
                                  ? 'Rejected'
                                  : 'Pending Verification (Within 24h)'}
                            </span>
                          </span>
                          {canModifyOrders && (
                            <div className="flex flex-wrap items-center gap-1">
                              {order.paymentVerificationStatus !== 'verified' && (
                                <button
                                  type="button"
                                  disabled={busyId === `upi-${order.id}`}
                                  onClick={() => void handleVerifyUpiPayment(order, 'verified', {sendEmail: Boolean(order.email)})}
                                  className="px-2 py-1 text-[11px] font-semibold text-white bg-[#2E6F40] rounded cursor-pointer"
                                >
                                  Verify UPI
                                </button>
                              )}
                              {order.paymentVerificationStatus === 'verified' && (
                                <button
                                  type="button"
                                  disabled={busyId === `upi-${order.id}`}
                                  onClick={() => void handleVerifyUpiPayment(order, 'pending_verification')}
                                  className="px-2 py-1 text-[11px] font-semibold text-[#92400E] bg-[#FFF8EB] border border-[#DFC48C] rounded cursor-pointer"
                                >
                                  Unverify UPI
                                </button>
                              )}
                              {order.paymentVerificationStatus !== 'rejected' && (
                                <button
                                  type="button"
                                  disabled={busyId === `upi-${order.id}`}
                                  onClick={() => void handleVerifyUpiPayment(order, 'rejected', {sendEmail: Boolean(order.email)})}
                                  className="px-2 py-1 text-[11px] font-semibold text-[#B91C1C] bg-white border border-[#E4D9C8] rounded cursor-pointer"
                                >
                                  Reject UPI
                                </button>
                              )}
                              {order.paymentVerificationStatus === 'rejected' && (
                                <button
                                  type="button"
                                  disabled={busyId === `upi-${order.id}`}
                                  onClick={() => void handleVerifyUpiPayment(order, 'pending_verification')}
                                  className="px-2 py-1 text-[11px] font-semibold text-[#1D4ED8] bg-white border border-[#E4D9C8] rounded cursor-pointer"
                                >
                                  Unreject UPI
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  if (editingUpiOrderId === order.id) {
                                    setEditingUpiOrderId('');
                                  } else {
                                    setEditingUpiOrderId(order.id);
                                    setEditUpiTxnId(order.upiTransactionId || '');
                                    setEditUpiApp(order.upiAppUsed || 'BHIM UPI');
                                    setEditUpiEmailCustomer(false);
                                  }
                                }}
                                className="px-2 py-1 text-[11px] font-semibold text-[#1F1A16] bg-white border border-[#E4D9C8] rounded cursor-pointer"
                              >
                                {editingUpiOrderId === order.id ? 'Close UTR Edit' : 'Edit UTR / Txn ID'}
                              </button>
                            </div>
                          )}
                        </div>
                        <p className="text-[11px] text-[#4A3F35]">
                          {order.upiAppUsed ? `App: ${order.upiAppUsed} · ` : ''}
                          UTR / Txn ID:{' '}
                          <span className="font-mono-tabular font-semibold">
                            {order.upiTransactionId || 'Not submitted'}
                          </span>
                        </p>
                        {editingUpiOrderId === order.id && (
                          <div className="pt-2 border-t border-[#E4D9C8] space-y-2">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                value={editUpiTxnId}
                                onChange={(e) => setEditUpiTxnId(e.target.value)}
                                placeholder="Correct UTR / Transaction ID"
                                className="px-2.5 py-1.5 text-[11px] font-mono-tabular border border-[#CDBEAA] rounded bg-white"
                              />
                              <input
                                value={editUpiApp}
                                onChange={(e) => setEditUpiApp(e.target.value)}
                                placeholder="UPI App (GPay, PhonePe, Paytm...)"
                                className="px-2.5 py-1.5 text-[11px] border border-[#CDBEAA] rounded bg-white"
                              />
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {order.email ? (
                                <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={editUpiEmailCustomer}
                                    onChange={(e) => setEditUpiEmailCustomer(e.target.checked)}
                                    className="accent-[#7A241D]"
                                  />
                                  <span>Email UPI update if verified/rejected</span>
                                </label>
                              ) : (
                                <span />
                              )}
                              <button
                                type="button"
                                disabled={busyId === `upi-${order.id}`}
                                onClick={() => void handleSaveUpiTransactionEdit(order)}
                                className="px-3 py-1 text-[11px] font-semibold text-white bg-[#1F1A16] rounded cursor-pointer"
                              >
                                Save UTR Change
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {order.shipment && (
                      <div className="mt-2 p-2 rounded bg-[#FAF7F2] border border-[#E4D9C8] text-[11px] space-y-0.5">
                        <div className="font-semibold text-[#1F1A16]">
                          Courier: {order.shipment.courierName} · AWB:{' '}
                          <span className="font-mono-tabular">{order.shipment.awbCode}</span>
                        </div>
                        {order.shipment.lastSyncSummary && (
                          <div className="text-[#6B5E52]">
                            Last Sync: {order.shipment.lastSyncSummary}
                            {order.shipment.lastSyncedAt
                              ? ` (${new Date(order.shipment.lastSyncedAt).toLocaleString()})`
                              : ''}
                          </div>
                        )}
                      </div>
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

                    {(isDetail || !isGrid) && (order.notes || []).length > 0 && (
                      <div className="mt-3 p-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-1 text-[11px]">
                        <div className="flex items-center justify-between font-semibold text-[#1F1A16]">
                          <span>Recent Audit Log ({order.notes!.length})</span>
                          <button
                            type="button"
                            onClick={() => setNotesOrder(order)}
                            className="text-[#7A241D] hover:underline cursor-pointer"
                          >
                            View Full Log
                          </button>
                        </div>
                        {order.notes!.slice(0, 2).map((n) => (
                          <div key={n.id} className="text-[#4A3F35]">
                            <span className="text-[#8C7E70] font-mono-tabular">
                              [{new Date(n.createdAt).toLocaleString()}]
                            </span>{' '}
                            <strong>{n.author}:</strong> {n.message}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Manual Status Email Modal */}
      {statusEmailModalOrder && (
        <PortalModal
          onClose={() => setStatusEmailModalOrder(null)}
          ariaLabel={`Send Status Email ${statusEmailModalOrder.orderNumber}`}
        >
          <form onSubmit={handleSendStatusEmail} className="bg-white border border-[#E4D9C8] rounded-xl shadow-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 space-y-4">
            <div className="sticky top-0 z-10 -mx-6 -mt-6 px-6 pt-5 pb-3 bg-white flex items-center justify-between gap-3 border-b border-[#F3ECE1]">
              <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                Send Status Email — {statusEmailModalOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setStatusEmailModalOrder(null)}
                aria-label="Close"
                className="p-1.5 rounded-md border border-[#E4D9C8] text-[#1F1A16] hover:bg-[#FAF7F2] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#6B5E52]">
              Sends the formatted Product Table email (with embedded product thumbnails, never linked to the website) + your custom Email Header &amp; Footer to <strong>{statusEmailModalOrder.email}</strong>.
            </p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Email Status Template *</label>
                <select
                  value={statusEmailTarget}
                  onChange={(e) => setStatusEmailTarget(e.target.value as OrderStatus)}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                >
                  {ALL_ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {ORDER_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={statusEmailAlsoUpdateOrder}
                  onChange={(e) => setStatusEmailAlsoUpdateOrder(e.target.checked)}
                  className="accent-[#7A241D]"
                />
                <span>Also update order status to &ldquo;{ORDER_STATUS_LABELS[statusEmailTarget]}&rdquo;</span>
              </label>
              <div>
                <label className="block font-semibold mb-1">Optional Note Inside Email</label>
                <textarea
                  rows={3}
                  value={statusEmailNote}
                  onChange={(e) => setStatusEmailNote(e.target.value)}
                  placeholder="Optional message (e.g. reason for hold, refund UTR, or courier pickup timing)..."
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setStatusEmailModalOrder(null)} className="px-4 py-2 text-xs font-semibold border border-[#CDBEAA] rounded cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={sendingStatusEmail} className="px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] rounded cursor-pointer">
                {sendingStatusEmail ? 'Sending...' : 'Send Status Email'}
              </button>
            </div>
          </form>
        </PortalModal>
      )}

      {/* Custom Order Email Modal */}
      {customEmailOrder && (
        <PortalModal
          onClose={() => setCustomEmailOrder(null)}
          ariaLabel={`Send Custom Email ${customEmailOrder.orderNumber}`}
        >
          <form onSubmit={handleSendCustomOrderEmail} className="bg-white border border-[#E4D9C8] rounded-xl shadow-2xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-6 space-y-4">
            <div className="sticky top-0 z-10 -mx-6 -mt-6 px-6 pt-5 pb-3 bg-white flex items-center justify-between gap-3 border-b border-[#F3ECE1]">
              <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                Send Custom Email — {customEmailOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setCustomEmailOrder(null)}
                aria-label="Close"
                className="p-1.5 rounded-md border border-[#E4D9C8] text-[#1F1A16] hover:bg-[#FAF7F2] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#6B5E52]">
              Recipient: <strong>{customEmailOrder.email}</strong> (automatically logged in Order Notes)
            </p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Subject *</label>
                <input
                  required
                  value={customEmailSubject}
                  onChange={(e) => setCustomEmailSubject(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Message *</label>
                <textarea
                  required
                  rows={5}
                  value={customEmailMessage}
                  onChange={(e) => setCustomEmailMessage(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={customEmailIncludeTable}
                  onChange={(e) => setCustomEmailIncludeTable(e.target.checked)}
                  className="accent-[#7A241D]"
                />
                <span>Include itemized product table with embedded thumbnails</span>
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCustomEmailOrder(null)} className="px-4 py-2 text-xs font-semibold border border-[#CDBEAA] rounded cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={sendingCustomEmail} className="px-4 py-2 text-xs font-semibold text-white bg-[#1F1A16] rounded cursor-pointer">
                {sendingCustomEmail ? 'Sending...' : 'Send Custom Email'}
              </button>
            </div>
          </form>
        </PortalModal>
      )}

      {/* Manual Status SMS Modal */}
      {statusSmsModalOrder && (
        <PortalModal
          onClose={() => setStatusSmsModalOrder(null)}
          ariaLabel={`Send Status SMS ${statusSmsModalOrder.orderNumber}`}
        >
          <form onSubmit={handleSendStatusSms} className="bg-white border border-[#E4D9C8] rounded-xl shadow-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 space-y-4">
            <div className="sticky top-0 z-10 -mx-6 -mt-6 px-6 pt-5 pb-3 bg-white flex items-center justify-between gap-3 border-b border-[#F3ECE1]">
              <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                Send Order SMS — {statusSmsModalOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setStatusSmsModalOrder(null)}
                aria-label="Close"
                className="p-1.5 rounded-md border border-[#E4D9C8] text-[#1F1A16] hover:bg-[#FAF7F2] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#6B5E52]">
              Sends the selected SMS template to <strong>{statusSmsModalOrder.phone}</strong> using your active gateway in <strong>Admin → SMS Providers</strong>.
            </p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">SMS Template Event *</label>
                <select
                  value={statusSmsTarget}
                  onChange={(e) => setStatusSmsTarget(e.target.value as SmsTriggerKey)}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                >
                  {ALL_SMS_TRIGGER_META.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={statusSmsAlsoUpdateOrder}
                  onChange={(e) => setStatusSmsAlsoUpdateOrder(e.target.checked)}
                  className="accent-[#1D5E2A]"
                />
                <span>Also update order status if event matches a status</span>
              </label>
              <div>
                <label className="block font-semibold mb-1">Optional Note (fills &#123;&#123;customNote&#125;&#125;)</label>
                <textarea
                  rows={2}
                  value={statusSmsNote}
                  onChange={(e) => setStatusSmsNote(e.target.value)}
                  placeholder="Optional short note..."
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setStatusSmsModalOrder(null)} className="px-4 py-2 text-xs font-semibold border border-[#CDBEAA] rounded cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={sendingStatusSms} className="px-4 py-2 text-xs font-semibold text-white bg-[#1D5E2A] rounded cursor-pointer">
                {sendingStatusSms ? 'Sending...' : 'Send SMS'}
              </button>
            </div>
          </form>
        </PortalModal>
      )}

      {/* Custom Order SMS Modal */}
      {customSmsOrder && (
        <PortalModal
          onClose={() => setCustomSmsOrder(null)}
          ariaLabel={`Send Custom SMS ${customSmsOrder.orderNumber}`}
        >
          <form onSubmit={handleSendCustomOrderSms} className="bg-white border border-[#E4D9C8] rounded-xl shadow-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 space-y-4">
            <div className="sticky top-0 z-10 -mx-6 -mt-6 px-6 pt-5 pb-3 bg-white flex items-center justify-between gap-3 border-b border-[#F3ECE1]">
              <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                Send Custom SMS — {customSmsOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setCustomSmsOrder(null)}
                aria-label="Close"
                className="p-1.5 rounded-md border border-[#E4D9C8] text-[#1F1A16] hover:bg-[#FAF7F2] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Recipient Phone *</label>
                <input
                  required
                  value={customSmsPhone}
                  onChange={(e) => setCustomSmsPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold">SMS Message *</label>
                  <span className="text-[11px] text-[#6B5E52]">{customSmsMessage.length}/480</span>
                </div>
                <textarea
                  required
                  maxLength={480}
                  rows={4}
                  value={customSmsMessage}
                  onChange={(e) => setCustomSmsMessage(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCustomSmsOrder(null)} className="px-4 py-2 text-xs font-semibold border border-[#CDBEAA] rounded cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={sendingCustomSms} className="px-4 py-2 text-xs font-semibold text-white bg-[#1F1A16] rounded cursor-pointer">
                {sendingCustomSms ? 'Sending...' : 'Send Custom SMS'}
              </button>
            </div>
          </form>
        </PortalModal>
      )}

      {/* Edit Order & Send Custom Email Modal */}
      {editingOrder && (
        <PortalModal
          onClose={() => setEditingOrder(null)}
          ariaLabel={`Edit Order ${editingOrder.orderNumber}`}
        >
          <form onSubmit={handleSaveOrderEdit} className="bg-white border border-[#E4D9C8] rounded-xl shadow-2xl max-w-2xl w-full p-6 space-y-4 max-h-[90dvh] overflow-y-auto">
            <div className="sticky top-0 z-10 -mx-6 -mt-6 px-6 pt-5 pb-3 bg-white flex items-center justify-between gap-3 border-b border-[#F3ECE1]">
              <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                Edit Order {editingOrder.orderNumber} &amp; Notify Customer
              </h3>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                aria-label="Close"
                className="p-1.5 rounded-md border border-[#E4D9C8] text-[#1F1A16] hover:bg-[#FAF7F2] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[10px] text-[#6B5E52] mb-0.5">Order ID (Manual Editable)</label>
                <input value={editOrderNumber} onChange={(e) => setEditOrderNumber(e.target.value)} placeholder="ORD-1001" className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular" />
              </div>
              <div>
                <label className="block text-[10px] text-[#6B5E52] mb-0.5">Status</label>
                <select value={editStatus} onChange={(e) => setEditStatus(e.target.value as OrderStatus)} className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]">
                  {ALL_ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {ORDER_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>
              <input value={editCustomerName} onChange={(e) => setEditCustomerName(e.target.value)} placeholder="Customer Name" className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
              <input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="Phone" className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
              <input value={editEmail} onChange={(e) => setEditEmail(e.target.value)} placeholder="Email" className="sm:col-span-2 px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]" />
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
        </PortalModal>
      )}

      {/* Last-Moment Courier Partner Swap & Manual Order ID Modal */}
      {courierModalOrder && (
        <PortalModal
          onClose={() => setCourierModalOrder(null)}
          ariaLabel={`Switch Courier Partner ${courierModalOrder.orderNumber}`}
        >
          <form onSubmit={handleSaveCourierSwap} className="bg-white border border-[#E4D9C8] rounded-xl shadow-2xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-6 space-y-4">
            <div className="sticky top-0 z-10 -mx-6 -mt-6 px-6 pt-5 pb-3 bg-white flex items-center justify-between gap-3 border-b border-[#F3ECE1]">
              <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                Switch Courier Partner / AWB — {courierModalOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setCourierModalOrder(null)}
                aria-label="Close"
                className="p-1.5 rounded-md border border-[#E4D9C8] text-[#1F1A16] hover:bg-[#FAF7F2] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#6B5E52]">
              Swap between Shiprocket, India couriers (Delhivery, Blue Dart, DTDC), or Global couriers (DHL, FedEx, UPS, Aramex) even after initial booking.
            </p>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Order ID (Editable)</label>
                  <input
                    required
                    value={courierOrderNumber}
                    onChange={(e) => setCourierOrderNumber(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Order Status</label>
                  <select
                    value={courierStatus}
                    onChange={(e) => setCourierStatus(e.target.value as OrderStatus)}
                    className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  >
                    {ALL_ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Select Courier Partner (India / Global)</label>
                <select
                  value={courierCarrierId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setCourierCarrierId(nextId);
                    const p = courierCatalog.find((c) => c.id === nextId);
                    if (p) {
                      setCourierCustomName(p.name);
                      if (p.trackingUrlTemplate && courierAwb.trim()) {
                        setCourierTrackingUrl(
                          p.trackingUrlTemplate.replace('{awb}', encodeURIComponent(courierAwb.trim())),
                        );
                      }
                    }
                  }}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                >
                  {courierCatalog.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.region.toUpperCase()}) {c.secretConfigured ? '· Key Configured' : ''}
                    </option>
                  ))}
                  <option value="local_pickup">Local Pickup Desk Counter</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Display Courier Label</label>
                  <input
                    value={courierCustomName}
                    onChange={(e) => setCourierCustomName(e.target.value)}
                    placeholder="e.g. Blue Dart Air Priority"
                    className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">AWB / Waybill Number</label>
                  <input
                    value={courierAwb}
                    onChange={(e) => setCourierAwb(e.target.value)}
                    placeholder="Enter AWB or leave blank to auto-generate"
                    className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Live Tracking URL (Auto-built if blank)</label>
                <input
                  value={courierTrackingUrl}
                  onChange={(e) => setCourierTrackingUrl(e.target.value)}
                  placeholder="https://shiprocket.co/tracking/..."
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              {courierModalOrder.email && (
                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={courierNotifyEmail}
                    onChange={(e) => setCourierNotifyEmail(e.target.checked)}
                    className="accent-[#7A241D]"
                  />
                  <span>Email updated courier &amp; AWB tracking details to {courierModalOrder.email}</span>
                </label>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setCourierModalOrder(null)} className="px-4 py-2 text-xs font-semibold border border-[#CDBEAA] rounded cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={savingCourier} className="px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] rounded cursor-pointer">
                {savingCourier ? 'Updating Courier...' : 'Save Courier Swap'}
              </button>
            </div>
          </form>
        </PortalModal>
      )}

      {/* Refund Modal */}
      {refundOrder && (
        <PortalModal
          onClose={() => setRefundOrder(null)}
          ariaLabel={`Issue Refund ${refundOrder.orderNumber}`}
        >
          <form onSubmit={handleSubmitRefund} className="bg-white border border-[#E4D9C8] rounded-xl shadow-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 space-y-4">
            <div className="sticky top-0 z-10 -mx-6 -mt-6 px-6 pt-5 pb-3 bg-white flex items-center justify-between gap-3 border-b border-[#F3ECE1]">
              <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                Issue Refund — {refundOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setRefundOrder(null)}
                aria-label="Close"
                className="p-1.5 rounded-md border border-[#E4D9C8] text-[#1F1A16] hover:bg-[#FAF7F2] cursor-pointer shrink-0"
              >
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
        </PortalModal>
      )}

      {/* Order Notes & Full Audit Timeline Modal */}
      {notesOrder && (() => {
        const liveNotesOrder = orders.find((o) => o.id === notesOrder.id) || notesOrder;
        const notesList = liveNotesOrder.notes || [];
        return (
          <PortalModal
            onClose={() => setNotesOrder(null)}
            ariaLabel={`Order Notes ${liveNotesOrder.orderNumber}`}
          >
            <div className="bg-white border border-[#E4D9C8] rounded-xl shadow-2xl max-w-xl w-full max-h-[90dvh] overflow-y-auto p-6 space-y-4">
              <div className="sticky top-0 z-10 -mx-6 -mt-6 px-6 pt-5 pb-3 bg-white flex items-center justify-between gap-3 border-b border-[#F3ECE1]">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                    Order Notes &amp; Audit Log — {liveNotesOrder.orderNumber}
                  </h3>
                  <p className="text-[11px] text-[#6B5E52]">
                    All status updates, courier API syncs, UPI verification/UTR changes, edits &amp; sent emails are captured automatically with date &amp; time.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotesOrder(null)}
                  aria-label="Close"
                  className="p-1.5 rounded-md border border-[#E4D9C8] text-[#1F1A16] hover:bg-[#FAF7F2] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto space-y-2">
                {notesList.length === 0 ? (
                  <p className="text-xs text-[#6B5E52]">No audit events or notes recorded yet.</p>
                ) : (
                  notesList.map((n) => (
                    <div key={n.id} className="p-2.5 rounded border border-[#E4D9C8] bg-[#FAF7F2] text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-[#1F1A16]">{n.author}</span>
                          {n.eventType && (
                            <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase rounded bg-[#7A241D]/10 text-[#7A241D]">
                              {n.eventType.replace(/_/g, ' ')}
                            </span>
                          )}
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#E4D9C8] text-[#6B5E52]">
                            {n.visibility === 'customer' ? 'Customer Visible' : 'Private Audit'}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono-tabular text-[#6B5E52]">
                          {new Date(n.createdAt).toLocaleString()}
                        </span>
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
        </PortalModal>
        );
      })()}

      {/* Shipping Label Print Modal (No window.open) */}
      {labelPreviewHtml && (
        <PortalModal
          onClose={() => setLabelPreviewHtml('')}
          ariaLabel={`Printable Shipping Label ${labelOrderNumber}`}
        >
          <div className="bg-white border border-[#E4D9C8] rounded-xl shadow-2xl max-w-xl w-full max-h-[90dvh] overflow-y-auto p-5 space-y-4">
            <div className="sticky top-0 z-10 -mx-5 -mt-5 px-5 pt-4 pb-2.5 bg-white flex items-center justify-between gap-3 border-b border-[#F3ECE1]">
              <h3 className="font-display text-xl font-semibold text-[#1F1A16]">
                Printable Shipping Label — {labelOrderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setLabelPreviewHtml('')}
                aria-label="Close"
                className="p-1.5 rounded-md border border-[#E4D9C8] text-[#1F1A16] hover:bg-[#FAF7F2] cursor-pointer shrink-0"
              >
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
        </PortalModal>
      )}
    </div>
  );
}

interface ReviewsManagerTabProps {
  token: string;
  reviews: ProductReview[];
  questions?: ProductQuestion[];
  products?: Product[];
  settings: StoreSettings;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
  onRefreshReviews: () => Promise<void>;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
}

export function ReviewsManagerTab({
  token,
  reviews,
  questions = [],
  products = [],
  settings,
  onSaveSettings,
  onRefreshReviews,
  onFeedback,
  onError,
}: ReviewsManagerTabProps) {
  const [sectionTab, setSectionTab] = useState<'reviews' | 'questions'>('reviews');
  const [filter, setFilter] = useState<'all' | 'pending' | 'published'>('all');
  const [qFilter, setQFilter] = useState<'all' | 'unanswered' | 'pending' | 'published'>('all');
  const [qSearch, setQSearch] = useState('');
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});
  const [newQProdId, setNewQProdId] = useState(products[0]?.id || '');
  const [newQAuthor, setNewQAuthor] = useState('');
  const [newQText, setNewQText] = useState('');
  const [newQAnswer, setNewQAnswer] = useState('');
  const [creatingQ, setCreatingQ] = useState(false);
  const [busyId, setBusyId] = useState('');

  // Manual Fake / Verified Review Creator state
  const [newProdId, setNewProdId] = useState(products[0]?.id || '');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newOrderNo, setNewOrderNo] = useState('');
  const [newRating, setNewRating] = useState(5);
  const [newDate, setNewDate] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newComment, setNewComment] = useState('');
  const [newVerified, setNewVerified] = useState(true);
  const [newStatus, setNewStatus] = useState<'published' | 'pending'>('published');
  const [creatingRev, setCreatingRev] = useState(false);

  // Bulk Import state
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importForceVerified, setImportForceVerified] = useState(true);
  const [importForceStatus, setImportForceStatus] = useState<'published' | 'pending'>('published');
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (!newProdId && products[0]?.id) {
      setNewProdId(products[0].id);
    }
    if (!newQProdId && products[0]?.id) {
      setNewQProdId(products[0].id);
    }
  }, [newProdId, newQProdId, products]);

  async function handleCreateManualReview(e: FormEvent) {
    e.preventDefault();
    if (!newComment.trim()) return;
    setCreatingRev(true);
    onError('');
    try {
      const res = await fetch('/api/admin/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId: newProdId || products[0]?.id,
          customerName: newName.trim() || 'Verified Customer',
          customerEmail: newEmail.trim(),
          orderNumber: newOrderNo.trim(),
          rating: newRating,
          createdAt: newDate || undefined,
          title: newTitle.trim(),
          comment: newComment.trim(),
          verifiedBuyer: newVerified,
          status: newStatus,
        }),
      });
      const data = (await res.json()) as {review?: ProductReview; error?: string};
      if (!res.ok || !data.review) {
        onError(data.error || 'Could not create review.');
        return;
      }
      setNewName('');
      setNewEmail('');
      setNewOrderNo('');
      setNewTitle('');
      setNewComment('');
      await onRefreshReviews();
      onFeedback(`Added ${data.review.verifiedBuyer ? 'Verified Purchase ' : ''}review for ${data.review.productName}.`);
    } finally {
      setCreatingRev(false);
    }
  }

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

  async function handleToggleVerified(review: ProductReview) {
    setBusyId(review.id);
    onError('');
    try {
      const res = await fetch(`/api/admin/reviews/${review.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({verifiedBuyer: !review.verifiedBuyer}),
      });
      if (!res.ok) {
        onError('Could not toggle verified buyer badge.');
        return;
      }
      await onRefreshReviews();
      onFeedback(
        `Review by ${review.customerName} ${!review.verifiedBuyer ? 'marked Verified Buyer' : 'unmarked Verified'}.`,
      );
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

  async function handleImportReviews(e: FormEvent) {
    e.preventDefault();
    if (!importText.trim()) return;
    setImporting(true);
    onError('');
    try {
      const res = await fetch('/api/admin/reviews/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          content: importText,
          forceVerified: importForceVerified,
          forceStatus: importForceStatus,
        }),
      });
      const data = (await res.json()) as {
        importedCount?: number;
        skippedCount?: number;
        error?: string;
      };
      if (!res.ok) {
        onError(data.error || 'Bulk review import failed.');
        return;
      }
      setImportText('');
      setImportOpen(false);
      await onRefreshReviews();
      onFeedback(
        `Imported ${data.importedCount || 0} reviews cleanly (${data.skippedCount || 0} skipped).`,
      );
    } finally {
      setImporting(false);
    }
  }

  async function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await readFileAsTextSafe(file);
      setImportText(content);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not read review file.');
    } finally {
      e.target.value = '';
    }
  }

  async function handleDuplicateReview(rev: ProductReview) {
    setBusyId(rev.id);
    onError('');
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(rev.id)}/duplicate`, {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {review?: ProductReview; error?: string};
      if (!res.ok || !data.review) {
        onError(data.error || 'Could not duplicate review.');
        return;
      }
      await onRefreshReviews();
      onFeedback(`Duplicated review by ${rev.customerName}.`);
    } finally {
      setBusyId('');
    }
  }

  async function handleSendDueReviewEmails() {
    setBusyId('due-10d');
    onError('');
    try {
      const res = await fetch('/api/admin/reviews/send-due-invitations', {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {dispatchedCount?: number; error?: string};
      if (!res.ok) {
        onError(data.error || 'Could not dispatch 10-day delivery review emails.');
        return;
      }
      onFeedback(
        `Sent ${data.dispatchedCount || 0} 10-day post-delivery 30-min magic-link review email(s).`,
      );
    } finally {
      setBusyId('');
    }
  }

  async function handleSaveQuestionReply(q: ProductQuestion, statusOverride?: 'published' | 'pending') {
    const answerText = (answerDrafts[q.id] ?? q.answer ?? '').trim();
    setBusyId(q.id);
    onError('');
    try {
      const res = await fetch(`/api/admin/questions/${encodeURIComponent(q.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          answer: answerText,
          status: statusOverride || (answerText ? 'published' : q.status),
        }),
      });
      if (!res.ok) {
        onError('Could not save answer to question.');
        return;
      }
      await onRefreshReviews();
      onFeedback(`Saved Q&A update for "${q.productName}".`);
    } finally {
      setBusyId('');
    }
  }

  async function handleCreateFaqQuestion(e: FormEvent) {
    e.preventDefault();
    if (!newQText.trim()) return;
    setCreatingQ(true);
    onError('');
    try {
      const res = await fetch('/api/admin/questions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId: newQProdId || products[0]?.id,
          customerName: newQAuthor.trim() || 'Store Customer',
          question: newQText.trim(),
          answer: newQAnswer.trim(),
          status: 'published',
        }),
      });
      if (!res.ok) {
        onError('Could not create product FAQ question.');
        return;
      }
      setNewQAuthor('');
      setNewQText('');
      setNewQAnswer('');
      await onRefreshReviews();
      onFeedback('Added product FAQ question & answer.');
    } finally {
      setCreatingQ(false);
    }
  }

  async function handleDeleteQuestion(q: ProductQuestion) {
    setBusyId(q.id);
    onError('');
    try {
      const res = await fetch(`/api/admin/questions/${encodeURIComponent(q.id)}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${token}`},
      });
      if (!res.ok) {
        onError('Could not delete question.');
        return;
      }
      await onRefreshReviews();
      onFeedback('Product question deleted.');
    } finally {
      setBusyId('');
    }
  }

  const filtered = reviews.filter((r) => (filter === 'all' ? true : r.status === filter));
  const filteredQuestions = questions.filter((q) => {
    const matchesStatus =
      qFilter === 'all'
        ? true
        : qFilter === 'unanswered'
          ? !q.answer?.trim()
          : q.status === qFilter;
    const term = qSearch.trim().toLowerCase();
    const matchesSearch =
      !term ||
      q.question.toLowerCase().includes(term) ||
      q.productName.toLowerCase().includes(term) ||
      q.customerName.toLowerCase().includes(term);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1F1A16]">
            Reviews &amp; Ask a Question (Q&amp;A Moderation &amp; Replies)
          </h1>
          <p className="text-sm text-[#6B5E52]">
            Switch Reviews and Customer Q&amp;A ON/OFF independently, moderate verified reviews, and answer customer product questions from one place.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              void downloadAuthenticatedBlob(
                '/api/admin/reviews/export?format=csv',
                token,
                'product-reviews-export.csv',
                onError,
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-[#CDBEAA] hover:border-[#7A241D] rounded-md cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() =>
              void downloadAuthenticatedBlob(
                '/api/admin/reviews/export?format=json',
                token,
                'product-reviews-export.json',
                onError,
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-[#CDBEAA] hover:border-[#7A241D] rounded-md cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            disabled={busyId === 'due-10d'}
            onClick={() => void handleSendDueReviewEmails()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#FAF7F2] border border-[#CDBEAA] hover:border-[#7A241D] text-[#1F1A16] rounded-md whitespace-nowrap cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5 text-[#7A241D]" />
            <span>{busyId === 'due-10d' ? 'Sending...' : 'Send Due 10-Day Review Emails'}</span>
          </button>
          <button
            type="button"
            onClick={() => setImportOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#1F1A16] text-white rounded-md cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{importOpen ? 'Close Import' : 'Bulk Import Reviews'}</span>
          </button>
          <button
            type="button"
            onClick={() => void onSaveSettings(settings)}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded-md cursor-pointer"
          >
            Save Settings
          </button>
        </div>
      </div>

      {/* Review & Q&A ON/OFF Policy Toggle Card */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
        <label className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-start gap-2.5 cursor-pointer">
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
            <strong className="block text-[#1F1A16]">Product Reviews (ON/OFF)</strong>
            <span className="text-[#6B5E52]">Show/hide ratings &amp; reviews on product pages.</span>
          </span>
        </label>

        <label className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.reviews.questionsEnabled !== false}
            onChange={(e) => {
              const next = {
                ...settings,
                reviews: {...settings.reviews, questionsEnabled: e.target.checked},
              };
              void onSaveSettings(next);
            }}
            className="mt-0.5 accent-[#7A241D]"
          />
          <span>
            <strong className="block text-[#1F1A16]">Ask a Question Q&amp;A (ON/OFF)</strong>
            <span className="text-[#6B5E52]">Show/hide Ask a Question &amp; Q&amp;A answers on products.</span>
          </span>
        </label>

        <label className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(settings.reviews.autoPublishQuestions)}
            onChange={(e) => {
              const next = {
                ...settings,
                reviews: {...settings.reviews, autoPublishQuestions: e.target.checked},
              };
              void onSaveSettings(next);
            }}
            className="mt-0.5 accent-[#7A241D]"
          />
          <span>
            <strong className="block text-[#1F1A16]">Auto-Publish Questions</strong>
            <span className="text-[#6B5E52]">Publish customer questions immediately before reply.</span>
          </span>
        </label>

        <label className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-start gap-2.5 cursor-pointer">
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
            <span className="text-[#6B5E52]">Require matching purchase email/order on reviews.</span>
          </span>
        </label>

        <label className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-start gap-2.5 cursor-pointer">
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
            <strong className="block text-[#1F1A16]">Require Review Approval</strong>
            <span className="text-[#6B5E52]">Hold new buyer reviews as Pending until approved.</span>
          </span>
        </label>
      </div>

      {/* Sub-Tabs: Reviews vs Customer Questions & Replies */}
      <div className="flex flex-wrap gap-2 border-b border-[#E4D9C8] pb-3">
        <button
          type="button"
          onClick={() => setSectionTab('reviews')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md border cursor-pointer ${
            sectionTab === 'reviews'
              ? 'bg-[#1F1A16] text-white border-[#1F1A16]'
              : 'bg-white text-[#4A3F35] border-[#E4D9C8]'
          }`}
        >
          <Star className="w-3.5 h-3.5" />
          <span>Product Reviews ({reviews.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('questions')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md border cursor-pointer ${
            sectionTab === 'questions'
              ? 'bg-[#7A241D] text-white border-[#7A241D]'
              : 'bg-white text-[#4A3F35] border-[#E4D9C8]'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Ask a Question &amp; Replies ({questions.length})</span>
        </button>
      </div>

      {/* Bulk Import Drawer */}
      {importOpen && (
        <form
          onSubmit={handleImportReviews}
          className="bg-white border border-[#DFC48C] rounded-xl p-6 space-y-4 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2.5">
            <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
              Bulk Import Product Reviews (CSV or JSON)
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setImportText(
                    `productName,customerName,rating,title,comment,verifiedBuyer,status\n"${products[0]?.name || 'Nirakar Rudraksha'}","Aarav Sharma",5,"Authentic Quality","Received on time with lab verification report. Very happy with the finish.",true,published`,
                  )
                }
                className="px-2.5 py-1 rounded bg-[#FAF7F2] border border-[#CDBEAA] font-semibold cursor-pointer"
              >
                Load Sample CSV
              </button>
              <label className="px-3 py-1 rounded bg-[#F3ECE1] border border-[#CDBEAA] font-semibold cursor-pointer">
                Choose .CSV / .JSON File
                <input
                  type="file"
                  accept=".csv,.json,text/csv,application/json"
                  onChange={handleImportFile}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <textarea
            rows={5}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Paste CSV (with header: productId or productName,customerName,rating,title,comment,verifiedBuyer,status) or JSON array of review objects..."
            className="w-full p-3 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular"
          />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={importForceVerified}
                  onChange={(e) => setImportForceVerified(e.target.checked)}
                  className="accent-[#7A241D]"
                />
                <span>Force Mark Imported Reviews as Verified Purchase</span>
              </label>
              <select
                value={importForceStatus}
                onChange={(e) =>
                  setImportForceStatus(e.target.value as 'published' | 'pending')
                }
                className="px-2.5 py-1 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
              >
                <option value="published">Auto-Publish All Imported</option>
                <option value="pending">Hold as Pending Moderation</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={importing || !importText.trim()}
              className="px-4 py-2 rounded bg-[#7A241D] text-white font-semibold disabled:opacity-50 cursor-pointer"
            >
              {importing ? 'Importing...' : 'Run Bulk Review Import'}
            </button>
          </div>
        </form>
      )}

      {/* Manual / Fake Verified Review Creator */}
      <form
        onSubmit={handleCreateManualReview}
        className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3ECE1] pb-2.5">
          <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
            <MessageSquarePlus className="w-4 h-4 text-[#7A241D]" />
            <span>Add Manual / Verified Customer Review</span>
          </h2>
          <label className="inline-flex items-center gap-1.5 font-semibold text-[#2E6F40] bg-[#2E6F40]/10 px-3 py-1 rounded cursor-pointer">
            <input
              type="checkbox"
              checked={newVerified}
              onChange={(e) => setNewVerified(e.target.checked)}
              className="accent-[#2E6F40]"
            />
            <span>Mark as Verified Purchase</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block font-semibold mb-1">Target Product *</label>
            <select
              value={newProdId}
              onChange={(e) => setNewProdId(e.target.value)}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Customer Name *</label>
            <input
              required
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Ananya Deshmukh"
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Rating</label>
            <select
              value={newRating}
              onChange={(e) => setNewRating(Number(e.target.value))}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            >
              {[5, 4, 3, 2, 1].map((s) => (
                <option key={s} value={s}>
                  {s} Stars
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Custom Review Date (Optional)</label>
            <input
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Order Number Badge (Optional)</label>
            <input
              type="text"
              value={newOrderNo}
              onChange={(e) => setNewOrderNo(e.target.value)}
              placeholder="e.g. ORD-1084"
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2] font-mono-tabular"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Reviewer Email (Optional)</label>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="auto-generated if blank"
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Review Headline</label>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Exceeded expectations"
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Publish Status</label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as 'published' | 'pending')}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            >
              <option value="published">Published Immediately</option>
              <option value="pending">Pending Moderation</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="flex-1">
            <label className="block font-semibold mb-1">Review Comment *</label>
            <textarea
              required
              rows={2}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Write authentic buyer feedback..."
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <button
            type="submit"
            disabled={creatingRev}
            className="px-5 py-2.5 rounded bg-[#7A241D] hover:bg-[#621B15] text-white font-semibold whitespace-nowrap cursor-pointer"
          >
            {creatingRev ? 'Adding...' : '+ Add Review'}
          </button>
        </div>
      </form>

      {/* Q&A Section */}
      {sectionTab === 'questions' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateFaqQuestion}
            className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs"
          >
            <h2 className="font-display text-xl font-semibold text-[#1F1A16] border-b border-[#F3ECE1] pb-2">
              Add Official Product Q&amp;A / FAQ Entry
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold mb-1">Target Product</label>
                <select
                  value={newQProdId}
                  onChange={(e) => setNewQProdId(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Asked By (Name)</label>
                <input
                  type="text"
                  value={newQAuthor}
                  onChange={(e) => setNewQAuthor(e.target.value)}
                  placeholder="e.g. Meenakshi Rao"
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Question *</label>
                <input
                  required
                  type="text"
                  value={newQText}
                  onChange={(e) => setNewQText(e.target.value)}
                  placeholder="e.g. Is an X-ray lab certificate included?"
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
              <div className="flex-1">
                <label className="block font-semibold mb-1">Official Answer</label>
                <textarea
                  rows={2}
                  value={newQAnswer}
                  onChange={(e) => setNewQAnswer(e.target.value)}
                  placeholder="Type your clear store response..."
                  className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                />
              </div>
              <button
                type="submit"
                disabled={creatingQ}
                className="px-5 py-2.5 rounded bg-[#7A241D] hover:bg-[#621B15] text-white font-semibold whitespace-nowrap cursor-pointer"
              >
                {creatingQ ? 'Saving...' : '+ Add Q&A'}
              </button>
            </div>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(['all', 'unanswered', 'pending', 'published'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setQFilter(f)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded border capitalize cursor-pointer ${
                    qFilter === f
                      ? 'bg-[#1F1A16] text-white border-[#1F1A16]'
                      : 'bg-white text-[#4A3F35] border-[#E4D9C8]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={qSearch}
              onChange={(e) => setQSearch(e.target.value)}
              placeholder="Search questions or product..."
              className="px-3 py-1.5 text-xs border border-[#E4D9C8] rounded bg-white"
            />
          </div>

          {filteredQuestions.length === 0 ? (
            <div className="bg-white border border-[#E4D9C8] rounded-xl p-10 text-center text-sm text-[#6B5E52]">
              No customer product questions match this filter yet.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredQuestions.map((q) => {
                const draft = answerDrafts[q.id] ?? q.answer ?? '';
                return (
                  <div key={q.id} className="bg-white border border-[#E4D9C8] rounded-xl p-5 space-y-3 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <p className="font-semibold text-sm text-[#1F1A16]">Q: {q.question}</p>
                        <p className="text-[#6B5E52]">
                          Product: <strong>{q.productName}</strong> · Asked by {q.customerName}{' '}
                          {q.customerEmail ? `(${q.customerEmail})` : ''} ·{' '}
                          {new Date(q.createdAt).toLocaleDateString()} · Status:{' '}
                          <strong className={q.status === 'published' ? 'text-[#2E6F40]' : 'text-[#9A6F26]'}>
                            {q.status === 'published' ? 'Published' : 'Pending'}
                          </strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === q.id}
                          onClick={() =>
                            void handleSaveQuestionReply(
                              q,
                              q.status === 'published' ? 'pending' : 'published',
                            )
                          }
                          className="px-3 py-1.5 border border-[#CDBEAA] rounded font-semibold cursor-pointer"
                        >
                          {q.status === 'published' ? 'Hide' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === q.id}
                          onClick={() => void handleDeleteQuestion(q)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-[#7A241D] border border-[#7A241D]/30 rounded font-semibold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-end pt-2 border-t border-[#F3ECE1]">
                      <div className="flex-1">
                        <label className="block font-semibold text-[#4A3F35] mb-1">
                          Backend Reply {q.answeredBy ? `(Answered by ${q.answeredBy})` : ''}
                        </label>
                        <textarea
                          rows={2}
                          value={draft}
                          onChange={(e) =>
                            setAnswerDrafts((prev) => ({...prev, [q.id]: e.target.value}))
                          }
                          placeholder="Write reply to publish on the product page..."
                          className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={busyId === q.id}
                        onClick={() => void handleSaveQuestionReply(q, 'published')}
                        className="px-4 py-2 rounded bg-[#2E6F40] text-white font-semibold whitespace-nowrap cursor-pointer"
                      >
                        {busyId === q.id ? 'Saving...' : 'Save & Publish Reply'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Filter Tabs (Reviews) */}
      {sectionTab === 'reviews' && (
      <>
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
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busyId === rev.id}
                  onClick={() => void handleToggleVerified(rev)}
                  className={`px-2.5 py-1.5 text-xs font-semibold border rounded cursor-pointer ${
                    rev.verifiedBuyer
                      ? 'bg-[#2E6F40]/10 text-[#2E6F40] border-[#2E6F40]/30'
                      : 'bg-white text-[#4A3F35] border-[#CDBEAA]'
                  }`}
                >
                  {rev.verifiedBuyer ? '✓ Verified' : 'Mark Verified'}
                </button>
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
                  onClick={() => void handleDuplicateReview(rev)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#1F1A16] border border-[#E4D9C8] bg-white hover:border-[#1F1A16] rounded cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Duplicate</span>
                </button>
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
      </>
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
  token: string;
  settings: StoreSettings;
  setSettings: (next: StoreSettings) => void;
  savingSettings: boolean;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
  onFeedback: (msg: string) => void;
  onError: (msg: string) => void;
}

export function ShippingAndTaxTab({
  token,
  settings,
  setSettings,
  savingSettings,
  onSaveSettings,
  onFeedback,
  onError,
}: ShippingAndTaxTabProps) {
  const [secretInputs, setSecretInputs] = useState<Record<string, string>>({});
  const [secretStatusMap, setSecretStatusMap] = useState<Record<string, boolean>>({});
  const [savingSecretId, setSavingSecretId] = useState('');
  const [syncingAllProducts, setSyncingAllProducts] = useState(false);
  const [selectedShippingCat, setSelectedShippingCat] = useState<string>(
    () => settings.homepage?.categories?.[0]?.name || 'Rudraksha',
  );

  const shippingDisplay: StorefrontShippingDisplayConfig = {
    ...DEFAULT_STOREFRONT_SHIPPING_DISPLAY,
    ...(settings.storefrontShipping || {}),
    categoryOverrides: {...(settings.storefrontShipping?.categoryOverrides || {})},
  };

  function patchShippingDisplay(patch: Partial<StorefrontShippingDisplayConfig>) {
    setSettings({
      ...settings,
      storefrontShipping: {
        ...shippingDisplay,
        ...patch,
      },
    });
  }

  function patchCategoryShippingOverride(
    catKey: string,
    patch: Partial<CategoryShippingOverride>,
  ) {
    const cleanKey = catKey.trim();
    if (!cleanKey) return;
    const prevMap = shippingDisplay.categoryOverrides || {};
    const existing: CategoryShippingOverride = prevMap[cleanKey] || {
      enabled: true,
    };
    patchShippingDisplay({
      categoryOverrides: {
        ...prevMap,
        [cleanKey]: {
          ...existing,
          ...patch,
        },
      },
    });
  }

  function removeCategoryShippingOverride(catKey: string) {
    const nextMap = {...(shippingDisplay.categoryOverrides || {})};
    delete nextMap[catKey];
    patchShippingDisplay({categoryOverrides: nextMap});
  }

  const shippingMethods =
    settings.shippingMethods && settings.shippingMethods.length > 0
      ? settings.shippingMethods
      : DEFAULT_SHIPPING_METHODS;
  const courierPartners =
    settings.courierPartners && settings.courierPartners.length > 0
      ? settings.courierPartners
      : DEFAULT_COURIER_PARTNERS;

  useEffect(() => {
    if (!token) return;
    fetch('/api/admin/couriers/secrets-status', {
      headers: {Authorization: `Bearer ${token}`},
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: {secretsConfigured?: Record<string, boolean>} | null) => {
        if (d?.secretsConfigured) setSecretStatusMap(d.secretsConfigured);
      })
      .catch(() => {});
  }, [token]);

  function addShippingMethod(presetType: ShippingMethodOption['type'] = 'flat_rate') {
    const m: ShippingMethodOption = {
      id: `ship-${Date.now().toString().slice(-5)}`,
      name:
        presetType === 'local_pickup'
          ? 'Local Store Pickup Desk'
          : presetType === 'live_carrier'
            ? 'Live Express Courier'
            : 'Regional Standard Shipping',
      type: presetType,
      region: 'india',
      price: presetType === 'local_pickup' ? 0 : 99,
      freeOverAmount: presetType === 'local_pickup' ? 0 : 1499,
      estimatedDays: presetType === 'local_pickup' ? 'Same-day pickup' : '2–4 business days',
      addressOrNote: presetType === 'local_pickup' ? 'Main Sanctum Store Counter' : '',
      enabled: true,
    };
    setSettings({...settings, shippingMethods: [...shippingMethods, m]});
  }

  function addCourierPartner() {
    const cp: CourierPartnerConfig = {
      id: `custom-${Date.now().toString().slice(-5)}`,
      name: 'Custom Courier Partner',
      region: 'global',
      enabled: true,
      autoSyncOrders: false,
      mode: 'test',
      accountKeyOrId: '',
      trackingUrlTemplate: 'https://track.example.com/{awb}',
      secretConfigured: false,
    };
    setSettings({...settings, courierPartners: [...courierPartners, cp]});
  }

  async function handleSaveCourierSecret(partnerId: string) {
    const val = (secretInputs[partnerId] || '').trim();
    if (!val) {
      onError('Enter an API secret / token before saving.');
      return;
    }
    setSavingSecretId(partnerId);
    onError('');
    try {
      const res = await fetch('/api/admin/couriers/secrets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({partnerId, secretValue: val}),
      });
      const data = (await res.json()) as {
        secretsConfigured?: Record<string, boolean>;
        error?: string;
      };
      if (!res.ok) {
        onError(data.error || 'Could not save courier API secret.');
        return;
      }
      if (data.secretsConfigured) setSecretStatusMap(data.secretsConfigured);
      setSecretInputs((prev) => ({...prev, [partnerId]: ''}));
      setSettings({
        ...settings,
        courierPartners: courierPartners.map((c) =>
          c.id === partnerId ? {...c, secretConfigured: true} : c,
        ),
      });
      onFeedback(`Encrypted/server-only API secret saved for ${partnerId}.`);
    } finally {
      setSavingSecretId('');
    }
  }

  async function handleSyncAllProductsShiprocket() {
    setSyncingAllProducts(true);
    onError('');
    try {
      const res = await fetch('/api/admin/products/shiprocket-sync-all', {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {
        syncedCount?: number;
        totalProducts?: number;
        mode?: string;
        error?: string;
      };
      if (!res.ok) {
        onError(data.error || 'Shiprocket catalog sync failed.');
        return;
      }
      onFeedback(
        `Synced ${data.syncedCount || 0} catalog products with Shiprocket (${data.mode || 'catalog sync'}).`,
      );
    } finally {
      setSyncingAllProducts(false);
    }
  }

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

      {/* Storefront Delivery Copy, Most-Affordable Auto-Sort & Per-Category Overrides */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#7A241D]" />
              <span>Storefront Fast &amp; Secure Delivery Labels &amp; Per-Category Overrides</span>
            </h2>
            <p className="text-[11px] text-[#6B5E52] mt-0.5">
              Customize customer-facing national &amp; international shipping text cleanly without exposing internal aggregator names, and automatically sort by lowest courier cost.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={shippingDisplay.pinCheckerEnabled !== false}
                onChange={(e) => patchShippingDisplay({pinCheckerEnabled: e.target.checked})}
                className="accent-[#7A241D]"
              />
              <span>Product PIN Checker: {shippingDisplay.pinCheckerEnabled !== false ? 'ON' : 'OFF'}</span>
            </label>
            <label className="inline-flex items-center gap-2 font-semibold text-[#2E6F40] cursor-pointer">
              <input
                type="checkbox"
                checked={shippingDisplay.autoSelectMostAffordable !== false}
                onChange={(e) => patchShippingDisplay({autoSelectMostAffordable: e.target.checked})}
                className="accent-[#2E6F40]"
              />
              <span>Auto-Pick Most Affordable Active Courier First</span>
            </label>
          </div>
        </div>

        {/* Global Customer-Facing Shipping Labels */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="lg:col-span-2">
            <label className="block font-semibold mb-1">Product Page Delivery Checker Title</label>
            <input
              value={shippingDisplay.pinCheckerTitle}
              onChange={(e) => patchShippingDisplay({pinCheckerTitle: e.target.value})}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Checker Sub-Label</label>
            <input
              value={shippingDisplay.pinCheckerSublabel}
              onChange={(e) => patchShippingDisplay({pinCheckerSublabel: e.target.value})}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">PIN / Postal Input Placeholder</label>
            <input
              value={shippingDisplay.pinCheckerPlaceholder}
              onChange={(e) => patchShippingDisplay({pinCheckerPlaceholder: e.target.value})}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Check Button Text</label>
            <input
              value={shippingDisplay.pinCheckerButtonText}
              onChange={(e) => patchShippingDisplay({pinCheckerButtonText: e.target.value})}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Homepage Trust Strip Shipping Title</label>
            <input
              value={shippingDisplay.homeTrustShippingTitle}
              onChange={(e) => patchShippingDisplay({homeTrustShippingTitle: e.target.value})}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block font-semibold mb-1">Homepage Trust Strip Shipping Subtitle</label>
            <input
              value={shippingDisplay.homeTrustShippingSubtitle}
              onChange={(e) => patchShippingDisplay({homeTrustShippingSubtitle: e.target.value})}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Cart / Checkout Delivery Label</label>
            <input
              value={shippingDisplay.cartDeliveryBadgeText}
              onChange={(e) => patchShippingDisplay({cartDeliveryBadgeText: e.target.value})}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div className="lg:col-span-3">
            <label className="block font-semibold mb-1">Cart Drawer Subtotal Text</label>
            <input
              value={shippingDisplay.cartDrawerSubtotalLabel}
              onChange={(e) => patchShippingDisplay({cartDrawerSubtotalLabel: e.target.value})}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
        </div>

        {/* Product Page 4 Editable Promises */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#F3ECE1]">
          <div>
            <label className="block font-semibold mb-1">Product Trust Line 1</label>
            <input
              value={shippingDisplay.trustPromise1}
              onChange={(e) => patchShippingDisplay({trustPromise1: e.target.value})}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Product Trust Line 2</label>
            <input
              value={shippingDisplay.trustPromise2}
              onChange={(e) => patchShippingDisplay({trustPromise2: e.target.value})}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Product Trust Line 3</label>
            <input
              value={shippingDisplay.trustPromise3}
              onChange={(e) => patchShippingDisplay({trustPromise3: e.target.value})}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Product Trust Line 4</label>
            <input
              value={shippingDisplay.trustPromise4}
              onChange={(e) => patchShippingDisplay({trustPromise4: e.target.value})}
              className="w-full px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
            />
          </div>
        </div>

        {/* Global Preferred Active Couriers */}
        <div className="p-3.5 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2">
          <p className="font-semibold text-[#1F1A16]">
            Global Eligible Couriers for Most-Affordable Rate Calculation (leave all unchecked to allow every enabled courier):
          </p>
          <div className="flex flex-wrap gap-2">
            {courierPartners
              .filter((c) => c.enabled)
              .map((cp) => {
                const selectedIds = shippingDisplay.preferredCourierIds || [];
                const checked = selectedIds.includes(cp.id);
                return (
                  <label
                    key={cp.id}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border cursor-pointer ${
                      checked
                        ? 'bg-[#7A241D] text-white border-[#7A241D] font-semibold'
                        : 'bg-white text-[#1F1A16] border-[#E4D9C8]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const nextIds = e.target.checked
                          ? Array.from(new Set([...selectedIds, cp.id]))
                          : selectedIds.filter((id) => id !== cp.id);
                        patchShippingDisplay({preferredCourierIds: nextIds});
                      }}
                      className="accent-[#7A241D]"
                    />
                    <span>{cp.name} ({cp.region.toUpperCase()})</span>
                  </label>
                );
              })}
          </div>
        </div>

        {/* Per-Category Shipping Copy & Rate Overrides */}
        {(() => {
          const allCategoryNames = Array.from(
            new Set([
              ...(settings.homepage?.categories || []).map((c) => c.name),
              ...Object.keys(shippingDisplay.categoryOverrides || {}),
            ]),
          ).filter(Boolean);
          const activeCatKey = selectedShippingCat || allCategoryNames[0] || '';
          const catOverride = activeCatKey
            ? shippingDisplay.categoryOverrides?.[activeCatKey]
            : undefined;
          const configuredCount = Object.values(shippingDisplay.categoryOverrides || {}).filter(
            (o) => o && o.enabled,
          ).length;

          return (
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#DFC99B] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4D9C8] pb-2.5">
                <div>
                  <p className="font-semibold text-sm text-[#1F1A16]">
                    Per-Category Delivery Texts &amp; Rate Overrides ({configuredCount} active)
                  </p>
                  <p className="text-[11px] text-[#6B5E52]">
                    Override PIN checker copy, 4 product trust bullets, shipping fee, free-shipping threshold, or preferred couriers per product category.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={activeCatKey}
                    onChange={(e) => setSelectedShippingCat(e.target.value)}
                    className="px-3 py-1.5 border border-[#E4D9C8] rounded bg-white font-semibold"
                  >
                    {allCategoryNames.map((name) => {
                      const hasOvr = Boolean(shippingDisplay.categoryOverrides?.[name]?.enabled);
                      return (
                        <option key={name} value={name}>
                          {name} {hasOvr ? '★ Override Active' : ''}
                        </option>
                      );
                    })}
                  </select>
                  {activeCatKey && !catOverride && (
                    <button
                      type="button"
                      onClick={() => patchCategoryShippingOverride(activeCatKey, {enabled: true})}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#7A241D] text-white font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Enable Override for {activeCatKey}</span>
                    </button>
                  )}
                  {activeCatKey && catOverride && (
                    <button
                      type="button"
                      onClick={() => removeCategoryShippingOverride(activeCatKey)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[#E4D9C8] bg-white text-[#7A241D] font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Override</span>
                    </button>
                  )}
                </div>
              </div>

              {catOverride && activeCatKey ? (
                <div className="space-y-3">
                  <label className="inline-flex items-center gap-2 font-semibold text-[#7A241D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={catOverride.enabled !== false}
                      onChange={(e) =>
                        patchCategoryShippingOverride(activeCatKey, {enabled: e.target.checked})
                      }
                      className="accent-[#7A241D]"
                    />
                    <span>Override Enabled for &ldquo;{activeCatKey}&rdquo;</span>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold mb-1">
                        Category Checker Title (optional)
                      </label>
                      <input
                        value={catOverride.pinCheckerTitle || ''}
                        onChange={(e) =>
                          patchCategoryShippingOverride(activeCatKey, {
                            pinCheckerTitle: e.target.value,
                          })
                        }
                        placeholder={shippingDisplay.pinCheckerTitle}
                        className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">
                        Category Checker Sub-Label
                      </label>
                      <input
                        value={catOverride.pinCheckerSublabel || ''}
                        onChange={(e) =>
                          patchCategoryShippingOverride(activeCatKey, {
                            pinCheckerSublabel: e.target.value,
                          })
                        }
                        placeholder={shippingDisplay.pinCheckerSublabel}
                        className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">
                        Custom Shipping Fee (₹, optional)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={
                          typeof catOverride.customShippingFeeInr === 'number'
                            ? catOverride.customShippingFeeInr
                            : ''
                        }
                        onChange={(e) =>
                          patchCategoryShippingOverride(activeCatKey, {
                            customShippingFeeInr:
                              e.target.value === '' ? undefined : Number(e.target.value),
                          })
                        }
                        placeholder="Use zone rate"
                        className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">
                        Free Shipping Above (₹, optional)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={
                          typeof catOverride.freeShippingAboveInr === 'number'
                            ? catOverride.freeShippingAboveInr
                            : ''
                        }
                        onChange={(e) =>
                          patchCategoryShippingOverride(activeCatKey, {
                            freeShippingAboveInr:
                              e.target.value === '' ? undefined : Number(e.target.value),
                          })
                        }
                        placeholder="Use zone threshold"
                        className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">
                        Estimated Delivery Window Override
                      </label>
                      <input
                        value={catOverride.estimatedDaysOverride || ''}
                        onChange={(e) =>
                          patchCategoryShippingOverride(activeCatKey, {
                            estimatedDaysOverride: e.target.value,
                          })
                        }
                        placeholder="e.g. 2–3 express days"
                        className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">
                        Category Trust Line 1
                      </label>
                      <input
                        value={catOverride.trustPromise1 || ''}
                        onChange={(e) =>
                          patchCategoryShippingOverride(activeCatKey, {
                            trustPromise1: e.target.value,
                          })
                        }
                        placeholder={shippingDisplay.trustPromise1}
                        className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">
                        Category Trust Line 2
                      </label>
                      <input
                        value={catOverride.trustPromise2 || ''}
                        onChange={(e) =>
                          patchCategoryShippingOverride(activeCatKey, {
                            trustPromise2: e.target.value,
                          })
                        }
                        placeholder={shippingDisplay.trustPromise2}
                        className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">
                        Category Trust Line 3
                      </label>
                      <input
                        value={catOverride.trustPromise3 || ''}
                        onChange={(e) =>
                          patchCategoryShippingOverride(activeCatKey, {
                            trustPromise3: e.target.value,
                          })
                        }
                        placeholder={shippingDisplay.trustPromise3}
                        className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">
                        Category Trust Line 4
                      </label>
                      <input
                        value={catOverride.trustPromise4 || ''}
                        onChange={(e) =>
                          patchCategoryShippingOverride(activeCatKey, {
                            trustPromise4: e.target.value,
                          })
                        }
                        placeholder={shippingDisplay.trustPromise4}
                        className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold text-[#1F1A16] mb-1.5">
                      Couriers Restricted for &ldquo;{activeCatKey}&rdquo; (optional — leave empty to use global selection):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {courierPartners
                        .filter((c) => c.enabled)
                        .map((cp) => {
                          const catIds = catOverride.preferredCourierIds || [];
                          const checked = catIds.includes(cp.id);
                          return (
                            <label
                              key={cp.id}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border cursor-pointer ${
                                checked
                                  ? 'bg-[#7A241D] text-white border-[#7A241D] font-semibold'
                                  : 'bg-white text-[#1F1A16] border-[#E4D9C8]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const nextIds = e.target.checked
                                    ? Array.from(new Set([...catIds, cp.id]))
                                    : catIds.filter((id) => id !== cp.id);
                                  patchCategoryShippingOverride(activeCatKey, {
                                    preferredCourierIds: nextIds,
                                  });
                                }}
                                className="accent-[#7A241D]"
                              />
                              <span>{cp.name}</span>
                            </label>
                          );
                        })}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-[#6B5E52]">
                  Select a category and click &ldquo;Enable Override&rdquo; to customize delivery text, shipping fee, free-shipping threshold, or courier selection specifically for that category.
                </p>
              )}
            </div>
          );
        })()}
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
            <label className="block font-semibold mb-1">
              Default Product / Checkout Tax Mode ({TAX_MODE_OPTIONS.length} Global &amp; India Rules)
            </label>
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
              {(
                [
                  'Standard',
                  'India & Global Discount Before Tax',
                  'Post-Tax Discount & Rebates',
                  'Mixed & Export',
                ] as const
              ).map((grp) => (
                <optgroup key={grp} label={grp}>
                  {TAX_MODE_OPTIONS.filter((o) => o.group === grp).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {(() => {
              const meta = getTaxModeMeta(settings.tax.defaultTaxMode);
              return (
                <div className="mt-1.5 p-2 rounded border border-[#E4D9C8] bg-[#FAF7F2] text-[11px] space-y-0.5 text-[#4A3F35]">
                  <p className="font-semibold text-[#7A241D]">
                    {meta.shortLabel} ·{' '}
                    <span className="font-normal text-[#6B5E52]">{meta.countries}</span>
                  </p>
                  <p>{meta.description}</p>
                  <p className="font-mono-tabular text-[10px] text-[#2E6F40] font-semibold">
                    Example: {meta.formulaExample}
                  </p>
                </div>
              );
            })()}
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

      {/* Shipping Methods & Local Pickup Options (Add / Delete / Price Shown at Checkout) */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1F1A16]">
              Shipping Methods &amp; Local Pickup Manager ({shippingMethods.length})
            </h2>
            <p className="text-[11px] text-[#6B5E52] mt-0.5">
              Add or delete shipping carriers and Local Pickup desks with transparent prices displayed to buyers at Checkout.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => addShippingMethod('live_carrier')}
              className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white bg-[#1F1A16] rounded cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Shipping Method</span>
            </button>
            <button
              type="button"
              onClick={() => addShippingMethod('local_pickup')}
              className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-[#7A241D] bg-[#F8F2E6] border border-[#9A6F26] rounded cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Local Pickup Desk</span>
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {shippingMethods.map((sm, idx) => (
            <div key={sm.id} className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                  <input
                    value={sm.name}
                    onChange={(e) => {
                      const next = [...shippingMethods];
                      next[idx] = {...sm, name: e.target.value};
                      setSettings({...settings, shippingMethods: next});
                    }}
                    placeholder="Shipping / Pickup Title"
                    className="flex-1 min-w-[200px] font-semibold px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                  />
                  <select
                    value={sm.type}
                    onChange={(e) => {
                      const next = [...shippingMethods];
                      next[idx] = {...sm, type: e.target.value as ShippingMethodOption['type']};
                      setSettings({...settings, shippingMethods: next});
                    }}
                    className="px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                  >
                    <option value="live_carrier">Live Carrier Rate</option>
                    <option value="flat_rate">Flat Rate Shipping</option>
                    <option value="local_pickup">Local Pickup Counter</option>
                  </select>
                  <select
                    value={sm.region}
                    onChange={(e) => {
                      const next = [...shippingMethods];
                      next[idx] = {...sm, region: e.target.value as ShippingMethodOption['region']};
                      setSettings({...settings, shippingMethods: next});
                    }}
                    className="px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                  >
                    <option value="india">India</option>
                    <option value="global">Global / International</option>
                    <option value="all">All Regions</option>
                  </select>
                </div>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={sm.enabled}
                      onChange={(e) => {
                        const next = [...shippingMethods];
                        next[idx] = {...sm, enabled: e.target.checked};
                        setSettings({...settings, shippingMethods: next});
                      }}
                      className="accent-[#7A241D]"
                    />
                    <span>Show at Checkout</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings({
                        ...settings,
                        shippingMethods: shippingMethods.filter((_, i) => i !== idx),
                      })
                    }
                    title="Delete shipping method"
                    className="inline-flex items-center gap-1 px-2 py-1 text-[#7A241D] hover:bg-[#7A241D]/10 rounded cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Price Shown to Customer (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={sm.price}
                    onChange={(e) => {
                      const next = [...shippingMethods];
                      next[idx] = {...sm, price: Math.max(0, Number(e.target.value || 0))};
                      setSettings({...settings, shippingMethods: next});
                    }}
                    className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white tabular-nums font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Free Over Subtotal (₹, 0 = Never)</label>
                  <input
                    type="number"
                    min={0}
                    value={sm.freeOverAmount || 0}
                    onChange={(e) => {
                      const next = [...shippingMethods];
                      next[idx] = {...sm, freeOverAmount: Math.max(0, Number(e.target.value || 0))};
                      setSettings({...settings, shippingMethods: next});
                    }}
                    className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Estimated Transit / SLA</label>
                  <input
                    value={sm.estimatedDays || ''}
                    onChange={(e) => {
                      const next = [...shippingMethods];
                      next[idx] = {...sm, estimatedDays: e.target.value};
                      setSettings({...settings, shippingMethods: next});
                    }}
                    placeholder="3-5 business days"
                    className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    {sm.type === 'local_pickup' ? 'Pickup Counter Address' : 'Carrier / Region Note'}
                  </label>
                  <input
                    value={sm.addressOrNote || ''}
                    onChange={(e) => {
                      const next = [...shippingMethods];
                      next[idx] = {...sm, addressOrNote: e.target.value};
                      setSettings({...settings, shippingMethods: next});
                    }}
                    placeholder={sm.type === 'local_pickup' ? 'Kashi Desk Address...' : 'Optional note'}
                    className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-[#F3ECE1] grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] flex items-center gap-2 cursor-pointer">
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
            <span className="font-semibold">Quick Legacy Toggle: Always Expose Free Store Pickup</span>
          </label>
          <input
            value={settings.shiprocket.localPickupAddress || ''}
            onChange={(e) =>
              setSettings({
                ...settings,
                shiprocket: {...settings.shiprocket, localPickupAddress: e.target.value},
              })
            }
            placeholder="Default local pickup store/ashram address"
            className="px-3 py-2 border border-[#E4D9C8] rounded bg-[#FAF7F2]"
          />
        </div>
      </div>

      {/* Shiprocket Auto Product Sync & India + Global Courier API Vault */}
      <div className="bg-white border border-[#E4D9C8] rounded-xl p-6 space-y-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3ECE1] pb-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1F1A16] flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-[#7A241D]" />
              <span>India &amp; Global Courier APIs + Shiprocket Product Sync ({courierPartners.length})</span>
            </h2>
            <p className="text-[11px] text-[#6B5E52] mt-0.5">
              Connect India &amp; Global logistics APIs securely (secrets stored only server-side) and enable automatic Shiprocket SKU &amp; shipping rate sync.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={syncingAllProducts}
              onClick={() => void handleSyncAllProductsShiprocket()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 font-semibold text-white bg-[#7A241D] hover:bg-[#621B15] rounded cursor-pointer"
            >
              <PackageCheck className="w-4 h-4" />
              <span>{syncingAllProducts ? 'Syncing Catalog...' : 'Auto-Sync All Products to Shiprocket'}</span>
            </button>
            <button
              type="button"
              onClick={addCourierPartner}
              className="inline-flex items-center gap-1 px-3 py-2 font-semibold text-[#1F1A16] bg-[#F3ECE1] border border-[#CDBEAA] rounded cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Custom Partner</span>
            </button>
          </div>
        </div>

        {/* Shiprocket Package Defaults & Auto Sync Switches */}
        <div className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[#1F1A16]">
              Shiprocket Catalog Sync &amp; Default Parcel Dimensions
            </span>
            <div className="flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={settings.shiprocket.autoSyncProducts !== false}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      shiprocket: {...settings.shiprocket, autoSyncProducts: e.target.checked},
                    })
                  }
                  className="accent-[#7A241D]"
                />
                <span>Auto-Sync Products on Save</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={settings.shiprocket.autoShippingRateSync !== false}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      shiprocket: {...settings.shiprocket, autoShippingRateSync: e.target.checked},
                    })
                  }
                  className="accent-[#7A241D]"
                />
                <span>Auto-Update Live Shipping Rates</span>
              </label>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-semibold mb-1">Pickup Location Name</label>
              <input
                value={settings.shiprocket.pickupLocation}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    shiprocket: {...settings.shiprocket, pickupLocation: e.target.value},
                  })
                }
                className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">Pickup PIN Code</label>
              <input
                value={settings.shiprocket.originPinCode}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    shiprocket: {...settings.shiprocket, originPinCode: e.target.value},
                  })
                }
                className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">Length (cm)</label>
              <input
                type="number"
                value={settings.shiprocket.defaultLengthCm ?? 15}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    shiprocket: {...settings.shiprocket, defaultLengthCm: Number(e.target.value || 15)},
                  })
                }
                className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">Breadth (cm)</label>
              <input
                type="number"
                value={settings.shiprocket.defaultBreadthCm ?? 12}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    shiprocket: {...settings.shiprocket, defaultBreadthCm: Number(e.target.value || 12)},
                  })
                }
                className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">Height (cm)</label>
              <input
                type="number"
                value={settings.shiprocket.defaultHeightCm ?? 10}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    shiprocket: {...settings.shiprocket, defaultHeightCm: Number(e.target.value || 10)},
                  })
                }
                className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* All India & Global Courier Partners Grid */}
        <div className="space-y-3">
          {courierPartners.map((cp, idx) => {
            const isConfigured = Boolean(secretStatusMap[cp.id] || cp.secretConfigured);
            return (
              <div key={cp.id} className="p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded ${
                        cp.region === 'india'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-blue-100 text-blue-900'
                      }`}
                    >
                      {cp.region}
                    </span>
                    <input
                      value={cp.name}
                      onChange={(e) => {
                        const next = [...courierPartners];
                        next[idx] = {...cp, name: e.target.value};
                        setSettings({...settings, courierPartners: next});
                      }}
                      className="font-semibold px-2.5 py-1 border border-[#E4D9C8] rounded bg-white min-w-[210px]"
                    />
                    <span
                      className={`px-2 py-0.5 text-[10px] font-semibold rounded ${
                        isConfigured ? 'bg-[#2E6F40]/15 text-[#2E6F40]' : 'bg-white text-[#6B5E52] border border-[#E4D9C8]'
                      }`}
                    >
                      {isConfigured ? 'API Secret Configured' : 'Manual / No Secret Yet'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      value={cp.mode}
                      onChange={(e) => {
                        const next = [...courierPartners];
                        next[idx] = {...cp, mode: e.target.value as 'test' | 'live'};
                        setSettings({...settings, courierPartners: next});
                      }}
                      className="px-2 py-1 border border-[#E4D9C8] rounded bg-white"
                    >
                      <option value="test">Sandbox / Test</option>
                      <option value="live">Production / Live</option>
                    </select>
                    <label className="inline-flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cp.enabled}
                        onChange={(e) => {
                          const next = [...courierPartners];
                          next[idx] = {...cp, enabled: e.target.checked};
                          setSettings({...settings, courierPartners: next});
                        }}
                        className="accent-[#7A241D]"
                      />
                      <span>Enabled</span>
                    </label>
                    <label className="inline-flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cp.autoSyncOrders}
                        onChange={(e) => {
                          const next = [...courierPartners];
                          next[idx] = {...cp, autoSyncOrders: e.target.checked};
                          setSettings({...settings, courierPartners: next});
                        }}
                        className="accent-[#7A241D]"
                      />
                      <span>Auto-Sync Orders</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setSettings({
                          ...settings,
                          courierPartners: courierPartners.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-[#7A241D] cursor-pointer"
                      title="Delete courier partner"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold mb-0.5">
                      {cp.id === 'shiprocket' ? 'Shiprocket Email / Account ID' : 'API Key / Client ID / Merchant Code'}
                    </label>
                    <input
                      value={cp.accountKeyOrId}
                      onChange={(e) => {
                        const next = [...courierPartners];
                        next[idx] = {...cp, accountKeyOrId: e.target.value};
                        setSettings({...settings, courierPartners: next});
                      }}
                      placeholder="Enter public key, client ID, or email"
                      className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold mb-0.5">
                      Tracking URL Template (use {'{awb}'})
                    </label>
                    <input
                      value={cp.trackingUrlTemplate}
                      onChange={(e) => {
                        const next = [...courierPartners];
                        next[idx] = {...cp, trackingUrlTemplate: e.target.value};
                        setSettings({...settings, courierPartners: next});
                      }}
                      placeholder="https://.../tracking/{awb}"
                      className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold mb-0.5 flex items-center gap-1">
                      <KeyRound className="w-3 h-3 text-[#7A241D]" />
                      <span>Server-Only API Secret / Token / Password</span>
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="password"
                        value={secretInputs[cp.id] || ''}
                        onChange={(e) =>
                          setSecretInputs((prev) => ({...prev, [cp.id]: e.target.value}))
                        }
                        placeholder={isConfigured ? '•••••••• (Configured)' : 'Paste secret / password'}
                        className="flex-1 px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                      />
                      <button
                        type="button"
                        disabled={savingSecretId === cp.id}
                        onClick={() => void handleSaveCourierSecret(cp.id)}
                        className="px-2.5 py-1.5 font-semibold text-white bg-[#1F1A16] hover:bg-[#342B24] rounded cursor-pointer shrink-0"
                      >
                        {savingSecretId === cp.id ? 'Saving...' : 'Save Secret'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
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
        <div className="hidden md:grid md:grid-cols-12 gap-2 px-3 text-[11px] font-bold uppercase tracking-wider text-[#6B5E52]">
          <span className="md:col-span-3">Class Name</span>
          <span className="md:col-span-2">Slug</span>
          <span className="md:col-span-2">Surcharge (₹)</span>
          <span className="md:col-span-4">Description</span>
          <span className="md:col-span-1 text-right">Action</span>
        </div>
        <div className="space-y-2.5">
          {settings.shippingClasses.map((sc, idx) => (
            <div key={sc.id} className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
              <div className="md:col-span-3">
                <span className="md:hidden block text-[10px] font-semibold text-[#6B5E52] mb-0.5">Class Name</span>
                <input
                  value={sc.name}
                  onChange={(e) => {
                    const next = [...settings.shippingClasses];
                    next[idx] = {...sc, name: e.target.value};
                    setSettings({...settings, shippingClasses: next});
                  }}
                  placeholder="Class Name"
                  className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                />
              </div>
              <div className="md:col-span-2">
                <span className="md:hidden block text-[10px] font-semibold text-[#6B5E52] mb-0.5">Slug</span>
                <input
                  value={sc.slug}
                  onChange={(e) => {
                    const next = [...settings.shippingClasses];
                    next[idx] = {...sc, slug: e.target.value};
                    setSettings({...settings, shippingClasses: next});
                  }}
                  placeholder="slug"
                  className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white font-mono-tabular"
                />
              </div>
              <div className="md:col-span-2">
                <span className="md:hidden block text-[10px] font-semibold text-[#6B5E52] mb-0.5">Surcharge (₹)</span>
                <input
                  type="number"
                  value={sc.surcharge}
                  onChange={(e) => {
                    const next = [...settings.shippingClasses];
                    next[idx] = {...sc, surcharge: Number(e.target.value || 0)};
                    setSettings({...settings, shippingClasses: next});
                  }}
                  placeholder="Surcharge ₹"
                  className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white tabular-nums"
                />
              </div>
              <div className="md:col-span-4">
                <span className="md:hidden block text-[10px] font-semibold text-[#6B5E52] mb-0.5">Description</span>
                <input
                  value={sc.description}
                  onChange={(e) => {
                    const next = [...settings.shippingClasses];
                    next[idx] = {...sc, description: e.target.value};
                    setSettings({...settings, shippingClasses: next});
                  }}
                  placeholder="Description"
                  className="w-full px-2.5 py-1.5 border border-[#E4D9C8] rounded bg-white"
                />
              </div>
              <div className="md:col-span-1 flex md:justify-end">
                <button
                  type="button"
                  aria-label="Delete shipping class"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      shippingClasses: settings.shippingClasses.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-[#7A241D] cursor-pointer p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
