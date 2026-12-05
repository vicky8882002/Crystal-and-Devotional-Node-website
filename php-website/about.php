<?php
require_once __DIR__ . '/config.php';
$cms = get_homepage_cms($pdo);
$story = $cms['storyBanner'];
$cartCount = array_sum($_SESSION['cart'] ?? []);
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>About Us — Advitya Sanatani Store</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <?php php_render_site_chrome($pdo, $cms, 'about'); ?>

  <main class="container" style="padding: 40px 24px;">
    <section class="box" style="padding: 0; overflow: hidden; display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));">
      <div style="padding: 36px;">
        <p style="font-size: 12px; font-weight: 600; color: #9A6F26; letter-spacing: 0.12em; text-transform: uppercase;">
          <?= e((string)$story['eyebrow']) ?>
        </p>
        <h1 style="font-size: 38px; line-height: 1.15; margin: 10px 0 16px;">
          <?= e((string)$story['title']) ?>
        </h1>
        <p style="font-size: 15px; color: var(--ink-muted); margin-bottom: 12px;">
          <?= e((string)$story['body']) ?>
        </p>
        <p style="font-size: 14px; color: var(--ink-muted); margin-bottom: 20px;">
          <?= e((string)$story['secondaryBody']) ?>
        </p>
        <a class="btn-primary" href="index.php">Explore Sacred Offerings</a>
      </div>
      <div style="min-height: 300px;">
        <img src="<?= e((string)$story['imageUrl']) ?>" alt="<?= e((string)$story['title']) ?>" style="width:100%; height:100%; object-fit:cover; display:block;" />
      </div>
    </section>

    <div class="grid-3" style="margin-top: 32px;">
      <div class="box">
        <h2 style="font-size: 22px; margin-bottom: 8px;">Direct Himalayan &amp; Chola Sourcing</h2>
        <p style="font-size: 14px; color: var(--ink-muted);">Partnering directly with forest collectors in Nepal and traditional Kumbakonam sthapatis.</p>
      </div>
      <div class="box">
        <h2 style="font-size: 22px; margin-bottom: 8px;">X-Ray &amp; Botanical Lab Verification</h2>
        <p style="font-size: 14px; color: var(--ink-muted);">Zero dyes, zero synthetic bonding—every rare Rudraksha passes lab verification prior to dispatch.</p>
      </div>
      <div class="box">
        <h2 style="font-size: 22px; margin-bottom: 8px;">Optional Kashi Prana-Pratishtha</h2>
        <p style="font-size: 14px; color: var(--ink-muted);">Add your family Gotra at checkout for traditional Vedic Sankalp energizing before Shiprocket dispatch.</p>
      </div>
    </div>
  </main>
</body>
</html>
