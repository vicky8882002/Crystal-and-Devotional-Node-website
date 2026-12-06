<?php
require_once __DIR__ . '/config.php';

if (!isset($_SESSION['cart'])) {
    $_SESSION['cart'] = [];
}

$confirmedOrderNumber = '';
$errorMsg = '';

$shippingMethods = get_php_shipping_methods($pdo, true);
$selectedShippingId = (int)($_POST['shipping_method_id'] ?? ($shippingMethods[0]['id'] ?? 1));

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';
    $pid = (int)($_POST['product_id'] ?? 0);

    if ($action === 'add' && $pid > 0) {
        $qty = max(1, min(20, (int)($_POST['quantity'] ?? 1)));
        $_SESSION['cart'][$pid] = ($_SESSION['cart'][$pid] ?? 0) + $qty;
        header('Location: cart.php');
        exit;
    }

    if ($action === 'remove' && $pid > 0) {
        unset($_SESSION['cart'][$pid]);
        header('Location: cart.php');
        exit;
    }

    if ($action === 'checkout' && !empty($_SESSION['cart'])) {
        $customerName = trim((string)($_POST['customer_name'] ?? ''));
        $phone = trim((string)($_POST['phone'] ?? ''));
        $email = trim((string)($_POST['email'] ?? ''));
        $address = trim((string)($_POST['address'] ?? ''));
        $city = trim((string)($_POST['city'] ?? ''));
        $country = trim((string)($_POST['country'] ?? 'India')) ?: 'India';
        $pinCode = trim((string)($_POST['pin_code'] ?? ''));
        $gotraNote = trim((string)($_POST['gotra_note'] ?? ''));
        $paymentMethod = ($_POST['payment_method'] ?? 'prepaid') === 'cod' ? 'cod' : 'prepaid';
        $paymentGateway = $paymentMethod === 'cod'
            ? 'cod'
            : (string)($_POST['payment_gateway'] ?? 'razorpay');

        if (!$customerName || !$phone || !$address || !$city || !preg_match('/^[A-Za-z0-9 -]{4,10}$/', $pinCode)) {
            $errorMsg = 'Please fill in all required address fields and a valid PIN / Postal code.';
        } else {
            $ids = array_keys($_SESSION['cart']);
            $placeholders = implode(',', array_fill(0, count($ids), '?'));
            $stmt = $pdo->prepare("SELECT * FROM products WHERE id IN ($placeholders) AND status = 'published'");
            $stmt->execute($ids);
            $rows = $stmt->fetchAll();

            $subtotalCalc = 0.0;
            $bonusEligible = false;
            $lines = [];
            foreach ($rows as $row) {
                $qty = max(1, (int)$_SESSION['cart'][$row['id']]);
                $lineTotal = (float)$row['sale_price'] * $qty;
                $subtotalCalc += $lineTotal;
                if (!empty($row['prepaid_bonus_eligible'])) {
                    $bonusEligible = true;
                }
                $lines[] = [
                    'product_id' => (int)$row['id'],
                    'name' => $row['name'],
                    'unit_price' => (float)$row['sale_price'],
                    'qty' => $qty,
                    'is_free_gift' => 0,
                ];
            }

            $chosenMethod = $shippingMethods[0] ?? ['id' => 0, 'name' => 'Standard Dispatch', 'price' => 0.0, 'free_over_amount' => 0.0];
            foreach ($shippingMethods as $sm) {
                if ((int)$sm['id'] === $selectedShippingId) {
                    $chosenMethod = $sm;
                    break;
                }
            }
            $shippingFee = (float)($chosenMethod['price'] ?? 0);
            $freeOver = (float)($chosenMethod['free_over_amount'] ?? 0);
            if ($freeOver > 0 && $subtotalCalc >= $freeOver) {
                $shippingFee = 0.0;
            }
            $shippingMethodName = (string)($chosenMethod['name'] ?? 'Standard Dispatch');
            $total = $subtotalCalc + $shippingFee;

            if ($paymentMethod === 'prepaid' && ($bonusEligible || $subtotalCalc >= 999)) {
                $lines[] = [
                    'product_id' => null,
                    'name' => 'FREE 5 Mukhi Nepali Rudraksha (Worth ₹841)',
                    'unit_price' => 0.0,
                    'qty' => 1,
                    'is_free_gift' => 1,
                ];
            }

            $orderNumber = 'ORD-' . random_int(1000, 99999);
            $ins = $pdo->prepare("INSERT INTO orders (order_number, customer_name, phone, email, address, city, country, pin_code, gotra_note, payment_method, payment_gateway, display_currency, shipping_fee, shipping_method_name, total_amount) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $ins->execute([$orderNumber, $customerName, $phone, $email, $address, $city, $country, $pinCode, $gotraNote, $paymentMethod, $paymentGateway, $ACTIVE_CURRENCY, $shippingFee, $shippingMethodName, $total]);
            $orderId = (int)$pdo->lastInsertId();

            $itemIns = $pdo->prepare("INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, is_free_gift) VALUES (?, ?, ?, ?, ?, ?)");
            foreach ($lines as $line) {
                $itemIns->execute([$orderId, $line['product_id'], $line['name'], $line['unit_price'], $line['qty'], $line['is_free_gift']]);
            }

            if ($email) {
                $invRef = format_invoice_number($pdo, $orderNumber);
                send_store_email(
                    $email,
                    "Order {$orderNumber} ({$invRef}) Confirmed — Advitya Sanatani Store",
                    "Namaste {$customerName},\n\nThank you for your order {$orderNumber} (Invoice: {$invRef}) via {$paymentGateway}.\nShipping Method: {$shippingMethodName} (Fee: ₹{$shippingFee})\nTotal: ₹{$total}\nDispatch to {$city}, {$country} - {$pinCode}."
                );
            }

            $_SESSION['cart'] = [];
            $confirmedOrderNumber = $orderNumber;
        }
    }
}

