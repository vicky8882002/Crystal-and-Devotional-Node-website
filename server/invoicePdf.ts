import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import type {
  InvoicePdfFontFamily,
  InvoiceSettingsConfig,
  Order,
  StoreSettings,
} from '../src/lib/storeTypes.ts';

function resolveLocalImagePath(
  url: string | undefined,
  uploadsDir: string,
  assetsDir: string,
): string | null {
  if (!url) return null;
  if (url.startsWith('/uploads/')) {
    const rel = path.basename(url);
    const full = path.resolve(uploadsDir, rel);
    if (full.startsWith(uploadsDir + path.sep) && fs.existsSync(full)) return full;
  }
  if (url.startsWith('/src/assets/images/')) {
    const rel = path.basename(url);
    const full = path.resolve(assetsDir, rel);
    if (full.startsWith(assetsDir + path.sep) && fs.existsSync(full)) return full;
  }
  return null;
}

function getPdfFontPair(family: InvoicePdfFontFamily = 'Helvetica'): {
  regular: string;
  bold: string;
  italic: string;
} {
  if (family === 'Times-Roman') {
    return {regular: 'Times-Roman', bold: 'Times-Bold', italic: 'Times-Italic'};
  }
  if (family === 'Courier') {
    return {regular: 'Courier', bold: 'Courier-Bold', italic: 'Courier-Oblique'};
  }
  return {regular: 'Helvetica', bold: 'Helvetica-Bold', italic: 'Helvetica-Oblique'};
}

function safeHexColor(val: string | undefined, fallback: string): string {
  const clean = (val || '').trim();
  return /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(clean) ? clean : fallback;
}

