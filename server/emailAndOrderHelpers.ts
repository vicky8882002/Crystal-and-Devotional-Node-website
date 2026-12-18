import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_EMAIL_LAYOUT_CONFIG,
  DEFAULT_EMAIL_TEMPLATES,
  sanitizeEmailLayoutConfig,
  type EmailTestScenarioId,
} from '../src/lib/emailLayoutPresets.ts';
import {
  applyCustomShortcodesToText,
  extractShortcodeKey,
  sanitizeCustomShortcodes,
} from '../src/lib/shortcodesCatalog.ts';
import {
  DEFAULT_COURIER_PARTNERS,
  ORDER_STATUS_LABELS,
  type EmailDispatchLog,
  type EmailTemplateLayoutConfig,
  type Order,
  type OrderLineItem,
  type OrderNote,
  type OrderStatus,
  type Product,
  type StoreSettings,
} from '../src/lib/storeTypes.ts';
import {getUploadedFileFromSqlite} from './sqliteStore.ts';
import type {SmsDispatchLog} from '../src/lib/smsProviders.ts';
import {sendOrderSms} from './smsDispatcher.ts';

export interface EmailAttachmentPayload {
  filename: string;
  content: Buffer;
  cid: string;
  contentType: string;
}

export interface EmailRenderDatabaseView {
  products: Product[];
  orders: Order[];
  settings: StoreSettings;
}

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafePublicHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function appendOrderNote(
  order: Order,
  entry: {
    author?: string;
    message: string;
    visibility?: 'private' | 'customer';
    eventType?: string;
    createdAt?: string;
  },
): OrderNote {
  order.notes = order.notes || [];
  const note: OrderNote = {
    id: `note-${crypto.randomUUID().slice(0, 8)}`,
    author: (entry.author || 'Admin').trim().slice(0, 60),
    message: entry.message.trim().slice(0, 1200),
    visibility: entry.visibility === 'customer' ? 'customer' : 'private',
    ...(entry.eventType ? {eventType: entry.eventType} : {}),
    createdAt: entry.createdAt || new Date().toISOString(),
  };
  order.notes.unshift(note);
  if (order.notes.length > 250) {
    order.notes = order.notes.slice(0, 250);
  }
  return note;
}

