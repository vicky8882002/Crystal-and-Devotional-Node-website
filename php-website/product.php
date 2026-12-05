<?php
require_once __DIR__ . '/config.php';

$slug = trim((string)($_GET['slug'] ?? 'nirakar-zero-mukhi-rudraksha'));
$stmt = $pdo->prepare("SELECT * FROM products WHERE slug = ? AND status = 'published' LIMIT 1");
$stmt->execute([$slug]);
$product = $stmt->fetch();

if (!$product) {
    http_response_code(404);
    exit('Product not found.');
}

$notifyMsg = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['action'] ?? '') === 'subscribe') {
    verify_csrf();
    $subEmail = trim((string)($_POST['notify_email'] ?? ''));
    if (filter_var($subEmail, FILTER_VALIDATE_EMAIL)) {
        $ins = $pdo->prepare("INSERT INTO product_notifications (email, product_id) VALUES (?, ?)");
        $ins->execute([$subEmail, (int)$product['id']]);
        $notifyMsg = 'Subscribed to restock and release alerts for ' . $subEmail;
    } else {
        $notifyMsg = 'Please enter a valid email address.';
    }
}

$discount = 0;
if ((float)$product['regular_price'] > (float)$product['sale_price']) {
    $discount = (int)round((((float)$product['regular_price'] - (float)$product['sale_price']) / (float)$product['regular_price']) * 100);
}
$cms = get_homepage_cms($pdo);
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title><?= e($product['name']) ?> — Advitya Sanatani Store</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <?php php_render_site_chrome($pdo, $cms, 'product'); ?>

  <main class="container" style="padding: 40px 24px; position:relative; z-index:10;">
    <div class="admin-grid" style="grid-template-columns: 1fr 1fr; gap: 40px;">
      <div class="card">
        <img src="<?= e($product['image_path']) ?>" alt="<?= e($product['name']) ?>" />
      </div>

      <div>
        <div class="meta"><?= e($product['origin']) ?> · SKU: <?= e($product['sku']) ?> · Stock: <?= (int)$product['stock'] ?></div>
        <h1 style="font-size: 38px; line-height: 1.15; margin-bottom: 12px;"><?= e($product['name']) ?></h1>
        <?= php_render_countdown($product, 'countdown_label', 'countdown_ends_at', 'countdown_enabled') ?>
        <p style="color: var(--ink-muted); margin-bottom: 16px;"><?= e((string)$product['short_description']) ?></p>

        <div class="price-row" style="padding: 14px 0; border-top: 1px solid var(--border-warm); border-bottom: 1px solid var(--border-warm);">
          <span class="sale-price" style="font-size: 28px;"><?= format_price((float)$product['sale_price']) ?></span>
          <?php if ($discount > 0): ?>
            <span class="regular-price" style="font-size: 16px;"><?= format_price((float)$product['regular_price']) ?></span>
            <span style="font-size: 13px; font-weight: 700; color: var(--accent-crimson);">Save <?= $discount ?>%</span>
          <?php endif; ?>
        </div>

        <form method="post" action="cart.php" style="display:flex; gap:12px; margin: 18px 0;">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
          <input type="hidden" name="action" value="add" />
          <input type="hidden" name="product_id" value="<?= (int)$product['id'] ?>" />
          <input type="number" name="quantity" value="1" min="1" max="<?= max(1, (int)$product['stock']) ?>" style="width: 80px;" />
          <button class="btn-primary" type="submit" style="flex:1;">Add to Cart</button>
        </form>

        <?php if (!empty($product['prepaid_bonus_eligible'])): ?>
          <div class="prepaid-box">
            <strong style="color: var(--accent-crimson);">Prepaid Offer:</strong>
            A <strong>FREE 5 Mukhi Nepali Rudraksha (worth ₹841)</strong> is automatically added to your cart with this product — pay online via Razorpay, Cashfree, PhonePe, Paytm, PayU, or UPI to keep it free.
          </div>
        <?php endif; ?>

        <div class="box">
          <h3 style="font-size: 18px; margin-bottom: 8px;">Notify Me by Email</h3>
          <?php if ($notifyMsg): ?><p style="font-size: 13px; color: #2E6F40; margin-bottom: 8px;"><?= e($notifyMsg) ?></p><?php endif; ?>
          <form method="post" style="display:flex; gap:8px;">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="action" value="subscribe" />
            <input required type="email" name="notify_email" placeholder="you@example.com" />
            <button class="btn-secondary" type="submit">Notify Me</button>
          </form>
        </div>

        <div class="box">
          <h3 style="font-size: 20px; margin-bottom: 8px;">Sacred Significance</h3>
          <p style="font-size: 14px; color: var(--ink-muted);"><?= e((string)$product['description']) ?></p>
          <h3 style="font-size: 20px; margin: 16px 0 8px;">Wearing Vidhi</h3>
          <p style="font-size: 14px; color: var(--ink-muted);"><?= e((string)$product['ritual_note']) ?></p>
        </div>
      </div>
    </div>
  </main>
</body>
</html>
