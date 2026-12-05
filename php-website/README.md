# Devotional Product Store — PHP + MySQL Deployment Guide

This folder (and the 1-click ZIP downloaded from the Admin Panel) contains the complete standalone PHP + MySQL WooCommerce-style e-commerce website.

## Included Features
- **Theme & Typography**: Advitya warm ivory/brass/crimson palette + Sanatani Store serif/sans typography + Nirakar Zero Mukhi Rudraksha PDP & Cart layout.
- **Multi-Currency**: INR (primary base currency) with live switching to USD, EUR, and GBP.
- **All Indian Payment Gateways**: Razorpay, Cashfree, PhonePe, Paytm, PayU, Instamojo, Direct UPI, plus Cash on Delivery (COD).
- **Shiprocket Courier Integration**: PIN code serviceability and AWB dispatch helper.
- **Email & Product Notifications**: Order confirmation emails + restock/new release alerts.

## Quick Setup (Hostinger, cPanel, XAMPP, or Apache/Nginx + PHP 8.1+)

1. Create a MySQL database (for example, `advitya_sanatani`) in **phpMyAdmin**.
2. Import **`database-dump.sql`** (if exported from the live Admin Panel) or **`schema.sql`**.
3. Upload all files from the ZIP to `public_html/` (or `htdocs/advitya/` in XAMPP), keeping the `uploads/` folder alongside `index.php` so all product images load.
4. Set environment variables (or update `config.php`):
   - `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`
   - Optional: `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `SMTP_FROM`, `ADMIN_PASSCODE`
5. Open `index.php` for your store and `admin.php` to manage products, upload photos, and update pricing.