$cartRows = [];
$subtotal = 0.0;
$bonusEligible = false;
if (!empty($_SESSION['cart'])) {
    $ids = array_keys($_SESSION['cart']);
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $stmt = $pdo->prepare("SELECT * FROM products WHERE id IN ($placeholders)");
    $stmt->execute($ids);
    foreach ($stmt->fetchAll() as $row) {
        $qty = (int)$_SESSION['cart'][$row['id']];
        $subtotal += (float)$row['sale_price'] * $qty;
        if (!empty($row['prepaid_bonus_eligible'])) {
            $bonusEligible = true;
        }
        $row['qty'] = $qty;
        $cartRows[] = $row;
    }
}
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Cart &amp; Checkout — Advitya Sanatani Store</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <?php $cms = get_homepage_cms($pdo); php_render_site_chrome($pdo, $cms, 'cart'); ?>

  <main class="container" style="padding: 40px 24px;">
    <h1 style="font-size: 36px; margin-bottom: 20px;">Shopping Cart &amp; Checkout</h1>

    <?php if ($confirmedOrderNumber): ?>
      <div class="box">
        <h2 style="font-size: 28px; color: #2E6F40;">Order <?= e($confirmedOrderNumber) ?> Confirmed</h2>
        <p style="margin: 10px 0 18px;">Invoice Reference: <strong><?= e(format_invoice_number($pdo, $confirmedOrderNumber)) ?></strong>. Confirmation email sent and courier dispatch queued.</p>
        <a class="btn-primary" href="track.php">Track Parcel</a>
        <a class="btn-secondary" href="index.php" style="margin-left:8px;">Continue Shopping</a>
      </div>
    <?php elseif (empty($cartRows)): ?>
      <div class="box">
        <p>Your cart is empty. <a href="index.php">Return to storefront</a>.</p>
      </div>
    <?php else: ?>
      <div class="admin-grid">
        <div class="box">
          <table>
            <thead>
              <tr><th>Product</th><th>Price</th><th>Qty</th><th>Total</th><th></th></tr>
            </thead>
            <tbody>
              <?php foreach ($cartRows as $item): ?>
                <tr>
                  <td><?= e($item['name']) ?></td>
                  <td><?= format_price((float)$item['sale_price']) ?></td>
                  <td><?= (int)$item['qty'] ?></td>
                  <td><?= format_price((float)$item['sale_price'] * (int)$item['qty']) ?></td>
                  <td>
                    <form method="post">
                      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
                      <input type="hidden" name="action" value="remove" />
                      <input type="hidden" name="product_id" value="<?= (int)$item['id'] ?>" />
                      <button class="btn-secondary" type="submit">Remove</button>
                    </form>
                  </td>
                </tr>
              <?php endforeach; ?>
            </tbody>
          </table>

          <?php if ($bonusEligible || $subtotal >= 999): ?>
            <div class="prepaid-box">
              <strong>Prepaid Bonus Gift:</strong> FREE 5 Mukhi Nepali Rudraksha (worth ₹841) is included when you pay via any Prepaid Indian Payment Gateway below.
            </div>
          <?php endif; ?>
        </div>

        <div class="box">
          <h2 style="font-size: 24px; margin-bottom: 12px;">Shipping Methods, Gateways &amp; Dispatch</h2>
          <?php if ($errorMsg): ?>
            <p style="color: var(--accent-crimson); font-size: 13px; margin-bottom: 10px;"><?= e($errorMsg) ?></p>
          <?php endif; ?>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="action" value="checkout" />
            <label>Select Shipping / Local Pickup Method *</label>
            <div style="display:grid; gap:8px; margin-bottom:12px;">
              <?php foreach ($shippingMethods as $idx => $sm): ?>
                <?php
                  $rawPrice = (float)($sm['price'] ?? 0);
                  $freeOver = (float)($sm['free_over_amount'] ?? 0);
                  $effPrice = ($freeOver > 0 && $subtotal >= $freeOver) ? 0.0 : $rawPrice;
                  $isPickup = ($sm['method_type'] ?? '') === 'local_pickup';
                ?>
                <label style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; padding:10px; border:1px solid var(--border-warm); border-radius:6px; background:var(--bg-ivory); margin:0; font-weight:500;">
                  <span style="display:flex; gap:8px; align-items:flex-start;">
                    <input type="radio" name="shipping_method_id" value="<?= (int)$sm['id'] ?>" data-ship-fee="<?= e((string)$effPrice) ?>" style="width:auto; margin-top:3px;" onchange="updatePhpCheckoutTotal()" <?= ((int)$sm['id'] === $selectedShippingId || ($idx === 0 && !$selectedShippingId)) ? 'checked' : '' ?> />
                    <span>
                      <strong><?= e((string)$sm['name']) ?></strong>
                      <?php if (!empty($sm['estimated_days'])): ?><small style="display:block; color:var(--ink-muted);"><?= e((string)$sm['estimated_days']) ?> · <?= e(strtoupper((string)($sm['region'] ?? 'all'))) ?></small><?php endif; ?>
                      <?php if ($isPickup && !empty($sm['pickup_address'])): ?><small style="display:block; color:#2E6F40;">Pickup Desk: <?= e((string)$sm['pickup_address']) ?></small><?php endif; ?>
                    </span>
                  </span>
                  <strong style="white-space:nowrap; color:var(--accent-crimson);">
                    <?= $effPrice <= 0 ? 'FREE' : format_price($effPrice) ?>
                  </strong>
                </label>
              <?php endforeach; ?>
            </div>
            <label>Payment Mode</label>
            <select name="payment_method">
              <option value="prepaid">Prepaid Online (Includes Free ₹841 Rudraksha)</option>
              <option value="cod">Cash on Delivery (COD)</option>
            </select>
            <label>Indian Payment Gateway</label>
            <select name="payment_gateway">
              <?php foreach ($INDIAN_GATEWAYS as $gwKey => $gwLabel): ?>
                <option value="<?= e($gwKey) ?>"><?= e($gwLabel) ?></option>
              <?php endforeach; ?>
            </select>
            <label>Full Name *</label>
            <input required name="customer_name" />
            <label>Phone *</label>
            <input required name="phone" />
            <label>Email (Order &amp; Courier Alerts)</label>
            <input type="email" name="email" />
            <label>Address *</label>
            <input required name="address" />
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <div><label>City *</label><input required name="city" /></div>
              <div><label>Country *</label><input required name="country" value="India" /></div>
            </div>
            <label>PIN / Postal Code *</label>
            <input required name="pin_code" maxlength="10" />
            <label>Gotra / Sankalp Name (Optional)</label>
            <input name="gotra_note" />
            <p style="margin: 16px 0; font-weight: 700;">
              Subtotal: <?= format_price($subtotal) ?> · Shipping: <span id="phpShipFeeDisplay">—</span><br />
              Total Payable: <span id="phpGrandTotalDisplay"><?= format_price($subtotal) ?></span>
            </p>
            <button class="btn-primary" type="submit" style="width:100%;">Place Order</button>
          </form>
        </div>
      </div>
      <script>
        function updatePhpCheckoutTotal() {
          const checked = document.querySelector('input[name="shipping_method_id"]:checked');
          const shipInr = checked ? parseFloat(checked.getAttribute('data-ship-fee') || '0') : 0;
          const subtotalInr = <?= json_encode((float)$subtotal) ?>;
          const cfg = <?= json_encode($CURRENCY_RATES[$ACTIVE_CURRENCY] ?? $CURRENCY_RATES['INR']) ?>;
          const shipFmt = shipInr <= 0 ? 'FREE' : (cfg.symbol + (shipInr * cfg.rate).toFixed(cfg.decimals));
          const grandFmt = cfg.symbol + ((subtotalInr + shipInr) * cfg.rate).toFixed(cfg.decimals);
          const sEl = document.getElementById('phpShipFeeDisplay');
          const gEl = document.getElementById('phpGrandTotalDisplay');
          if (sEl) sEl.textContent = shipFmt;
          if (gEl) gEl.textContent = grandFmt;
        }
        updatePhpCheckoutTotal();
      </script>
    <?php endif; ?>
  </main>
</body>
</html>
