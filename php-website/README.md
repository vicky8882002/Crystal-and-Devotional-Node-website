# Devotional Product Store — PHP + MySQL Deployment Guide

This folder (and the 1-click ZIP downloaded from the Admin Panel) contains the complete standalone PHP + MySQL WooCommerce-style e-commerce website.

## Included Features
- **Theme & Typography**: Advitya warm ivory/brass/crimson palette + Sanatani Store serif/sans typography + Nirakar Zero Mukhi Rudraksha PDP & Cart layout.
- **Multi-Currency**: INR (primary base currency) with live switching to USD, EUR, and GBP.
- **All Indian Payment Gateways**: Razorpay, Cashfree, PhonePe, Paytm, PayU, Instamojo, Direct UPI, plus Cash on Delivery (COD).
- **Shiprocket + India & Global Courier APIs**: Built-in support for Shiprocket product/shipping sync plus Delhivery, Blue Dart, DTDC, Xpressbees, Ecom Express, Shadowfax, India Post, Ekart, DHL, FedEx, UPS, Aramex, USPS, and Royal Mail with last-moment courier switching & manual Order ID overrides.
- **Shipping Methods & Local Pickup**: Add/delete flat-rate, live carrier, and Local Pickup options with custom pricing shown clearly during checkout.
- **Invoice Prefix & Suffix**: Configure separate invoice prefix/suffix templates (`{prefix}{order_number}{suffix}`).
- **Email & Product Notifications**: Order confirmation emails + restock/new release alerts.
- **Illustrated Configuration Manual**: Open **`CONFIGURATION_GUIDE.html`** (SVG diagrams) or **`Configuration-Manual.pdf`** included in this bundle for step-by-step screenshots, Shiprocket sync instructions, product variations, and courier setup.

## Quick Setup (Hostinger, cPanel, XAMPP, or Apache/Nginx + PHP 8.1+)

1. Create a MySQL database (for example, `advitya_sanatani`) in **phpMyAdmin**.
2. Import **`database-dump.sql`** (if exported from the live Admin Panel) or **`schema.sql`**.
3. Upload all files from the ZIP to `public_html/` (or `htdocs/advitya/` in XAMPP), keeping the `uploads/` folder alongside `index.php` so all product images load.
4. Copy `.env.example` to `.env` and set credentials:
   - `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`
   - Courier keys: `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `DELHIVERY_API_TOKEN`, `BLUEDART_LICENSE_KEY`, `DHL_API_KEY`, `FEDEX_API_KEY`, etc.
   - Optional: `SMTP_FROM`, `ADMIN_PASSCODE`, Google/Microsoft OAuth keys.
5. Open `index.php` for your store and `admin.php` to manage products, variations, shipping methods, invoice prefix/suffix, and last-moment order courier reassignment.
