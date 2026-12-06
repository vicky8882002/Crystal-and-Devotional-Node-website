<?php
require_once __DIR__ . '/config.php';

$trackedOrder = null;
$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $orderNum = strtoupper(trim((string)($_POST['order_number'] ?? '')));
    $contact = strtolower(trim((string)($_POST['contact'] ?? '')));
    if (!$orderNum || !$contact) {
        $error = 'Enter both your Order Number and registered Phone or Email.';
    } else {
        $stmt = $pdo->prepare("SELECT * FROM orders WHERE UPPER(order_number) = ? AND (LOWER(email) = ? OR REPLACE(phone, ' ', '') = ?) LIMIT 1");
        $stmt->execute([$orderNum, $contact, str_replace(' ', '', $contact)]);
        $trackedOrder = $stmt->fetch();
        if (!$trackedOrder) {
            $error = 'No matching order found. Please check your Order ID and Phone/Email.';
        }
    }
}
$cartCount = array_sum($_SESSION['cart'] ?? []);
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Track Your Order — Advitya Sanatani Store</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <?php $cms = get_homepage_cms($pdo); php_render_site_chrome($pdo, $cms, 'track'); ?>

  <main class="container" style="padding: 40px 24px; max-width: 780px;">
    <h1 style="font-size: 36px; margin-bottom: 8px;">Track Your Sacred Parcel</h1>
    <p style="font-size: 14px; color: var(--ink-muted); margin-bottom: 24px;">
      Enter your Order ID and the registered phone number or email ID to view Shiprocket AWB status.
    </p>

    <form method="post" class="box" style="margin-bottom: 24px;">
      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
      <div class="admin-grid">
        <div>
          <label>Order Number *</label>
          <input required name="order_number" placeholder="ORD-1001" value="<?= e((string)($_POST['order_number'] ?? '')) ?>" />
        </div>
        <div>
          <label>Registered Email or Phone *</label>
          <input required name="contact" placeholder="+91 98765 43210 or email" value="<?= e((string)($_POST['contact'] ?? '')) ?>" />
        </div>
      </div>
      <?php if ($error): ?>
        <p style="color: var(--accent-crimson); font-size: 13px; margin-top: 12px;"><?= e($error) ?></p>
      <?php endif; ?>
      <button class="btn-primary" type="submit" style="margin-top: 16px;">Check Dispatch Status</button>
    </form>

    <?php if ($trackedOrder): ?>
      <div class="box">
        <h2 style="font-size: 26px; margin-bottom: 8px;">Order <?= e($trackedOrder['order_number']) ?></h2>
        <p style="font-size: 13px; color: var(--ink-muted); margin-bottom: 8px;">
          Invoice Reference: <strong><?= e(format_invoice_number($pdo, (string)$trackedOrder['order_number'])) ?></strong>
        </p>
        <p style="font-size: 14px; margin-bottom: 10px;">
          Status: <strong style="text-transform: capitalize;"><?= e($trackedOrder['status']) ?></strong> ·
          Payment: <?= e($trackedOrder['payment_gateway']) ?> ·
          Total: <strong><?= format_price((float)$trackedOrder['total_amount']) ?></strong>
        </p>
        <p style="font-size: 13px; color: var(--ink-muted);">
          Delivery: <?= e($trackedOrder['address']) ?>, <?= e($trackedOrder['city']) ?> - <?= e($trackedOrder['pin_code']) ?>
          <?php if (!empty($trackedOrder['shipping_method_name'])): ?>
            <br />Shipping Method: <strong><?= e((string)$trackedOrder['shipping_method_name']) ?></strong> (<?= format_price((float)($trackedOrder['shipping_fee'] ?? 0)) ?>)
          <?php endif; ?>
        </p>
        <?php if (!empty($trackedOrder['shiprocket_awb']) || !empty($trackedOrder['courier_name'])): ?>
          <div class="prepaid-box" style="margin-top: 14px;">
            <?php if (!empty($trackedOrder['courier_name'])): ?>
              Courier Partner: <strong><?= e((string)$trackedOrder['courier_name']) ?></strong> ·
            <?php endif; ?>
            <?php if (!empty($trackedOrder['shiprocket_awb'])): ?>
              Tracking / AWB Code: <strong><?= e((string)$trackedOrder['shiprocket_awb']) ?></strong>
            <?php endif; ?>
            <?php if (!empty($trackedOrder['tracking_url']) && is_safe_external_url((string)$trackedOrder['tracking_url'])): ?>
              <div style="margin-top: 6px;">
                <a href="<?= e((string)$trackedOrder['tracking_url']) ?>" target="_blank" rel="noopener noreferrer" style="text-decoration:underline; font-weight:600;">Open Live Courier Tracking &rarr;</a>
              </div>
            <?php endif; ?>
          </div>
        <?php endif; ?>
      </div>
    <?php endif; ?>
  </main>
</body>
</html>
