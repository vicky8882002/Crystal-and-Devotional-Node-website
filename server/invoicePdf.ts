import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import type {InvoiceSettingsConfig, Order, StoreSettings} from '../src/lib/storeTypes.ts';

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
    const brandName = inv.storeLegalName || settings.websiteName || 'Advitya Sanatani Store';
    const displayWebsite = settings.websiteName || 'Advitya Sanatani Store';

    // Top Header Banner
    doc.rect(42, 42, 511, 78).fill('#1F1A16');
    const logoPath = resolveLocalImagePath(settings.homepage.brandLogoUrl, uploadsDir, assetsDir);
    let titleOffsetX = 58;
    if (logoPath) {
      try {
        doc.image(logoPath, 56, 54, {fit: [52, 52]});
        titleOffsetX = 118;
      } catch {
        // Ignore unsupported image format in PDF header
      }
    }

    doc
      .fillColor('#FAF7F2')
      .font('Helvetica-Bold')
      .fontSize(18)
      .text(brandName, titleOffsetX, 55, {width: 280});
    doc
      .fillColor('#E8C67A')
      .font('Helvetica')
      .fontSize(9)
      .text(settings.websiteTagline || 'TAX INVOICE / ORDER RECEIPT', titleOffsetX, 78, {width: 280});

    doc
      .fillColor('#FAF7F2')
      .font('Helvetica-Bold')
      .fontSize(13)
      .text('TAX INVOICE', 380, 56, {width: 158, align: 'right'});
    doc
      .fillColor('#E4D9C8')
      .font('Helvetica')
      .fontSize(9)
      .text(`Invoice #: INV-${order.orderNumber}`, 360, 74, {width: 178, align: 'right'})
      .text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`, 360, 88, {
        width: 178,
        align: 'right',
      });

    // Store Details & Customer Billing Address
    let y = 136;
    doc.fillColor('#6B5E52').font('Helvetica-Bold').fontSize(8).text('SOLD BY / STORE DETAILS', 42, y);
    doc.text('BILL TO / SHIPPING ADDRESS', 310, y);
    y += 14;

    doc
      .fillColor('#1F1A16')
      .font('Helvetica-Bold')
      .fontSize(10)
      .text(displayWebsite, 42, y, {width: 245});
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#4A3F35')
      .text(inv.storeAddress || 'Dashashwamedh Road, Varanasi, UP - 221001, India', 42, y + 14, {
        width: 245,
      });

    let sellerMetaY = doc.y + 4;
    if (inv.gstNumber) {
      doc.font('Helvetica-Bold').text(`GSTIN: ${inv.gstNumber}`, 42, sellerMetaY);
      sellerMetaY += 12;
    }
    if (inv.panNumber) {
      doc.font('Helvetica').text(`PAN: ${inv.panNumber}`, 42, sellerMetaY);
      sellerMetaY += 12;
    }
    doc.text(`Email: ${inv.supportEmail || settings.email.fromEmail}`, 42, sellerMetaY);
    sellerMetaY += 12;
    if (inv.supportPhone) {
      doc.text(`Phone: ${inv.supportPhone}`, 42, sellerMetaY);
      sellerMetaY += 12;
    }

    doc
      .fillColor('#1F1A16')
      .font('Helvetica-Bold')
      .fontSize(10)
      .text(order.customerName, 310, y, {width: 240});
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#4A3F35')
      .text(
        `${order.address}\n${order.city}${order.state ? `, ${order.state}` : ''} - ${order.pinCode}\n${order.country || 'India'}\nPhone: ${order.phone}${order.email ? `\nEmail: ${order.email}` : ''}`,
        310,
        y + 14,
        {width: 240},
      );

    y = Math.max(sellerMetaY + 12, doc.y + 18);

    // Order Metadata Strip
    doc.rect(42, y, 511, 28).fill('#F3ECE1');
    doc
      .fillColor('#1F1A16')
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text(`Order No: ${order.orderNumber}`, 52, y + 9)
      .text(`Payment: ${order.paymentGatewayName}`, 185, y + 9)
      .text(`Status: ${order.status.toUpperCase()}`, 375, y + 9)
      .text(`Currency: INR`, 475, y + 9);

    y += 40;

    // Table Header
    doc.rect(42, y, 511, 22).fill('#7A241D');
    doc
      .fillColor('#FAF7F2')
      .font('Helvetica-Bold')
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
        .fillColor('#1F1A16')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text(item.productName, 50, y, {width: 235});
      doc
        .fillColor('#6B5E52')
        .font('Helvetica')
        .fontSize(7.5)
        .text(item.variantLabel || 'Standard', 50, y + 11, {width: 235});

      doc
        .fillColor('#4A3F35')
        .font('Helvetica')
        .fontSize(8)
        .text(item.sku || '-', 290, y + 3, {width: 75})
        .text(String(item.quantity), 368, y + 3, {width: 32, align: 'right'})
        .text(item.isFreeGift ? 'FREE' : `Rs. ${item.unitPrice.toFixed(0)}`, 405, y + 3, {
          width: 68,
          align: 'right',
        })
        .font('Helvetica-Bold')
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

    const addSummaryRow = (label: string, val: string, bold = false, color = '#4A3F35') => {
      doc
        .fillColor(color)
        .font(bold ? 'Helvetica-Bold' : 'Helvetica')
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
      addSummaryRow('Refunded Amount:', `- Rs. ${order.refundedAmount.toFixed(0)}`, false, '#7A241D');
    }
    y += 2;
    addSummaryRow('Grand Total:', `Rs. ${order.totalAmount.toFixed(0)}`, true, '#1F1A16');

    // Comments & Signature Row
    y += 12;
    if (y > 660) {
      doc.addPage();
      y = 48;
    }

    const leftStartY = y;
    if (inv.invoiceComments) {
      doc.fillColor('#6B5E52').font('Helvetica-Bold').fontSize(8).text('NOTES & TERMS', 42, leftStartY);
      doc
        .fillColor('#4A3F35')
        .font('Helvetica')
        .fontSize(8)
        .text(inv.invoiceComments, 42, leftStartY + 12, {width: 270});
    }

    // Authorized Signature on the right
    doc
      .fillColor('#6B5E52')
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(`For ${brandName}`, 360, leftStartY, {width: 190, align: 'right'});

    const sigImg = resolveLocalImagePath(inv.signatureImageUrl, uploadsDir, assetsDir);
    let sigTextY = leftStartY + 18;
    if (sigImg) {
      try {
        doc.image(sigImg, 440, leftStartY + 14, {fit: [105, 40]});
        sigTextY = leftStartY + 58;
      } catch {
        // Fallback to text signature
      }
    } else if (inv.signatureText) {
      doc
        .fillColor('#7A241D')
        .font('Helvetica-Oblique')
        .fontSize(15)
        .text(inv.signatureText, 360, leftStartY + 20, {width: 190, align: 'right'});
      sigTextY = leftStartY + 42;
    }

    doc
      .fillColor('#1F1A16')
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(inv.signatoryName || 'Authorized Signatory', 360, sigTextY, {
        width: 190,
        align: 'right',
      });

    y = Math.max(doc.y + 18, sigTextY + 24);

    // Promotional Offer Banner Box
    if (inv.promotionalOfferTitle || inv.promotionalOfferDetails) {
      doc.rect(42, y, 511, 46).fill('#F8F2E6').stroke('#B58938');
      doc
        .fillColor('#7A241D')
        .font('Helvetica-Bold')
        .fontSize(9)
        .text(inv.promotionalOfferTitle || 'Exclusive Devotee Offer', 54, y + 9, {width: 486});
      doc
        .fillColor('#4A3F35')
        .font('Helvetica')
        .fontSize(8)
        .text(inv.promotionalOfferDetails || '', 54, y + 23, {width: 486});
      y += 58;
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
      .font('Helvetica')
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
