<?php
require_once __DIR__ . '/config.php';
$cartCount = array_sum($_SESSION['cart'] ?? []);
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Policies &amp; Terms — Advitya Sanatani Store</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <?php $cms = get_homepage_cms($pdo); php_render_site_chrome($pdo, $cms, 'policies'); ?>

  <main class="container" style="padding: 40px 24px; max-width: 860px;">
    <h1 style="font-size: 36px; margin-bottom: 24px;">Store Policies &amp; Terms &amp; Conditions</h1>

    <section class="box" style="margin-bottom: 20px;">
      <h2 style="font-size: 24px; margin-bottom: 8px;">1. Privacy Policy</h2>
      <p style="font-size: 14px; color: var(--ink-muted);">
        We collect only the name, phone, email, and shipping address required to fulfill your order, send Shiprocket tracking updates, and perform optional Gotra Sankalp rituals. Payment card and UPI details are processed securely over encrypted Indian gateway connections (Razorpay, Cashfree, PhonePe, Paytm, PayU, Instamojo).
      </p>
    </section>

    <section class="box" style="margin-bottom: 20px;">
      <h2 style="font-size: 24px; margin-bottom: 8px;">2. Terms &amp; Conditions</h2>
      <p style="font-size: 14px; color: var(--ink-muted);">
        All Rudraksha beads and gemstones are natural organic specimens; slight variations in natural lines and brass patina confirm authenticity. Base billing is calculated in Indian Rupees (INR), with USD, EUR, and GBP shown for reference. Complimentary Prepaid 5 Mukhi gift applies automatically on qualifying online payments.
      </p>
    </section>

    <section class="box" style="margin-bottom: 20px;">
      <h2 style="font-size: 24px; margin-bottom: 8px;">3. Shipping Policy (Shiprocket)</h2>
      <p style="font-size: 14px; color: var(--ink-muted);">
        Prepaid and COD orders ship within 24–48 business hours from Varanasi via Shiprocket partner couriers (BlueDart, Delhivery, Xpressbees). Average delivery across India is 3–6 business days with real-time AWB tracking.
      </p>
    </section>

    <section class="box">
      <h2 style="font-size: 24px; margin-bottom: 8px;">4. Returns &amp; Authenticity Guarantee</h2>
      <p style="font-size: 14px; color: var(--ink-muted);">
        Every Rudraksha bead carries a lifetime authenticity guarantee. Unworn items in original tamper-evident packaging with certificate are eligible for replacement or refund within 7 days of delivery if damaged in transit.
      </p>
    </section>
  </main>
</body>
</html>