function buildSvgFallbackBuffer(label: string, accentHex: string): {
  buffer: Buffer;
  mimeType: string;
  ext: string;
} {
  const letters =
    String(label || 'P')
      .replace(/[^a-zA-Z0-9 ]/g, '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'AS';
  const safeAccent = /^#[0-9a-fA-F]{3,8}$/.test(accentHex) ? accentHex : '#7A241D';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="12" fill="#F8F2E6" stroke="${safeAccent}" stroke-width="3"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="Georgia,serif" font-size="30" font-weight="bold" fill="${safeAccent}">${escapeHtml(letters)}</text></svg>`;
  return {
    buffer: Buffer.from(svg, 'utf8'),
    mimeType: 'image/svg+xml',
    ext: 'svg',
  };
}

function detectMimeFromExt(ext: string): string {
  const lower = ext.toLowerCase();
  if (lower === '.png') return 'image/png';
  if (lower === '.gif') return 'image/gif';
  if (lower === '.webp') return 'image/webp';
  if (lower === '.svg') return 'image/svg+xml';
  return 'image/jpeg';
}

export function resolveLocalProductThumbnail(
  rawImageUrl: string,
  dirs: {dataDir: string; uploadsDir: string; assetsImagesDir: string},
  fallbackLabel: string,
  accentColor = '#7A241D',
): {buffer: Buffer; mimeType: string; ext: string} {
  const raw = String(rawImageUrl || '').trim();

  // 1. Direct data URI
  const dataUriMatch = raw.match(/^data:(image\/(?:png|jpeg|jpg|gif|webp));base64,([A-Za-z0-9+/=]+)$/i);
  if (dataUriMatch) {
    try {
      const buf = Buffer.from(dataUriMatch[2], 'base64');
      if (buf.length > 0 && buf.length <= 600_000) {
        const mimeType = dataUriMatch[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : dataUriMatch[1].toLowerCase();
        const ext = mimeType.split('/')[1] || 'jpg';
        return {buffer: buf, mimeType, ext};
      }
    } catch {
      // fall through
    }
  }

  // Strip query string if any
  const cleanPath = raw.split('?')[0].split('#')[0];

  // 2. Local /uploads/ or /api/uploads/
  if (cleanPath.startsWith('/uploads/') || cleanPath.startsWith('/api/uploads/')) {
    const safeName = path.basename(cleanPath);
    if (safeName && safeName !== '.' && safeName !== '..') {
      const diskPath = path.resolve(dirs.uploadsDir, safeName);
      if (diskPath.startsWith(dirs.uploadsDir + path.sep) && fs.existsSync(diskPath)) {
        try {
          if (fs.statSync(diskPath).isFile()) {
            const buf = fs.readFileSync(diskPath);
            if (buf.length > 0 && buf.length <= 900_000) {
              const ext = path.extname(safeName) || '.jpg';
              return {buffer: buf, mimeType: detectMimeFromExt(ext), ext: ext.replace(/^\./, '')};
            }
          }
        } catch {
          // check sqlite fallback
        }
      }
      const vault = getUploadedFileFromSqlite(dirs.dataDir, safeName);
      if (vault && vault.buffer && vault.buffer.length > 0 && vault.buffer.length <= 900_000) {
        const ext = path.extname(safeName) || '.jpg';
        return {
          buffer: vault.buffer,
          mimeType: vault.mimeType || detectMimeFromExt(ext),
          ext: ext.replace(/^\./, ''),
        };
      }
    }
  }

  // 3. Local bundled /src/assets/images/ or /assets/
  if (cleanPath.startsWith('/src/assets/images/') || cleanPath.startsWith('/assets/')) {
    const safeName = path.basename(cleanPath);
    if (safeName && safeName !== '.' && safeName !== '..') {
      const assetPath = path.resolve(dirs.assetsImagesDir, safeName);
      if (assetPath.startsWith(dirs.assetsImagesDir + path.sep) && fs.existsSync(assetPath)) {
        try {
          if (fs.statSync(assetPath).isFile()) {
            const buf = fs.readFileSync(assetPath);
            if (buf.length > 0 && buf.length <= 900_000) {
              const ext = path.extname(safeName) || '.jpg';
              return {buffer: buf, mimeType: detectMimeFromExt(ext), ext: ext.replace(/^\./, '')};
            }
          }
        } catch {
          // fallback below
        }
      }
    }
  }

  // 4. Local compact SVG badge (NEVER renders an external website image URL)
  return buildSvgFallbackBuffer(fallbackLabel, accentColor);
}

export function interpolateEmailVars(
  template: string,
  vars: Record<string, string>,
  customShortcodes?: StoreSettings['customShortcodes'],
): string {
  let out = String(template || '');
  if (Array.isArray(customShortcodes) && customShortcodes.length > 0) {
    out = applyCustomShortcodesToText(out, customShortcodes);
  }
  for (const [k, v] of Object.entries(vars)) {
    const token = `{{${k}}}`;
    if (out.includes(token)) {
      out = out.split(token).join(String(v ?? ''));
    }
  }
  return out;
}

function formatInrPlain(amount: number): string {
  const n = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${n.toLocaleString('en-IN')}`;
}

export function getTemplateForStatusOrScenario(
  settings: StoreSettings,
  scenario: string,
): {subjectTpl: string; bodyTpl: string; statusBadgeLabel: string; badgeBg: string} {
  const tpl = {...DEFAULT_EMAIL_TEMPLATES, ...(settings.email?.templates || {})};
  switch (scenario) {
    case 'order_confirmation':
      return {
        subjectTpl: tpl.newOrderSubject,
        bodyTpl: tpl.newOrderBody,
        statusBadgeLabel: 'Order Confirmed',
        badgeBg: '#2E6F40',
      };
    case 'pending':
      return {
        subjectTpl: tpl.pendingSubject || DEFAULT_EMAIL_TEMPLATES.pendingSubject!,
        bodyTpl: tpl.pendingBody || DEFAULT_EMAIL_TEMPLATES.pendingBody!,
        statusBadgeLabel: 'Pending Payment',
        badgeBg: '#B45309',
      };
    case 'on_hold':
      return {
        subjectTpl: tpl.onHoldSubject || DEFAULT_EMAIL_TEMPLATES.onHoldSubject!,
        bodyTpl: tpl.onHoldBody || DEFAULT_EMAIL_TEMPLATES.onHoldBody!,
        statusBadgeLabel: 'On Hold',
        badgeBg: '#9A6F26',
      };
    case 'processing':
      return {
        subjectTpl: tpl.processingSubject,
        bodyTpl: tpl.processingBody,
        statusBadgeLabel: 'Processing',
        badgeBg: '#1D4ED8',
      };
    case 'shipped':
      return {
        subjectTpl: tpl.shippedSubject || DEFAULT_EMAIL_TEMPLATES.shippedSubject!,
        bodyTpl: tpl.shippedBody || DEFAULT_EMAIL_TEMPLATES.shippedBody!,
        statusBadgeLabel: 'Shipped & Dispatched',
        badgeBg: '#2E6F40',
      };
    case 'delivered':
      return {
        subjectTpl: tpl.completedSubject,
        bodyTpl: tpl.completedBody,
        statusBadgeLabel: 'Delivered',
        badgeBg: '#15803D',
      };
    case 'cancelled':
      return {
        subjectTpl: tpl.cancelledSubject || DEFAULT_EMAIL_TEMPLATES.cancelledSubject!,
        bodyTpl: tpl.cancelledBody || DEFAULT_EMAIL_TEMPLATES.cancelledBody!,
        statusBadgeLabel: 'Cancelled',
        badgeBg: '#991B1B',
      };
    case 'refunded':
      return {
        subjectTpl: tpl.refundSubject,
        bodyTpl: tpl.refundBody,
        statusBadgeLabel: 'Full Refund Processed',
        badgeBg: '#7A241D',
      };
    case 'partial_refund':
      return {
        subjectTpl: tpl.partialRefundSubject || DEFAULT_EMAIL_TEMPLATES.partialRefundSubject!,
        bodyTpl: tpl.partialRefundBody || DEFAULT_EMAIL_TEMPLATES.partialRefundBody!,
        statusBadgeLabel: 'Partial Refund Processed',
        badgeBg: '#7A241D',
      };
    case 'failed':
    case 'payment_failed':
      return {
        subjectTpl: tpl.failedSubject || DEFAULT_EMAIL_TEMPLATES.failedSubject!,
        bodyTpl: tpl.failedBody || DEFAULT_EMAIL_TEMPLATES.failedBody!,
        statusBadgeLabel: 'Order / Payment Failed',
        badgeBg: '#B91C1C',
      };
    case 'upi_verified':
      return {
        subjectTpl: 'UPI Payment Verified for {{orderNumber}} — {{storeName}}',
        bodyTpl:
          'Namaste {{customerName}}, your BHIM UPI payment (Txn ID: {{upiTransactionId}}) for order {{orderNumber}} has been verified. We are preparing your order now.',
        statusBadgeLabel: 'UPI Payment Verified',
        badgeBg: '#2E6F40',
      };
    case 'upi_rejected':
      return {
        subjectTpl: 'Action Required: UPI Verification Update for {{orderNumber}} — {{storeName}}',
        bodyTpl:
          'Namaste {{customerName}}, we could not confirm the submitted UPI Transaction ID ({{upiTransactionId}}) for order {{orderNumber}}. Please reply with a screenshot or corrected UTR.',
        statusBadgeLabel: 'UPI Verification Rejected',
        badgeBg: '#B91C1C',
      };
    case 'review_verification':
      return {
        subjectTpl: 'Share Your Verified Review for {{orderNumber}} — {{storeName}}',
        bodyTpl:
          'Namaste {{customerName}}, we hope your sacred items from {{orderNumber}} arrived safely! Please take a moment to rate the products below.',
        statusBadgeLabel: 'Review Invitation',
        badgeBg: '#9A6F26',
      };
    case 'product_alert':
      return {
        subjectTpl: 'Sacred Arrival & Restock Alert — {{storeName}}',
        bodyTpl:
          'Namaste {{customerName}}, items you subscribed to are now available at {{storeName}}.',
        statusBadgeLabel: 'Product Alert',
        badgeBg: '#7A241D',
      };
    case 'custom_order_email':
    default:
      return {
        subjectTpl: tpl.manualEditSubject,
        bodyTpl: tpl.manualEditBody,
        statusBadgeLabel: 'Order Update',
        badgeBg: '#7A241D',
      };
  }
}

export function renderBrandedOrderEmail(params: {
  db: EmailRenderDatabaseView;
  dirs: {dataDir: string; uploadsDir: string; assetsImagesDir: string};
  order: Order;
  scenario: string;
  customSubject?: string;
  customBody?: string;
  customTestNote?: string;
  extraTextLines?: string[];
  renderMode?: 'cid' | 'inline_data';
  layoutOverride?: Partial<EmailTemplateLayoutConfig>;
}): {
  subject: string;
  text: string;
  html: string;
  attachments: EmailAttachmentPayload[];
} {
  const {db, dirs, order, scenario} = params;
  const storeName = (db.settings.websiteName || 'Advitya Sanatani Store').trim();
  const supportEmail = (
    db.settings.email?.replyToEmail ||
    db.settings.email?.fromEmail ||
    'orders@advityasanatani.in'
  ).trim();
  const layout = sanitizeEmailLayoutConfig(
    params.layoutOverride || db.settings.email?.emailLayout || DEFAULT_EMAIL_LAYOUT_CONFIG,
  );
  const tplMeta = getTemplateForStatusOrScenario(db.settings, scenario);

  const enabledCustomShortcodes = sanitizeCustomShortcodes(db.settings.customShortcodes).filter(
    (c) => c.enabled !== false,
  );
  const supportPhone = String(db.settings.invoice?.supportPhone || '').trim();
  const orderDateStr = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '';
  const subtotalNum = Number(order.subtotal ?? order.totalAmount ?? 0);
  const shippingNum = Number(order.shippingFee ?? 0);
  const discountNum = Number(order.couponDiscount ?? 0);

  const vars: Record<string, string> = {
    orderNumber: order.orderNumber || '',
    customerName: order.customerName || 'Devotee',
    totalAmount: String(Math.round(order.totalAmount || 0)),
    subtotal: formatInrPlain(subtotalNum),
    shippingFee: shippingNum > 0 ? formatInrPlain(shippingNum) : 'Free',
    discountAmount: formatInrPlain(discountNum),
    paymentMethod: String(order.paymentMethod || '').toUpperCase(),
    orderDate: orderDateStr,
    storeName,
    websiteName: storeName,
    supportEmail,
    supportPhone,
    status: ORDER_STATUS_LABELS[order.status] || order.status,
    statusLabel: tplMeta.statusBadgeLabel,
    courierName: order.shipment?.courierName || order.shippingMethodName || 'Courier Partner',
    awbCode: order.shipment?.awbCode || 'Pending AWB',
    trackingUrl: order.shipment?.trackingUrl || '',
    upiTransactionId: order.upiTransactionId || 'N/A',
  };
  for (const sc of enabledCustomShortcodes) {
    const key = extractShortcodeKey(sc.code);
    if (key && !(key in vars)) {
      vars[key] = sc.value ?? '';
    }
  }

  const subject = interpolateEmailVars(
    params.customSubject?.trim() || tplMeta.subjectTpl,
    vars,
    enabledCustomShortcodes,
  );
  const bodyLead = interpolateEmailVars(
    params.customBody?.trim() || tplMeta.bodyTpl,
    vars,
    enabledCustomShortcodes,
  );
  const renderMode = params.renderMode || 'cid';

  // Resolve local embedded thumbnails WITHOUT any link to the website
  const attachments: EmailAttachmentPayload[] = [];
  const itemRowsHtml = order.items
    .map((item: OrderLineItem, idx: number) => {
      const matchedProduct = db.products.find((p) => p.id === item.productId);
      const imgSource = item.imageUrl || matchedProduct?.imageUrl || '';
      const thumb = resolveLocalProductThumbnail(
        imgSource,
        dirs,
        item.productName,
        layout.accentColor,
      );
      let imgSrcAttr = '';
      if (layout.showProductThumbnails !== false) {
        if (renderMode === 'cid') {
          const cid = `prod-thumb-${idx}-${crypto.randomBytes(3).toString('hex')}@order.local`;
          attachments.push({
            filename: `item-${idx + 1}.${thumb.ext || 'jpg'}`,
            content: thumb.buffer,
            cid,
            contentType: thumb.mimeType,
          });
          imgSrcAttr = `cid:${cid}`;
        } else {
          imgSrcAttr = `data:${thumb.mimeType};base64,${thumb.buffer.toString('base64')}`;
        }
      }

      return `
        <tr>
          ${
            layout.showProductThumbnails !== false
              ? `<td style="padding:10px 8px;border-bottom:1px solid #EAE0D0;width:58px;vertical-align:middle;">
                   <img src="${imgSrcAttr}" width="48" height="48" alt="${escapeHtml(item.productName)}" style="display:block;width:48px;height:48px;object-fit:contain;background:#FAF7F2;border-radius:6px;border:1px solid #E4D9C8;" />
                 </td>`
              : ''
          }
          <td style="padding:10px 8px;border-bottom:1px solid #EAE0D0;vertical-align:middle;">
            <div style="font-weight:600;color:${layout.textColor};font-size:13px;line-height:1.35;">${escapeHtml(item.productName)}</div>
            <div style="color:#6B5E52;font-size:11px;margin-top:2px;">${escapeHtml(item.variantLabel || 'Standard')}${item.sku ? ` · SKU: ${escapeHtml(item.sku)}` : ''}</div>
          </td>
          <td style="padding:10px 8px;border-bottom:1px solid #EAE0D0;text-align:center;font-size:13px;color:${layout.textColor};vertical-align:middle;">${item.quantity}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #EAE0D0;text-align:right;font-weight:600;font-size:13px;color:${layout.textColor};vertical-align:middle;white-space:nowrap;">${item.isFreeGift ? 'FREE' : escapeHtml(formatInrPlain(item.lineTotal))}</td>
        </tr>
      `;
    })
    .join('');

  const headerBlocksHtml = layout.headerBlocks
    .filter((b) => b.enabled)
    .map((b) => {
      const txt = escapeHtml(interpolateEmailVars(b.text, vars, enabledCustomShortcodes));
      const sub = b.subtext
        ? escapeHtml(interpolateEmailVars(b.subtext, vars, enabledCustomShortcodes))
        : '';
      const align = b.align || 'center';
      const blkBg = b.bgColor ? `background-color:${b.bgColor};` : '';
      const blkFg = b.textColor || layout.headerTextColor;
      if (b.type === 'brand_title') {
        return `<div style="text-align:${align};padding:4px 8px;${blkBg}color:${blkFg};"><div style="font-family:Georgia,'Times New Roman',serif;font-size:22px;font-weight:700;letter-spacing:0.02em;">${txt}</div>${sub ? `<div style="font-size:11px;opacity:0.86;margin-top:3px;">${sub}</div>` : ''}</div>`;
      }
      if (b.type === 'logo_badge') {
        return `<div style="text-align:${align};padding:3px 8px;${blkBg}color:${blkFg};"><div style="font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;opacity:0.9;">${txt}</div>${sub ? `<div style="font-size:11px;opacity:0.8;margin-top:2px;">${sub}</div>` : ''}</div>`;
      }
      if (b.type === 'order_badge') {
        return `<div style="text-align:${align};padding:6px 8px;${blkBg}"><span style="display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(255,255,255,0.16);color:${blkFg};font-size:11px;font-weight:700;">${txt}</span>${sub ? `<div style="font-size:11px;color:${blkFg};opacity:0.85;margin-top:4px;">${sub}</div>` : ''}</div>`;
      }
      return `<div style="text-align:${align};padding:4px 8px;${blkBg}color:${blkFg};font-size:12px;"><div style="font-weight:600;">${txt}</div>${sub ? `<div style="font-size:11px;opacity:0.85;margin-top:2px;">${sub}</div>` : ''}</div>`;
    })
    .join('');

  const footerBlocksHtml = layout.footerBlocks
    .filter((b) => b.enabled)
    .map((b) => {
      const txt = escapeHtml(interpolateEmailVars(b.text, vars, enabledCustomShortcodes));
      const sub = b.subtext
        ? escapeHtml(interpolateEmailVars(b.subtext, vars, enabledCustomShortcodes))
        : '';
      const align = b.align || 'center';
      const blkBg = b.bgColor ? `background-color:${b.bgColor};` : '';
      const blkFg = b.textColor || layout.footerTextColor;
      return `<div style="text-align:${align};padding:4px 8px;${blkBg}color:${blkFg};font-size:11px;line-height:1.5;"><div style="font-weight:600;">${txt}</div>${sub ? `<div style="opacity:0.8;margin-top:2px;">${sub}</div>` : ''}</div>`;
    })
    .join('');

  const bodyLinesHtml = bodyLead
    .split(/\n+/)
    .map((line) => `<p style="margin:0 0 10px 0;font-size:14px;line-height:1.6;color:${layout.textColor};">${escapeHtml(line)}</p>`)
    .join('');

  const extraLinesHtml = (params.extraTextLines || [])
    .filter(Boolean)
    .map((line) => `<p style="margin:0 0 6px 0;font-size:13px;line-height:1.5;color:#4A3F35;">${escapeHtml(line)}</p>`)
    .join('');

  const testNoteHtml = params.customTestNote?.trim()
    ? `<div style="margin:14px 0;padding:12px 14px;background:#FFF8EB;border-left:4px solid ${layout.accentColor};border-radius:6px;font-size:12px;color:#4A3F35;">
         <strong style="display:block;margin-bottom:3px;color:${layout.accentColor};">Admin Test Note Included:</strong>
         ${escapeHtml(interpolateEmailVars(params.customTestNote.trim(), vars, enabledCustomShortcodes))}
       </div>`
    : '';

  const trackingHtml = order.shipment
    ? `<div style="margin-top:16px;padding:12px 14px;background:#FAF7F2;border:1px solid #E4D9C8;border-radius:8px;font-size:12px;color:${layout.textColor};">
         <div style="font-weight:700;margin-bottom:4px;">Shipping &amp; Courier Details</div>
         <div>Courier Partner: <strong>${escapeHtml(order.shipment.courierName)}</strong></div>
         <div>AWB / Tracking Code: <strong style="font-family:monospace;">${escapeHtml(order.shipment.awbCode)}</strong></div>
         ${order.shipment.estimatedDays ? `<div>Estimated Delivery: ${escapeHtml(order.shipment.estimatedDays)}</div>` : ''}
       </div>`
    : '';

  const upiHtml =
    order.paymentGatewayId === 'upi_direct' || order.upiTransactionId
      ? `<div style="margin-top:12px;padding:12px 14px;background:#FAF7F2;border:1px solid #E4D9C8;border-radius:8px;font-size:12px;color:${layout.textColor};">
           <div style="font-weight:700;margin-bottom:4px;">BHIM UPI Payment Details</div>
           <div>App: ${escapeHtml(order.upiAppUsed || 'BHIM UPI')} · Status: <strong>${escapeHtml(
             order.paymentVerificationStatus === 'verified'
               ? 'Verified'
               : order.paymentVerificationStatus === 'rejected'
                 ? 'Rejected'
                 : 'Pending Verification (Within 24 hours)',
           )}</strong></div>
           <div>Transaction ID (UTR): <strong style="font-family:monospace;">${escapeHtml(order.upiTransactionId || 'Pending submission')}</strong></div>
         </div>`
      : '';

  const productTableHtml =
    layout.showOrderItemsTable !== false
      ? `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin-top:14px;border:1px solid #E4D9C8;border-radius:8px;overflow:hidden;">
          <thead>
            <tr style="background-color:${layout.tableHeaderBgColor};color:${layout.tableHeaderTextColor};">
              ${
                layout.showProductThumbnails !== false
                  ? `<th align="left" style="padding:10px 8px;font-size:11px;text-transform:uppercase;letter-spacing:0.06em;">Image</th>`
                  : ''
              }
              <th align="left" style="padding:10px 8px;font-size:11px;text-transform:uppercase;letter-spacing:0.06em;">Product</th>
              <th align="center" style="padding:10px 8px;font-size:11px;text-transform:uppercase;letter-spacing:0.06em;">Qty</th>
              <th align="right" style="padding:10px 8px;font-size:11px;text-transform:uppercase;letter-spacing:0.06em;">Price</th>
            </tr>
          </thead>
          <tbody>
            ${itemRowsHtml}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="${layout.showProductThumbnails !== false ? 3 : 2}" style="padding:8px;text-align:right;font-size:12px;color:#6B5E52;">Subtotal</td>
              <td style="padding:8px;text-align:right;font-size:12px;font-weight:600;color:${layout.textColor};">${escapeHtml(formatInrPlain(order.subtotal))}</td>
            </tr>
            <tr>
              <td colspan="${layout.showProductThumbnails !== false ? 3 : 2}" style="padding:4px 8px;text-align:right;font-size:12px;color:#6B5E52;">Shipping${order.shippingMethodName ? ` (${escapeHtml(order.shippingMethodName)})` : ''}</td>
              <td style="padding:4px 8px;text-align:right;font-size:12px;font-weight:600;color:${layout.textColor};">${order.shippingFee > 0 ? escapeHtml(formatInrPlain(order.shippingFee)) : 'FREE'}</td>
            </tr>
            ${
              (order.couponDiscount || 0) > 0
                ? `<tr>
                     <td colspan="${layout.showProductThumbnails !== false ? 3 : 2}" style="padding:4px 8px;text-align:right;font-size:12px;color:#2E6F40;">Discount (${escapeHtml(order.couponCode || 'Promo')})</td>
                     <td style="padding:4px 8px;text-align:right;font-size:12px;font-weight:600;color:#2E6F40;">-${escapeHtml(formatInrPlain(order.couponDiscount || 0))}</td>
                   </tr>`
                : ''
            }
            ${
              (order.taxAmount || 0) > 0
                ? `<tr>
                     <td colspan="${layout.showProductThumbnails !== false ? 3 : 2}" style="padding:4px 8px;text-align:right;font-size:12px;color:#6B5E52;">Tax / GST</td>
                     <td style="padding:4px 8px;text-align:right;font-size:12px;font-weight:600;color:${layout.textColor};">${escapeHtml(formatInrPlain(order.taxAmount || 0))}</td>
                   </tr>`
                : ''
            }
            ${
              (order.refundedAmount || 0) > 0
                ? `<tr>
                     <td colspan="${layout.showProductThumbnails !== false ? 3 : 2}" style="padding:4px 8px;text-align:right;font-size:12px;color:#7A241D;">Refunded</td>
                     <td style="padding:4px 8px;text-align:right;font-size:12px;font-weight:600;color:#7A241D;">-${escapeHtml(formatInrPlain(order.refundedAmount || 0))}</td>
                   </tr>`
                : ''
            }
            <tr style="background:#FAF7F2;">
              <td colspan="${layout.showProductThumbnails !== false ? 3 : 2}" style="padding:10px 8px;text-align:right;font-size:14px;font-weight:700;color:${layout.textColor};border-top:1px solid #DFD3C0;">Order Total</td>
              <td style="padding:10px 8px;text-align:right;font-size:14px;font-weight:700;color:${layout.accentColor};border-top:1px solid #DFD3C0;">${escapeHtml(formatInrPlain(order.totalAmount))}</td>
            </tr>
          </tfoot>
        </table>
      `
      : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background-color:${layout.bodyBgColor};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${layout.textColor};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${layout.bodyBgColor};padding:22px 10px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background-color:${layout.cardBgColor};border:1px solid #E4D9C8;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background-color:${layout.headerBgColor};color:${layout.headerTextColor};padding:20px 22px;">
              ${headerBlocksHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:24px 22px;">
              <div style="margin-bottom:14px;">
                <span style="display:inline-block;padding:4px 10px;border-radius:6px;background:${tplMeta.badgeBg};color:#FFFFFF;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;">
                  ${escapeHtml(tplMeta.statusBadgeLabel)}
                </span>
              </div>
              ${bodyLinesHtml}
              ${extraLinesHtml}
              ${testNoteHtml}
              ${productTableHtml}
              ${trackingHtml}
              ${upiHtml}
              <div style="margin-top:16px;padding-top:12px;border-top:1px solid #F1E9DC;font-size:12px;color:#6B5E52;">
                <strong>Delivery Address:</strong> ${escapeHtml(order.customerName)} · ${escapeHtml(order.address)}, ${escapeHtml(order.city)}${order.state ? `, ${escapeHtml(order.state)}` : ''} — ${escapeHtml(order.pinCode)}
              </div>
            </td>
          </tr>
          <tr>
            <td style="background-color:${layout.footerBgColor};color:${layout.footerTextColor};padding:18px 22px;">
              ${footerBlocksHtml}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const textItems = order.items
    .map(
      (i) =>
        ` - ${i.productName} (${i.variantLabel || 'Standard'}) x ${i.quantity} = ${i.isFreeGift ? 'FREE' : formatInrPlain(i.lineTotal)}`,
    )
    .join('\n');

  const text = [
    subject,
    '',
    bodyLead,
    ...(params.extraTextLines || []),
    ...(params.customTestNote?.trim() ? ['', `Test Note: ${params.customTestNote.trim()}`] : []),
    '',
    'Order Items:',
    textItems,
    `Total: ${formatInrPlain(order.totalAmount)}`,
    order.shipment ? `Courier: ${order.shipment.courierName} | AWB: ${order.shipment.awbCode}` : '',
    '',
    `Warm regards,\n${storeName}`,
  ]
    .filter(Boolean)
    .join('\n');

  return {subject, text, html, attachments};
}

export function buildSampleOrderForScenario(
  db: EmailRenderDatabaseView,
  scenario: EmailTestScenarioId,
): Order {
  const existing = db.orders[0];
  const sampleProducts = db.products.slice(0, 2);
  const fallbackItems: OrderLineItem[] =
    sampleProducts.length > 0
      ? sampleProducts.map((p, idx) => ({
          productId: p.id,
          productName: p.name,
          sku: p.variants[0]?.sku || `SKU-${idx + 1}`,
          variantLabel: p.variants[0]?.label || 'Standard',
          unitPrice: p.salePrice,
          quantity: idx === 0 ? 1 : 2,
          lineTotal: p.salePrice * (idx === 0 ? 1 : 2),
          imageUrl: p.imageUrl,
        }))
      : [
          {
            productId: 'sample-1',
            productName: 'Five-Mukhi Rudraksha Mala (Certified Nepal)',
            sku: 'RUD-5M-01',
            variantLabel: '108 Beads',
            unitPrice: 1299,
            quantity: 1,
            lineTotal: 1299,
            imageUrl: '/src/assets/images/product_nirakar_rudraksha_1796471959626.jpg',
          },
        ];

  const baseOrder: Order = existing
    ? (JSON.parse(JSON.stringify(existing)) as Order)
    : {
        id: 'sample-preview',
        orderNumber: 'ORD-1084',
        customerName: 'Aarav Sharma',
        phone: '+91 9876543210',
        email: 'devotee@example.com',
        address: '42 Vishwanath Gali, Dashashwamedh',
        city: 'Varanasi',
        state: 'Uttar Pradesh',
        country: 'India',
        pinCode: '221001',
        gotraNote: 'Please pack securely with Ganga Jal bottle upright.',
        paymentMethod: 'prepaid',
        paymentGatewayId: 'upi_direct',
        paymentGatewayName: 'BHIM UPI',
        upiAppUsed: 'Google Pay (GPay)',
        upiTransactionId: '412908374612',
        paymentVerificationStatus: 'verified',
        displayCurrency: 'INR',
        items: fallbackItems,
        subtotal: fallbackItems.reduce((s, it) => s + it.lineTotal, 0),
        savings: 150,
        shippingFee: 0,
        taxAmount: 0,
        totalAmount: fallbackItems.reduce((s, it) => s + it.lineTotal, 0),
        refundedAmount: 0,
        status: 'processing',
        createdAt: new Date().toISOString(),
      };

  const statusMap: Partial<Record<EmailTestScenarioId, OrderStatus>> = {
    order_confirmation: 'processing',
    pending: 'pending',
    on_hold: 'on_hold',
    processing: 'processing',
    shipped: 'shipped',
    delivered: 'delivered',
    cancelled: 'cancelled',
    refunded: 'refunded',
    partial_refund: 'partial_refund',
    failed: 'failed',
  };

  if (statusMap[scenario]) {
    baseOrder.status = statusMap[scenario]!;
  }
  if (scenario === 'shipped' || scenario === 'delivered') {
    baseOrder.shipment = baseOrder.shipment || {
      provider: 'Shiprocket',
      carrierId: 'shiprocket',
      shipmentId: 'SHP-99012',
      awbCode: 'AWB847291034',
      courierName: 'Shiprocket · Blue Dart Air',
      estimatedDays: '2–4 business days',
      trackingUrl: 'https://shiprocket.co/tracking/AWB847291034',
      status: scenario === 'delivered' ? 'delivered' : 'in_transit',
      syncedWithLiveApi: true,
    };
  }
  if (scenario === 'partial_refund') {
    baseOrder.refundedAmount = Math.max(100, Math.round(baseOrder.totalAmount * 0.35));
  } else if (scenario === 'refunded') {
    baseOrder.refundedAmount = baseOrder.totalAmount;
  }
  if (scenario === 'upi_verified') {
    baseOrder.paymentGatewayId = 'upi_direct';
    baseOrder.paymentVerificationStatus = 'verified';
    baseOrder.upiTransactionId = baseOrder.upiTransactionId || '412908374612';
  }
  if (scenario === 'upi_rejected') {
    baseOrder.paymentGatewayId = 'upi_direct';
    baseOrder.paymentVerificationStatus = 'rejected';
    baseOrder.upiTransactionId = baseOrder.upiTransactionId || '412908374612';
  }
  return baseOrder;
}

export function renderTestEmailForScenario(params: {
  db: EmailRenderDatabaseView;
  dirs: {dataDir: string; uploadsDir: string; assetsImagesDir: string};
  scenario: EmailTestScenarioId;
  testNote?: string;
  renderMode?: 'cid' | 'inline_data';
  layoutOverride?: Partial<EmailTemplateLayoutConfig>;
}) {
  const sampleOrder = buildSampleOrderForScenario(params.db, params.scenario);
  return renderBrandedOrderEmail({
    db: params.db,
    dirs: params.dirs,
    order: sampleOrder,
    scenario: params.scenario,
    customTestNote: params.testNote,
    renderMode: params.renderMode || 'inline_data',
    layoutOverride: params.layoutOverride,
  });
}

function normalizeCarrierTrackingStatus(rawText: string): {
  orderStatus?: OrderStatus;
  shipmentStatus?: 'scheduled' | 'in_transit' | 'delivered';
} {
  const lower = String(rawText || '').toLowerCase();
  if (!lower) return {};
  if (lower.includes('delivered') && !lower.includes('undelivered') && !lower.includes('rto')) {
    return {orderStatus: 'delivered', shipmentStatus: 'delivered'};
  }
  if (lower.includes('cancel') || lower.includes('rto delivered')) {
    return {orderStatus: 'cancelled', shipmentStatus: 'scheduled'};
  }
  if (lower.includes('on hold') || lower.includes('exception') || lower.includes('undelivered')) {
    return {orderStatus: 'on_hold', shipmentStatus: 'in_transit'};
  }
  if (
    lower.includes('shipped') ||
    lower.includes('transit') ||
    lower.includes('out for delivery') ||
    lower.includes('picked') ||
    lower.includes('dispatched') ||
    lower.includes('manifest')
  ) {
    return {orderStatus: 'shipped', shipmentStatus: 'in_transit'};
  }
  return {};
}

function readCourierSecretsFile(dataDir: string): Record<string, {secret?: string; updatedAt?: string}> {
  try {
    const sf = path.resolve(dataDir, 'courier-secrets.json');
    if (fs.existsSync(sf)) {
      return JSON.parse(fs.readFileSync(sf, 'utf8')) as Record<string, {secret?: string; updatedAt?: string}>;
    }
  } catch {
    // ignore malformed secrets file
  }
  return {};
}

export async function syncOrderWithCourierApi<
  TDb extends EmailRenderDatabaseView & {emailLogs: EmailDispatchLog[]; smsLogs: SmsDispatchLog[]},
>(params: {
  db: TDb;
  dirs: {dataDir: string; uploadsDir: string; assetsImagesDir: string};
  order: Order;
  getShiprocketToken: (db: TDb) => Promise<string | null>;
  dispatchEmail: (
    db: TDb,
    emailParams: {
      to: string;
      subject: string;
      text: string;
      html?: string;
      attachments?: EmailAttachmentPayload[];
      type: EmailDispatchLog['type'];
    },
  ) => Promise<EmailDispatchLog>;
  actorName?: string;
}): Promise<{
  order: Order;
  syncedWithLiveApi: boolean;
  statusChanged: boolean;
  emailSent: boolean;
  summary: string;
}> {
  const {db, dirs, order, getShiprocketToken, dispatchEmail, actorName = 'Courier Sync'} = params;
  const nowIso = new Date().toISOString();

  if (!order.shipment || !order.shipment.awbCode) {
    return {
      order,
      syncedWithLiveApi: false,
      statusChanged: false,
      emailSent: false,
      summary: 'No shipment / AWB tracking code assigned yet.',
    };
  }

  const carrierId = (order.shipment.carrierId || 'shiprocket').toLowerCase();
  const awbCode = order.shipment.awbCode.trim();
  const vault = readCourierSecretsFile(dirs.dataDir);
  const partners = db.settings.courierPartners || DEFAULT_COURIER_PARTNERS;
  const partner = partners.find((p) => p.id.toLowerCase() === carrierId);

  let syncedWithLiveApi = false;
  let carrierStatusText = '';
  let etdText = '';
  let apiDetail = '';

  // 1. Shiprocket AWB Live Tracking
  if (carrierId === 'shiprocket') {
    const srToken = await getShiprocketToken(db);
    if (srToken) {
      try {
        const res = await fetch(
          `https://apiv2.shiprocket.in/v1/external/courier/track/awb/${encodeURIComponent(awbCode)}`,
          {
            headers: {Authorization: `Bearer ${srToken}`, Accept: 'application/json'},
            signal: AbortSignal.timeout(9000),
          },
        );
        if (res.ok) {
          const data = (await res.json()) as {
            tracking_data?: {
              track_status?: number;
              shipment_status?: number;
              etd?: string;
              shipment_track?: Array<{current_status?: string; delivered_date?: string}>;
            };
          };
          syncedWithLiveApi = true;
          const track = data.tracking_data?.shipment_track?.[0];
          carrierStatusText =
            track?.current_status ||
            (data.tracking_data?.shipment_status === 7
              ? 'Delivered'
              : data.tracking_data?.shipment_status === 6
                ? 'Shipped / In Transit'
                : '');
          etdText = data.tracking_data?.etd || '';
          apiDetail = carrierStatusText
            ? `Shiprocket API: ${carrierStatusText}`
            : 'Shiprocket API connected (awaiting scan milestone)';
        } else {
          apiDetail = `Shiprocket HTTP ${res.status}`;
        }
      } catch (err) {
        apiDetail = `Shiprocket timeout/error (${err instanceof Error ? err.message : 'network'})`;
      }
    } else {
      apiDetail = 'Shiprocket credentials not configured in Courier Vault / .env';
    }
  } else if (carrierId === 'delhivery') {
    const token = (process.env.DELHIVERY_API_TOKEN || vault.delhivery?.secret || '').trim();
    if (token) {
      try {
        const res = await fetch(
          `https://track.delhivery.com/api/v1/packages/json/?waybill=${encodeURIComponent(awbCode)}`,
          {
            headers: {Authorization: `Token ${token}`, Accept: 'application/json'},
            signal: AbortSignal.timeout(9000),
          },
        );
        if (res.ok) {
          const data = (await res.json()) as {
            ShipmentData?: Array<{
              Shipment?: {Status?: {Status?: string}; ExpectedDeliveryDate?: string};
            }>;
          };
          syncedWithLiveApi = true;
          const ship = data.ShipmentData?.[0]?.Shipment;
          carrierStatusText = ship?.Status?.Status || '';
          etdText = ship?.ExpectedDeliveryDate || '';
          apiDetail = carrierStatusText
            ? `Delhivery API: ${carrierStatusText}`
            : 'Delhivery API connected (no scan update yet)';
        } else {
          apiDetail = `Delhivery HTTP ${res.status}`;
        }
      } catch (err) {
        apiDetail = `Delhivery error (${err instanceof Error ? err.message : 'network'})`;
      }
    } else {
      apiDetail = 'Delhivery API token not set in Courier Vault';
    }
  } else if (partner && partner.apiEndpoint && (vault[carrierId]?.secret || partner.accountKeyOrId)) {
    const endpoint = partner.apiEndpoint.replace(/\/+$/, '');
    if (isSafePublicHttpsUrl(endpoint)) {
      const secret = (vault[carrierId]?.secret || '').trim();
      try {
        const res = await fetch(
          `${endpoint}/track?awb=${encodeURIComponent(awbCode)}`,
          {
            headers: {
              Accept: 'application/json',
              ...(secret ? {Authorization: `Bearer ${secret}`} : {}),
            },
            signal: AbortSignal.timeout(8000),
          },
        );
        if (res.ok) {
          const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
          syncedWithLiveApi = true;
          carrierStatusText = String(
            data.status || data.current_status || data.tracking_status || '',
          );
          apiDetail = `${partner.name} API: ${carrierStatusText || 'connected'}`;
        } else {
          apiDetail = `${partner.name} API HTTP ${res.status}`;
        }
      } catch {
        apiDetail = `${partner.name} API endpoint did not return JSON tracking data`;
      }
    } else {
      apiDetail = `${partner.name} endpoint skipped (must be public HTTPS)`;
    }
  } else {
    apiDetail = `${order.shipment.courierName}: checked locally (add API credentials under Couriers for live polling)`;
  }

  const normalized = normalizeCarrierTrackingStatus(carrierStatusText);
  const prevStatus = order.status;
  let statusChanged = false;
  let emailSent = false;

  if (normalized.shipmentStatus) {
    order.shipment.status = normalized.shipmentStatus;
  }
  if (etdText) {
    order.shipment.estimatedDays = etdText;
  }
  order.shipment.syncedWithLiveApi = syncedWithLiveApi || order.shipment.syncedWithLiveApi;
  order.shipment.lastSyncedAt = nowIso;
  order.shipment.lastSyncSummary = apiDetail;
  order.shipment.updatedAt = nowIso;

  if (normalized.orderStatus && normalized.orderStatus !== prevStatus) {
    order.status = normalized.orderStatus;
    statusChanged = true;
    if (normalized.orderStatus === 'delivered' && !order.deliveredAt) {
      order.deliveredAt = nowIso;
      if (!order.reviewVerificationToken) {
        order.reviewVerificationToken = crypto.randomBytes(16).toString('hex');
      }
      order.reviewTokenMeta = order.reviewTokenMeta || {clickCount: 0, reviewSubmitted: false};
    }
  }

  order.updatedAt = nowIso;
  appendOrderNote(order, {
    author: actorName,
    message: statusChanged
      ? `Courier tracking synced (${order.shipment.courierName} · ${awbCode}): ${apiDetail}. Status auto-updated from ${ORDER_STATUS_LABELS[prevStatus] || prevStatus} to ${ORDER_STATUS_LABELS[order.status] || order.status}.`
      : `Courier tracking checked (${order.shipment.courierName} · ${awbCode}): ${apiDetail}.`,
    visibility: 'private',
    eventType: 'courier_sync',
    createdAt: nowIso,
  });

  if (
    statusChanged &&
    order.email &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(order.email) &&
    (order.status === 'shipped' ||
      order.status === 'delivered' ||
      order.status === 'on_hold' ||
      order.status === 'cancelled')
  ) {
    const formatted = renderBrandedOrderEmail({
      db,
      dirs,
      order,
      scenario: order.status,
      renderMode: 'cid',
    });
    const log = await dispatchEmail(db, {
      to: order.email,
      subject: formatted.subject,
      text: formatted.text,
      html: formatted.html,
      attachments: formatted.attachments,
      type: 'shipping_update',
    });
    emailSent = log.status === 'sent' || log.status === 'queued_preview';
    appendOrderNote(order, {
      author: 'Auto Emailer',
      message: `Auto-sent "${ORDER_STATUS_LABELS[order.status]}" tracking update email to ${order.email} (${log.status}).`,
      visibility: 'private',
      eventType: 'email_sent',
    });
  }

  if (
    statusChanged &&
    order.phone &&
    (order.status === 'shipped' ||
      order.status === 'delivered' ||
      order.status === 'on_hold' ||
      order.status === 'cancelled')
  ) {
    const smsLog = await sendOrderSms(db, {
      order,
      triggerKey: order.status,
    });
    if (smsLog) {
      appendOrderNote(order, {
        author: 'Auto SMS',
        message: `Auto SMS (${ORDER_STATUS_LABELS[order.status]}) to ${smsLog.to}: ${smsLog.status}.`,
        visibility: 'private',
        eventType: 'sms_sent',
      });
    }
  }

  return {
    order,
    syncedWithLiveApi,
    statusChanged,
    emailSent,
    summary: apiDetail,
  };
}
