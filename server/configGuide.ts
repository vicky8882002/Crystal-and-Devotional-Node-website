import PDFDocument from 'pdfkit';
import type {StoreSettings} from '../src/lib/storeTypes.ts';

function esc(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates an illustrated, multi-page PDF configuration manual for store owners:
 * 1. Architecture & Third-Party API Integration Flow (with vector diagrams)
 * 2. Product Creation, WordPress-Style Option Groups, Color Swatches & Shiprocket SKU Sync
 * 3. Shiprocket & India/Global Courier Partners Setup, Manual Order ID & Courier Swapping
 * 4. Invoices, Payment Gateways, SMTP, OAuth & PHP + MySQL Deployment Guide
 */
export function generateConfigurationManualPdfBuffer(settings: StoreSettings): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({size: 'A4', margin: 42});
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    const brand = settings.websiteName || 'Advitya Sanatani Store';

    // PAGE 1 — HEADER & ARCHITECTURE OVERVIEW
    doc.rect(42, 42, 511, 86).fill('#1F1A16');
    doc
      .fillColor('#E8C67A')
      .font('Helvetica-Bold')
      .fontSize(9)
      .text('COMPLETE OPERATIONS & INTEGRATION MANUAL', 58, 56);
    doc
      .fillColor('#FAF7F2')
      .font('Helvetica-Bold')
      .fontSize(20)
      .text(`${brand} — Setup & Courier Guide`, 58, 72, {width: 470});
    doc
      .fillColor('#E4D9C8')
      .font('Helvetica')
      .fontSize(9.5)
      .text(
        'Product Creation • Variation Galleries • Shiprocket Auto-Sync • India & Global Couriers • PHP + MySQL Export',
        58,
        102,
        {width: 470},
      );

    let y = 148;
    doc
      .fillColor('#7A241D')
      .font('Helvetica-Bold')
      .fontSize(13)
      .text('1. System Architecture & Third-Party Connection Map', 42, y);
    y += 22;

    // Vector Flowchart Diagram
    doc.roundedRect(42, y, 511, 145, 6).fill('#FAF7F2').stroke('#D9CBB6');
    const drawBox = (x: number, by: number, w: number, h: number, title: string, sub: string, fill: string, txtColor = '#1F1A16') => {
      doc.roundedRect(x, by, w, h, 4).fill(fill).stroke('#B58938');
      doc.fillColor(txtColor).font('Helvetica-Bold').fontSize(8.5).text(title, x + 6, by + 8, {width: w - 12, align: 'center'});
      doc.fillColor(txtColor === '#FAF7F2' ? '#E4D9C8' : '#6B5E52').font('Helvetica').fontSize(7).text(sub, x + 6, by + 22, {width: w - 12, align: 'center'});
    };
    const drawArrow = (x1: number, y1: number, x2: number, y2: number) => {
      doc.moveTo(x1, y1).lineTo(x2, y2).stroke('#7A241D');
      doc.polygon([x2, y2], [x2 - 5, y2 - 3], [x2 - 5, y2 + 3]).fill('#7A241D');
    };

    drawBox(58, y + 18, 128, 44, 'Storefront & Cart', 'Customer Checkout, Shipping Selector & PIN Check', '#FFFFFF');
    drawArrow(186, y + 40, 224, y + 40);
    drawBox(226, y + 18, 140, 44, 'Admin Portal (/login-admin)', 'Products, Manual Orders, Couriers & Settings', '#7A241D', '#FAF7F2');
    drawArrow(366, y + 40, 404, y + 40);
    drawBox(406, y + 18, 130, 44, 'SQL / MySQL DB', 'Products, Variations, Orders & Secrets Vault', '#1F1A16', '#FAF7F2');

    drawBox(58, y + 84, 145, 44, 'Shiprocket & India APIs', 'Shiprocket, Delhivery, Blue Dart, DTDC, India Post', '#FFF8EC');
    drawBox(222, y + 84, 148, 44, 'Global Express Couriers', 'DHL Express, FedEx, UPS, Aramex, USPS, Royal Mail', '#FFF8EC');
    drawBox(388, y + 84, 148, 44, 'Gateways, OAuth & SMTP', 'Razorpay, Cashfree, Google SSO & Email Alerts', '#FFF8EC');

    doc.moveTo(296, y + 62).lineTo(296, y + 82).stroke('#9A6F26');
    y += 162;

    doc.fillColor('#7A241D').font('Helvetica-Bold').fontSize(12).text('2. Step-by-Step: Creating Simple & Variable Products', 42, y);
    y += 18;

    const productSteps = [
      ['Step A — Basic Info & SKU', 'Open /login-admin -> Catalog Manager -> Add Product. Fill Title, Category, SKU (e.g. ADV-RUD-001), Regular Price, Sale Price, Stock, Low-Stock Threshold, and Weight (kg). Weights are used automatically for carrier quotes.'],
      ['Step B — Option Groups (Size, Color)', 'Scroll to Product Option Groups (WordPress Style). Click "+ Preset Size" (Small, Medium, Large) or "+ Preset Color" (Red, Blue, Yellow). Tick "Show on Product to Select" so buyers see dropdowns & color swatches on the storefront.'],
      ['Step C — Color Codes & Variation Gallery', 'For each color/option value, pick an inbuilt color swatch or custom hex color and click "Upload Option Img" or "+ Option Gallery". Selecting that color on the storefront automatically swaps the main product gallery!'],
      ['Step D — Generate Variation Matrix', 'Click "Generate Combinations from Options" to auto-create variations with individual SKUs, price differences (+/-), stock quantities, and galleries. Untick any variation toggle to hide it temporarily without deleting.'],
      ['Step E — Shiprocket Product Fields', 'Fill HSN Code, Length/Breadth/Height (cm), and enable "Sync to Shiprocket". Click "Sync Product to Shiprocket" or "Sync All Products" in Shipping & Couriers to keep catalog dimensions & inventory aligned.'],
    ];

    for (const [title, body] of productSteps) {
      doc.roundedRect(42, y, 511, 48, 4).fill('#FAF7F2').stroke('#E4D9C8');
      doc.fillColor('#1F1A16').font('Helvetica-Bold').fontSize(9).text(title, 52, y + 7);
      doc.fillColor('#4A3F35').font('Helvetica').fontSize(8).text(body, 52, y + 20, {width: 490});
      y += 55;
    }

    // PAGE 2 — SHIPROCKET & GLOBAL COURIER INTEGRATION + MANUAL ORDER & COURIER SWAP
    doc.addPage();
    y = 44;
    doc.rect(42, y, 511, 36).fill('#7A241D');
    doc.fillColor('#FAF7F2').font('Helvetica-Bold').fontSize(13).text('3. Shiprocket, India & Global Courier API Integration', 54, y + 10);
    y += 50;

    // Visual Diagram: Courier Integration Workflow
    doc.roundedRect(42, y, 511, 108, 6).fill('#FAF7F2').stroke('#D9CBB6');
    drawBox(56, y + 14, 140, 38, '1. Pickup & Dimensions', 'Origin PIN, Pickup Name & L/W/H', '#FFFFFF');
    drawArrow(196, y + 33, 218, y + 33);
    drawBox(220, y + 14, 145, 38, '2. Carrier API Vault', 'API Key & Secret Code (Masked)', '#FFF8EC');
    drawArrow(365, y + 33, 387, y + 33);
    drawBox(389, y + 14, 148, 38, '3. Checkout Shipping Price', 'Auto-shown to Buyer by Region', '#FFFFFF');

    doc
      .fillColor('#4A3F35')
      .font('Helvetica')
      .fontSize(8)
      .text(
        'All secrets entered in Shipping & Couriers -> Partner API Credentials are saved strictly inside the server vault/env and are never exposed publicly.',
        56,
        y + 66,
        {width: 482},
      );
    y += 122;

    const courierSteps = [
      ['Shiprocket Live Integration', 'Create an API User in Shiprocket (Settings -> API -> Add API User). Enter your Shiprocket API Email in Partner Account Key and API Password in Secret Code, or set SHIPROCKET_EMAIL / SHIPROCKET_PASSWORD in .env. Turn ON "Auto-Sync Catalog Products" and "Auto-Update Shipping Rates".'],
      ['India Domestic Partners', 'Configure Delhivery, Blue Dart, DTDC, Xpressbees, Ecom Express, Shadowfax, India Post, and Ekart inside Shipping & Couriers. Each partner has its own Account Key/Client ID, Secret Token input, Live/Test toggle, and customizable tracking URL template.'],
      ['Global Shipping Partners', 'Enable DHL Express, FedEx, UPS, Aramex, USPS, and Royal Mail for international buyers. Add flat or dynamic shipping prices in "Shipping Methods & Local Pickup" so customers see exact delivery cost (e.g. Rs 1450) in Checkout.'],
      ['Custom Shipping & Local Pickup (Add/Delete)', 'Add unlimited Local Pickup desks (e.g. Temple Counter, City Warehouse) or flat/live carrier methods with custom Price (Rs), Free-Over threshold, and Region (India / Global / All). Any disabled or deleted method immediately disappears from Checkout.'],
    ];

    for (const [title, body] of courierSteps) {
      doc.roundedRect(42, y, 511, 56, 4).fill('#FFFFFF').stroke('#E4D9C8');
      doc.fillColor('#7A241D').font('Helvetica-Bold').fontSize(9.5).text(title, 52, y + 8);
      doc.fillColor('#4A3F35').font('Helvetica').fontSize(8.2).text(body, 52, y + 22, {width: 490});
      y += 64;
    }

    doc.fillColor('#7A241D').font('Helvetica-Bold').fontSize(12).text('4. Last-Moment Courier Swapping & Manual Order ID', 42, y);
    y += 18;
    doc.roundedRect(42, y, 511, 108, 6).fill('#FFF8EC').stroke('#B58938');
    doc
      .fillColor('#1F1A16')
      .font('Helvetica')
      .fontSize(8.5)
      .text(
        '• In Manual Order Booking: Enter an optional Manual Order ID (or leave blank to auto-generate), pick any customer shipping method + price, and pre-assign a courier partner (Shiprocket, Delhivery, Blue Dart, DHL, FedEx, UPS, etc.).\n' +
          '• In Existing Orders Table (Switch Courier at Any Time): Click "Change Courier" or "Edit & Email" on any order card — even after shipment is created. Select a new courier partner, update AWB tracking code or click Dispatch via Selected Carrier, and optionally update Order ID or notify the customer automatically by email.',
        54,
        y + 12,
        {width: 486, lineGap: 4},
      );

    // PAGE 3 — INVOICES, GATEWAYS, OAUTH & PHP+MYSQL DEPLOYMENT
    doc.addPage();
    y = 44;
    doc.rect(42, y, 511, 36).fill('#1F1A16');
    doc.fillColor('#FAF7F2').font('Helvetica-Bold').fontSize(13).text('5. Invoices, Payment Gateways, Third-Party Apps & PHP Deployment', 54, y + 10);
    y += 50;

    const appSteps = [
      ['Custom Invoice Prefix & Suffix', 'Go to Admin -> Invoice PDF Setup. Enter Invoice Prefix (e.g. ADV-) and Invoice Suffix (e.g. /25-26). Every customer and admin tax invoice PDF automatically prints e.g. ADV-ORD-1001/25-26 alongside your GSTIN, PAN, logo, signature image, and promo banner.'],
      ['Payment Gateways & Webhooks', 'Go to Admin -> Gateways & Currencies to enable/disable INR, USD, EUR, GBP and configure Razorpay, Cashfree, PhonePe, Paytm, PayU, Instamojo, UPI, or COD. Add secret keys to server .env. Use Webhooks & CLI tab for ERP/CRM event webhooks.'],
      ['Google / Microsoft OAuth & SMTP Email', 'Go to Admin -> Auth & Security for Google/Microsoft SSO toggles and Authenticator 2FA recovery. Configure SMTP host/port/user/pass in Email Dispatch tab or .env so order confirmations, courier changes, and verified delivery review links are mailed automatically.'],
      ['PHP Website + MySQL Database Deployment', 'Download the complete ZIP from Admin -> Download PHP + MySQL. In cPanel/Hostinger/XAMPP: (1) Create a MySQL database, (2) Import database-dump.sql via phpMyAdmin (includes all schema tables, shipping methods, courier settings, products & orders), (3) Upload PHP files + /uploads images to public_html/, (4) Rename .env.example to .env and fill DB + API credentials.'],
    ];

    for (const [title, body] of appSteps) {
      doc.roundedRect(42, y, 511, 68, 4).fill('#FAF7F2').stroke('#E4D9C8');
      doc.fillColor('#1F1A16').font('Helvetica-Bold').fontSize(9.5).text(title, 52, y + 8);
      doc.fillColor('#4A3F35').font('Helvetica').fontSize(8.2).text(body, 52, y + 22, {width: 490});
      y += 76;
    }

    doc.moveTo(42, y + 8).lineTo(553, y + 8).stroke('#E4D9C8');
    doc
      .fillColor('#6B5E52')
      .font('Helvetica')
      .fontSize(8)
      .text(
        `Generated dynamically for ${brand} · Exclusive Admin Portal: /login-admin`,
        42,
        y + 18,
        {width: 511, align: 'center'},
      );

    doc.end();
  });
}

