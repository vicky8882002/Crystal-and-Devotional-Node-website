<?php
require_once __DIR__ . '/config.php';

if (!isset($_SESSION['cart'])) {
    $_SESSION['cart'] = [];
}

$confirmedOrderNumber = '';
$errorMsg = '';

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
        $pinCode = trim((string)($_POST['pin_code'] ?? ''));
        $gotraNote = trim((string)($_POST['gotra_note'] ?? ''));
        $paymentMethod = ($_POST['payment_method'] ?? 'prepaid') === 'cod' ? 'cod' : 'prepaid';
        $paymentGateway = $paymentMethod === 'cod'
            ? 'cod'
            : (string)($_POST['payment_gateway'] ?? 'razorpay');

        if (!$customerName || !$phone || !$address || !$city || !preg_match('/^\d{6}$/', $pinCode)) {
            $errorMsg = 'Please fill in all required address fields and a valid 6-digit PIN code.';
        } else {
            $ids = array_keys($_SESSION['cart']);
            $placeholders = implode(',', array_fill(0, count($ids), '?'));
            $stmt = $pdo->prepare("SELECT * FROM products WHERE id IN ($placeholders) AND status = 'published'");
            $stmt->execute($ids);
            $rows = $stmt->fetchAll();

            $total = 0.0;
            $bonusEligible = false;
            $lines = [];
            foreach ($rows as $row) {
                $qty = max(1, (int)$_SESSION['cart'][$row['id']]);
                $lineTotal = (float)$row['sale_price'] * $qty;
                $total += $lineTotal;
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

            if ($paymentMethod === 'prepaid' && ($bonusEligible || $total >= 999)) {
                $lines[] = [
                    'product_id' => null,
                    'name' => 'FREE 5 Mukhi Nepali Rudraksha (Worth ₹841)',
                    'unit_price' => 0.0,
                    'qty' => 1,
                    'is_free_gift' => 1,
                ];
            }

            $orderNumber = 'ORD-' . random_int(1000, 99999);
            $ins = $pdo->prepare("INSERT INTO orders (order_number, customer_name, phone, email, address, city, pin_code, gotra_note, payment_method, payment_gateway, display_currency, total_amount) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $ins->execute([$orderNumber, $customerName, $phone, $email, $address, $city, $pinCode, $gotraNote, $paymentMethod, $paymentGateway, $ACTIVE_CURRENCY, $total]);
            $orderId = (int)$pdo->lastInsertId();

            $itemIns = $pdo->prepare("INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, is_free_gift) VALUES (?, ?, ?, ?, ?, ?)");
            foreach ($lines as $line) {
                $itemIns->execute([$orderId, $line['product_id'], $line['name'], $line['unit_price'], $line['qty'], $line['is_free_gift']]);
            }

            if ($email) {
                send_store_email(
                    $email,
                    "Order {$orderNumber} Confirmed — Advitya Sanatani Store",
                    "Namaste {$customerName},\n\nThank you for your order {$orderNumber} via {$paymentGateway}.\nTotal: ₹{$total}\nShiprocket dispatch to {$city} - {$pinCode}."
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
        <p style="margin: 10px 0 18px;">Thank you for your sacred order. Confirmation email sent and Shiprocket dispatch queued.</p>
        <a class="btn-primary" href="index.php">Continue Shopping</a>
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
          <h2 style="font-size: 24px; margin-bottom: 12px;">Indian Gateways &amp; Dispatch</h2>
          <?php if ($errorMsg): ?>
            <p style="color: var(--accent-crimson); font-size: 13px; margin-bottom: 10px;"><?= e($errorMsg) ?></p>
          <?php endif; ?>
          <form method="post">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="action" value="checkout" />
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
            <label>Email (Order &amp; Shiprocket Alerts)</label>
            <input type="email" name="email" />
            <label>Address *</label>
            <input required name="address" />
            <label>City *</label>
            <input required name="city" />
            <label>PIN Code *</label>
            <input required name="pin_code" pattern="\d{6}" maxlength="6" />
            <label>Gotra / Sankalp Name (Optional)</label>
            <input name="gotra_note" />
            <p style="margin: 16px 0; font-weight: 700;">Total Payable: <?= format_price($subtotal) ?></p>
            <button class="btn-primary" type="submit" style="width:100%;">Place Order</button>
          </form>
        </div>
      </div>
    <?php endif; ?>
  </main>
</body>
</html>