export function generateOrderInvoicePdfBuffer(
  order: Order,
  settings: StoreSettings,
  uploadsDir: string,
  assetsDir: string,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({size: 'A4', margin: 42});
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    const inv: InvoiceSettingsConfig = settings.invoice;
    const prefix = inv.invoicePrefix ?? 'INV-';
    const suffix = inv.invoiceSuffix ?? '';
    const formattedInvoiceNumber = `${prefix}${order.orderNumber}${suffix}`;
    const brandName = (inv.storeLegalName || settings.websiteName || 'Advitya Sanatani Store').trim();
    const displayWebsite = (settings.websiteName || 'Advitya Sanatani Store').trim();

    const companyFont = getPdfFontPair(inv.companyNameFont || 'Helvetica');
    const bodyFont = getPdfFontPair(inv.bodyFont || 'Helvetica');

    const headerBg = safeHexColor(inv.headerBgColor, '#1F1A16');
    const headerText = safeHexColor(inv.headerTextColor, '#FAF7F2');
    const accentColor = safeHexColor(inv.accentColor, '#7A241D');
    const highlightColor = safeHexColor(inv.highlightColor, '#E8C67A');
    const bodyTextColor = safeHexColor(inv.bodyTextColor, '#1F1A16');
    const promoBgColor = safeHexColor(inv.promoBgColor, '#F8F2E6');

    const logoPath = resolveLocalImagePath(settings.homepage.brandLogoUrl, uploadsDir, assetsDir);
    const titleOffsetX = logoPath ? 116 : 56;
    const rightColStart = 358;
    const availableBrandWidth = rightColStart - titleOffsetX - 12;

    // Auto-fit company name font size so even long company names cleanly fit inside header width & max 2 lines
    const maxFont = Math.min(24, Math.max(10, Number(inv.companyNameMaxFontSize || 18)));
    let fittedFontSize = maxFont;
    doc.font(companyFont.bold);
    while (fittedFontSize > 9.5) {
      doc.fontSize(fittedFontSize);
      const h = doc.heightOfString(brandName, {width: availableBrandWidth});
      if (h <= 34) break;
      fittedFontSize -= 0.5;
    }
    doc.fontSize(fittedFontSize);
    const brandTextHeight = doc.heightOfString(brandName, {width: availableBrandWidth});
    const taglineText = settings.websiteTagline || 'TAX INVOICE / ORDER RECEIPT';
    const headerHeight = Math.max(78, Math.ceil(brandTextHeight + 46));

    // Top Header Banner
    doc.rect(42, 42, 511, headerHeight).fill(headerBg);
    if (logoPath) {
      try {
        doc.image(logoPath, 54, 42 + Math.max(12, (headerHeight - 50) / 2), {fit: [50, 50]});
      } catch {
        // Ignore unsupported image format in PDF header
      }
    }

    doc
      .fillColor(headerText)
      .font(companyFont.bold)
      .fontSize(fittedFontSize)
      .text(brandName, titleOffsetX, 54, {width: availableBrandWidth});

    const taglineY = Math.max(54 + brandTextHeight + 4, 80);
    doc
      .fillColor(highlightColor)
      .font(bodyFont.regular)
      .fontSize(8.5)
      .text(taglineText, titleOffsetX, taglineY, {width: availableBrandWidth});

    doc
      .fillColor(headerText)
      .font(bodyFont.bold)
      .fontSize(13)
      .text('TAX INVOICE', rightColStart, 54, {width: 180, align: 'right'});
    doc
      .fillColor(headerText)
      .font(bodyFont.regular)
      .fontSize(8.5)
      .text(`Invoice #: ${formattedInvoiceNumber}`, rightColStart - 20, 74, {
        width: 200,
        align: 'right',
      })
      .text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`, rightColStart, 88, {
        width: 180,
        align: 'right',
      });

    // Store Details & Customer Billing Address
    let y = 42 + headerHeight + 16;
    doc.fillColor('#6B5E52').font(bodyFont.bold).fontSize(8).text('SOLD BY / STORE DETAILS', 42, y);
    doc.text('BILL TO / SHIPPING ADDRESS', 310, y);
    y += 14;

    doc
      .fillColor(bodyTextColor)
      .font(companyFont.bold)
      .fontSize(10.5)
      .text(displayWebsite, 42, y, {width: 245});
    doc
      .font(bodyFont.regular)
      .fontSize(8.5)
      .fillColor(bodyTextColor)
      .text(inv.storeAddress || 'Dashashwamedh Road, Varanasi, UP - 221001, India', 42, doc.y + 3, {
        width: 245,
      });

    let sellerMetaY = doc.y + 4;
    if (inv.gstNumber) {
      doc.font(bodyFont.bold).text(`GSTIN: ${inv.gstNumber}`, 42, sellerMetaY);
      sellerMetaY += 12;
    }
    if (inv.panNumber) {
      doc.font(bodyFont.regular).text(`PAN: ${inv.panNumber}`, 42, sellerMetaY);
      sellerMetaY += 12;
    }
    doc.font(bodyFont.regular).text(`Email: ${inv.supportEmail || settings.email.fromEmail}`, 42, sellerMetaY);
    sellerMetaY += 12;
    if (inv.supportPhone) {
      doc.text(`Phone: ${inv.supportPhone}`, 42, sellerMetaY);
      sellerMetaY += 12;
    }

    doc
      .fillColor(bodyTextColor)
      .font(bodyFont.bold)
      .fontSize(10)
      .text(order.customerName, 310, y, {width: 240});
    doc
      .font(bodyFont.regular)
      .fontSize(8.5)
      .fillColor(bodyTextColor)
      .text(
        `${order.address}\n${order.city}${order.state ? `, ${order.state}` : ''} - ${order.pinCode}\n${order.country || 'India'}\nPhone: ${order.phone}${order.email ? `\nEmail: ${order.email}` : ''}`,
        310,
        doc.y + 3,
        {width: 240},
      );

    y = Math.max(sellerMetaY + 12, doc.y + 18);

    // Order Metadata Strip
    doc.rect(42, y, 511, 28).fill('#F3ECE1');
    doc
      .fillColor(bodyTextColor)
      .font(bodyFont.bold)
      .fontSize(8.5)
      .text(`Order No: ${order.orderNumber}`, 52, y + 9)
      .text(`Payment: ${order.paymentGatewayName}`, 185, y + 9)
      .text(`Status: ${order.status.toUpperCase()}`, 375, y + 9)
      .text('Currency: INR', 475, y + 9);

    y += 40;

    // Table Header
    doc.rect(42, y, 511, 22).fill(accentColor);
    doc
      .fillColor(headerText)
      .font(bodyFont.bold)
      .fontSize(8.5)
      .text('Item & Variant', 50, y + 6, {width: 235})
      .text('SKU', 290, y + 6, {width: 75})
      .text('Qty', 368, y + 6, {width: 32, align: 'right'})
      .text('Price', 405, y + 6, {width: 68, align: 'right'})
      .text('Total', 478, y + 6, {width: 68, align: 'right'});

    y += 26;

    // Line items
    for (let i = 0; i < order.items.length; i++) {
      const item = order.items[i];
      if (i % 2 === 1) {
        doc.rect(42, y - 3, 511, 26).fill('#FAF7F2');
      }
      doc
        .fillColor(bodyTextColor)
        .font(bodyFont.bold)
        .fontSize(8.5)
        .text(item.productName, 50, y, {width: 235});
      doc
        .fillColor('#6B5E52')
        .font(bodyFont.regular)
        .fontSize(7.5)
        .text(item.variantLabel || 'Standard', 50, y + 11, {width: 235});

      doc
        .fillColor(bodyTextColor)
        .font(bodyFont.regular)
        .fontSize(8)
        .text(item.sku || '-', 290, y + 3, {width: 75})
        .text(String(item.quantity), 368, y + 3, {width: 32, align: 'right'})
        .text(item.isFreeGift ? 'FREE' : `Rs. ${item.unitPrice.toFixed(0)}`, 405, y + 3, {
          width: 68,
          align: 'right',
        })
        .font(bodyFont.bold)
        .text(item.isFreeGift ? 'FREE' : `Rs. ${item.lineTotal.toFixed(0)}`, 478, y + 3, {
          width: 68,
          align: 'right',
        });

      y += 28;
      if (y > 680) {
        doc.addPage();
        y = 48;
      }
    }

    // Totals block
    y += 8;
    doc.moveTo(42, y).lineTo(553, y).stroke('#E4D9C8');
    y += 12;

    const addSummaryRow = (label: string, val: string, bold = false, color = bodyTextColor) => {
      doc
        .fillColor(color)
        .font(bold ? bodyFont.bold : bodyFont.regular)
        .fontSize(bold ? 10 : 8.5)
        .text(label, 315, y, {width: 145, align: 'right'})
        .text(val, 465, y, {width: 82, align: 'right'});
      y += bold ? 16 : 13;
    };

    addSummaryRow('Items Subtotal:', `Rs. ${order.subtotal.toFixed(0)}`);
    if (order.couponDiscount && order.couponDiscount > 0) {
      addSummaryRow(
        `Coupon (${order.couponCode || 'PROMO'}):`,
        `- Rs. ${order.couponDiscount.toFixed(0)}`,
        false,
        '#2E6F40',
      );
    }
    addSummaryRow(
      'Shipping Fee:',
      order.shippingFee > 0 ? `Rs. ${order.shippingFee.toFixed(0)}` : 'Free',
    );
    if (order.taxAmount && order.taxAmount > 0) {
      addSummaryRow(
        `GST / Tax (${order.taxBreakdownLabel || 'Applied'}):`,
        `Rs. ${order.taxAmount.toFixed(0)}`,
      );
    }
    if (order.refundedAmount && order.refundedAmount > 0) {
      addSummaryRow('Refunded Amount:', `- Rs. ${order.refundedAmount.toFixed(0)}`, false, accentColor);
    }
    y += 2;
    addSummaryRow('Grand Total:', `Rs. ${order.totalAmount.toFixed(0)}`, true, accentColor);

    // Comments & Signature Row
    y += 12;
    if (y > 660) {
      doc.addPage();
      y = 48;
    }

    const leftStartY = y;
    if (inv.invoiceComments) {
      doc.fillColor('#6B5E52').font(bodyFont.bold).fontSize(8).text('NOTES & TERMS', 42, leftStartY);
      doc
        .fillColor(bodyTextColor)
        .font(bodyFont.regular)
        .fontSize(8)
        .text(inv.invoiceComments, 42, leftStartY + 12, {width: 270});
    }

    // Authorized Signature on the right
    doc
      .fillColor('#6B5E52')
      .font(bodyFont.bold)
      .fontSize(8)
      .text(`For ${brandName}`, 320, leftStartY, {width: 230, align: 'right'});

    const sigImg = resolveLocalImagePath(inv.signatureImageUrl, uploadsDir, assetsDir);
    let sigTextY = leftStartY + 22;
    if (sigImg) {
      try {
        doc.image(sigImg, 440, leftStartY + 16, {fit: [105, 40]});
        sigTextY = leftStartY + 60;
      } catch {
        // Fallback to text signature
      }
    } else if (inv.signatureText) {
      doc
        .fillColor(accentColor)
        .font(companyFont.italic)
        .fontSize(15)
        .text(inv.signatureText, 360, leftStartY + 22, {width: 190, align: 'right'});
      sigTextY = leftStartY + 44;
    }

    doc
      .fillColor(bodyTextColor)
      .font(bodyFont.bold)
      .fontSize(8)
      .text(inv.signatoryName || 'Authorized Signatory', 360, sigTextY, {
        width: 190,
        align: 'right',
      });

    y = Math.max(doc.y + 18, sigTextY + 24);

    // Promotional Offer Banner Box
    if (inv.promotionalOfferTitle || inv.promotionalOfferDetails) {
      doc.rect(42, y, 511, 48).fill(promoBgColor).stroke(highlightColor);
      doc
        .fillColor(accentColor)
        .font(bodyFont.bold)
        .fontSize(9)
        .text(inv.promotionalOfferTitle || 'Exclusive Devotee Offer', 54, y + 9, {width: 486});
      doc
        .fillColor(bodyTextColor)
        .font(bodyFont.regular)
        .fontSize(8)
        .text(inv.promotionalOfferDetails || '', 54, y + 23, {width: 486});
      y += 60;
    }

    // Footer with Social Media Links & Contact
    const socialParts: string[] = [];
    if (inv.socialInstagram) socialParts.push(`Instagram: ${inv.socialInstagram}`);
    if (inv.socialFacebook) socialParts.push(`Facebook: ${inv.socialFacebook}`);
    if (inv.socialYoutube) socialParts.push(`YouTube: ${inv.socialYoutube}`);
    if (inv.socialWhatsapp) socialParts.push(`WhatsApp: ${inv.socialWhatsapp}`);

    doc.moveTo(42, y).lineTo(553, y).stroke('#E4D9C8');
    doc
      .fillColor('#6B5E52')
      .font(bodyFont.regular)
      .fontSize(7.5)
      .text(
        `${displayWebsite} · ${inv.supportEmail || settings.email.fromEmail}${inv.supportPhone ? ` · ${inv.supportPhone}` : ''}`,
        42,
        y + 8,
        {width: 511, align: 'center'},
      );
    if (socialParts.length > 0) {
      doc.text(socialParts.join('   |   '), 42, y + 20, {width: 511, align: 'center'});
    }

    doc.end();
  });
}