/**
 * Generates an illustrated HTML setup guide with embedded SVG workflow screenshots/diagrams
 * included inside the PHP + MySQL export bundle (CONFIGURATION_GUIDE.html).
 */
export function generateConfigurationGuideHtml(settings: StoreSettings): string {
  const brand = esc(settings.websiteName || 'Advitya Sanatani Store');
  const prefix = esc(settings.invoice.invoicePrefix ?? 'INV-');
  const suffix = esc(settings.invoice.invoiceSuffix ?? '');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Configuration &amp; Shiprocket Manual — ${brand}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background:#FAF7F2; color:#1F1A16; margin:0; padding:32px 20px; line-height:1.6; }
    .wrap { max-width: 1020px; margin: 0 auto; }
    .hero { background:#1F1A16; color:#FAF7F2; padding:28px 32px; border-radius:14px; border:2px solid #B58938; margin-bottom:28px; }
    .hero small { color:#E8C67A; font-weight:700; letter-spacing:1.6px; text-transform:uppercase; display:block; margin-bottom:6px; }
    .hero h1 { margin:0 0 8px; font-size:28px; }
    .card { background:#FFFFFF; border:1px solid #E4D9C8; border-radius:12px; padding:24px; margin-bottom:22px; }
    h2 { color:#7A241D; margin-top:0; font-size:20px; border-bottom:1px solid #F3ECE1; padding-bottom:8px; }
    .grid { display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:16px; }
    .step { background:#FAF7F2; border:1px solid #E4D9C8; border-radius:8px; padding:14px; font-size:13px; }
    .step strong { display:block; margin-bottom:4px; color:#1F1A16; }
    code { background:#F3ECE1; padding:2px 6px; border-radius:4px; font-size:12px; }
    .diagram { margin:16px 0; background:#FAF7F2; border:1px solid #DFC48C; border-radius:10px; padding:14px; overflow-x:auto; }
    @media print { body { background:#fff; padding:0; } .no-print { display:none; } }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hero">
      <small>Complete Admin &amp; Third-Party Operations Guide</small>
      <h1>${brand} — Setup, Shiprocket &amp; PHP+MySQL Manual</h1>
      <p style="margin:0;color:#E4D9C8;font-size:14px;">Visual guide for creating variable products, linking Shiprocket &amp; global couriers, managing last-moment courier swaps, customizing invoice numbers (<code>${prefix}ORD-1001${suffix}</code>), and launching on cPanel / Hostinger / XAMPP.</p>
      <button class="no-print" onclick="window.print()" style="margin-top:14px;padding:8px 16px;background:#7A241D;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">Print / Save as PDF</button>
    </div>

    <div class="card">
      <h2>1. Illustrated Architecture: Storefront, Couriers &amp; MySQL Database</h2>
      <div class="diagram">
        <svg viewBox="0 0 880 210" width="100%" xmlns="http://www.w3.org/2000/svg" style="font-family:Arial,sans-serif;">
          <rect x="16" y="20" width="190" height="72" rx="10" fill="#FFFFFF" stroke="#B58938" stroke-width="2"/>
          <text x="111" y="48" text-anchor="middle" font-size="13" font-weight="bold" fill="#1F1A16">Storefront &amp; Checkout</text>
          <text x="111" y="68" text-anchor="middle" font-size="10" fill="#6B5E52">WordPress Swatches, Shipping Price</text>
          <line x1="206" y1="56" x2="262" y2="56" stroke="#7A241D" stroke-width="2"/>
          <polygon points="262,56 254,51 254,61" fill="#7A241D"/>
          <rect x="264" y="20" width="210" height="72" rx="10" fill="#7A241D" stroke="#B58938" stroke-width="2"/>
          <text x="369" y="48" text-anchor="middle" font-size="13" font-weight="bold" fill="#FAF7F2">Admin Panel (/login-admin)</text>
          <text x="369" y="68" text-anchor="middle" font-size="10" fill="#F3ECE1">Products, Manual Orders, Courier Swap</text>
          <line x1="474" y1="56" x2="530" y2="56" stroke="#7A241D" stroke-width="2"/>
          <polygon points="530,56 522,51 522,61" fill="#7A241D"/>
          <rect x="532" y="20" width="330" height="72" rx="10" fill="#1F1A16" stroke="#B58938" stroke-width="2"/>
          <text x="697" y="48" text-anchor="middle" font-size="13" font-weight="bold" fill="#E8C67A">Courier API Sync Engine</text>
          <text x="697" y="68" text-anchor="middle" font-size="10" fill="#E4D9C8">Shiprocket • Delhivery • Blue Dart • DHL • FedEx • UPS</text>
          <rect x="16" y="122" width="270" height="66" rx="8" fill="#FFF8EC" stroke="#DFC48C"/>
          <text x="151" y="149" text-anchor="middle" font-size="12" font-weight="bold" fill="#1F1A16">India Domestic Logistics</text>
          <text x="151" y="168" text-anchor="middle" font-size="10" fill="#4A3F35">Shiprocket, DTDC, Xpressbees, Ecom, India Post</text>
          <rect x="305" y="122" width="270" height="66" rx="8" fill="#FFF8EC" stroke="#DFC48C"/>
          <text x="440" y="149" text-anchor="middle" font-size="12" font-weight="bold" fill="#1F1A16">Global Express Logistics</text>
          <text x="440" y="168" text-anchor="middle" font-size="10" fill="#4A3F35">DHL, FedEx, UPS, Aramex, USPS, Royal Mail</text>
          <rect x="594" y="122" width="268" height="66" rx="8" fill="#FFF8EC" stroke="#DFC48C"/>
          <text x="728" y="149" text-anchor="middle" font-size="12" font-weight="bold" fill="#1F1A16">MySQL + SQLite Persistence</text>
          <text x="728" y="168" text-anchor="middle" font-size="10" fill="#4A3F35">Products, Variations, Shipping Methods &amp; Orders</text>
        </svg>
      </div>
    </div>

    <div class="card">
      <h2>2. Visual UI Guide: How to Create Products with WordPress Variations</h2>
      <div class="diagram">
        <svg viewBox="0 0 880 180" width="100%" xmlns="http://www.w3.org/2000/svg" style="font-family:Arial,sans-serif;">
          <rect x="14" y="16" width="250" height="145" rx="8" fill="#fff" stroke="#CDBEAA"/>
          <text x="28" y="38" font-size="12" font-weight="bold" fill="#7A241D">1. Option Group: Size</text>
          <rect x="28" y="50" width="220" height="24" rx="4" fill="#FAF7F2" stroke="#E4D9C8"/>
          <text x="36" y="66" font-size="11" fill="#1F1A16">Dropdown: Small | Medium | Large</text>
          <text x="28" y="96" font-size="12" font-weight="bold" fill="#7A241D">2. Option Group: Color</text>
          <circle cx="42" cy="118" r="10" fill="#DC2626"/>
          <circle cx="72" cy="118" r="10" fill="#2563EB"/>
          <circle cx="102" cy="118" r="10" fill="#EAB308"/>
          <text x="122" y="122" font-size="10" fill="#4A3F35">+ Color Images &amp; Gallery</text>
          <text x="28" y="146" font-size="10" fill="#2E6F40">[x] Visible on Storefront</text>
          <line x1="270" y1="88" x2="318" y2="88" stroke="#7A241D" stroke-width="2"/>
          <polygon points="318,88 310,83 310,93" fill="#7A241D"/>
          <rect x="322" y="16" width="265" height="145" rx="8" fill="#fff" stroke="#CDBEAA"/>
          <text x="336" y="38" font-size="12" font-weight="bold" fill="#1F1A16">Auto-Generated Variation Matrix</text>
          <rect x="336" y="50" width="236" height="28" rx="4" fill="#FAF7F2" stroke="#E4D9C8"/>
          <text x="344" y="68" font-size="10" fill="#1F1A16">Small / Red • SKU-SM-RED • Gallery A</text>
          <rect x="336" y="84" width="236" height="28" rx="4" fill="#FAF7F2" stroke="#E4D9C8"/>
          <text x="344" y="102" font-size="10" fill="#1F1A16">Medium / Blue • SKU-MD-BLU • Gallery B</text>
          <rect x="336" y="118" width="236" height="28" rx="4" fill="#FAF7F2" stroke="#E4D9C8"/>
          <text x="344" y="136" font-size="10" fill="#1F1A16">Large / Yellow • SKU-LG-YLW • Gallery C</text>
          <line x1="594" y1="88" x2="638" y2="88" stroke="#7A241D" stroke-width="2"/>
          <polygon points="638,88 630,83 630,93" fill="#7A241D"/>
          <rect x="642" y="16" width="224" height="145" rx="8" fill="#FFF8EC" stroke="#B58938"/>
          <text x="656" y="38" font-size="12" font-weight="bold" fill="#7A241D">Shiprocket SKU Sync</text>
          <text x="656" y="62" font-size="10" fill="#4A3F35">• HSN Code (e.g. 7117)</text>
          <text x="656" y="80" font-size="10" fill="#4A3F35">• Weight (kg) &amp; L × W × H cm</text>
          <text x="656" y="98" font-size="10" fill="#4A3F35">• Auto Stock &amp; Rate Push</text>
          <rect x="656" y="116" width="190" height="26" rx="4" fill="#7A241D"/>
          <text x="751" y="133" text-anchor="middle" font-size="11" font-weight="bold" fill="#fff">Synced to Shiprocket</text>
        </svg>
      </div>
      <div class="grid">
        <div class="step"><strong>1. Add Product &amp; Pricing</strong>Set Product Name, SKU, Category, Regular Price, Sale Price, Stock, Weight (kg), HSN Code, and Parcel Dimensions.</div>
        <div class="step"><strong>2. Add Option Groups</strong>Use "+ Preset Size" and "+ Preset Color" or add custom groups. Pick inbuilt color codes &amp; upload option galleries.</div>
        <div class="step"><strong>3. Generate &amp; Publish</strong>Click "Generate Combinations from Options" and Save. Selecting a color on checkout/PDP auto-swaps gallery images.</div>
      </div>
    </div>

    <div class="card">
      <h2>3. Linking Shiprocket, India &amp; Global Couriers + Last-Moment Courier Swap</h2>
      <div class="grid">
        <div class="step"><strong>Step 1: Shiprocket Credentials</strong>In Shiprocket dashboard open Settings → API → Add API User. Paste the API Email as Account Key and API Password into Secret Code inside <em>Admin → Shipping &amp; Couriers</em> (or set <code>SHIPROCKET_EMAIL</code> &amp; <code>SHIPROCKET_PASSWORD</code> in <code>.env</code>).</div>
        <div class="step"><strong>Step 2: India &amp; Global Partners</strong>Enable Delhivery, Blue Dart, DTDC, Xpressbees, Ecom Express, Shadowfax, India Post, Ekart, DHL, FedEx, UPS, Aramex, USPS, and Royal Mail with their client keys and API tokens.</div>
        <div class="step"><strong>Step 3: Add/Delete Shipping Prices</strong>Add custom Local Pickup desks or regional courier shipping options with an explicit <strong>Price (₹)</strong> field. Buyers immediately see these prices when picking shipping during checkout.</div>
        <div class="step"><strong>Step 4: Swap Courier Anytime</strong>In <em>Orders Manager</em> or <em>+ Manual Order</em>, fill an optional Manual Order ID, assign or swap any courier partner at the last moment, edit AWB tracking, and push dispatch.</div>
      </div>
    </div>

    <div class="card">
      <h2>4. Invoice Prefix/Suffix, Third-Party Gateways &amp; PHP/MySQL Deployment</h2>
      <div class="grid">
        <div class="step"><strong>Invoice Prefix &amp; Suffix</strong>Open <em>Admin → Invoice PDF</em> to configure prefix (e.g. <code>${prefix}</code>) and suffix (e.g. <code>${suffix}</code>) applied to every generated PDF invoice.</div>
        <div class="step"><strong>cPanel / Hostinger / XAMPP Setup</strong>Create MySQL DB, import <code>database-dump.sql</code> via phpMyAdmin, extract PHP files + <code>uploads/</code> to <code>public_html/</code>, and populate <code>.env</code> from <code>.env.example</code>.</div>
        <div class="step"><strong>Security Best Practice</strong>Keep all secret tokens (Shiprocket password, Courier tokens, Gateway secrets, OAuth client secrets) strictly inside <code>.env</code> or the encrypted server vault—never commit them into HTML or SQL files.</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}
