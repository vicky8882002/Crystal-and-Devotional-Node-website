<?php
require_once __DIR__ . '/config.php';

$sent = false;
$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $name = trim((string)($_POST['name'] ?? ''));
    $email = strtolower(trim((string)($_POST['email'] ?? '')));
    $phone = trim((string)($_POST['phone'] ?? ''));
    $subject = trim((string)($_POST['subject'] ?? 'Store Inquiry'));
    $message = trim((string)($_POST['message'] ?? ''));

    if (!$name || !filter_var($email, FILTER_VALIDATE_EMAIL) || !$message) {
        $error = 'Please fill in your name, a valid email address, and your message.';
    } else {
        $pdo->prepare("INSERT INTO contact_inquiries (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)")
            ->execute([$name, $email, $phone, $subject, $message]);

        $storeEmail = getenv('SMTP_FROM') ?: 'orders@advityasanatani.in';
        send_store_email($storeEmail, "[Contact] {$subject} — {$name}", "From: {$name} ({$email}, {$phone})\n\n{$message}");
        send_store_email($email, "Message Received — Advitya Sanatani Store", "Namaste {$name},\n\nThank you for contacting us regarding \"{$subject}\". We will reply shortly.");
        $sent = true;
    }
}
$cartCount = array_sum($_SESSION['cart'] ?? []);
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Contact Us — Advitya Sanatani Store</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <?php $cms = get_homepage_cms($pdo); php_render_site_chrome($pdo, $cms, 'contact'); ?>

  <main class="container" style="padding: 40px 24px;">
    <h1 style="font-size: 36px; margin-bottom: 8px;">Contact Our Sanctum Support Team</h1>
    <p style="font-size: 14px; color: var(--ink-muted); margin-bottom: 24px;">
      Questions about Rudraksha selection, Gotra Sankalp, or international delivery? Send us a message via email below.
    </p>

    <div class="admin-grid">
      <div class="box">
        <h2 style="font-size: 24px; margin-bottom: 12px;">Kashi Sanctum Desk</h2>
        <p style="font-size: 14px; margin-bottom: 8px;"><strong>Email:</strong> <?= e(getenv('SMTP_FROM') ?: 'orders@advityasanatani.in') ?></p>
        <p style="font-size: 14px; margin-bottom: 8px;"><strong>Phone:</strong> +91 98390 11088 (Mon–Sat, 10 AM – 7 PM IST)</p>
        <p style="font-size: 14px; color: var(--ink-muted);">Dashashwamedh Heritage Lane, Varanasi – 221001, Uttar Pradesh</p>
      </div>

      <form method="post" class="box">
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
        <?php if ($sent): ?>
          <div class="prepaid-box">Thank you! Your inquiry was saved and emailed to our team.</div>
        <?php endif; ?>
        <?php if ($error): ?>
          <p style="color: var(--accent-crimson); font-size: 13px;"><?= e($error) ?></p>
        <?php endif; ?>
        <label>Your Name *</label><input required name="name" />
        <label>Your Email ID *</label><input required type="email" name="email" />
        <label>Phone / WhatsApp</label><input type="tel" name="phone" />
        <label>Subject</label><input name="subject" value="Product Consultation / Rudraksha Guidance" />
        <label>Message *</label><textarea required rows="4" name="message"></textarea>
        <button class="btn-primary" type="submit" style="margin-top: 16px;">Send Message via Email</button>
      </form>
    </div>
  </main>
</body>
</html>
