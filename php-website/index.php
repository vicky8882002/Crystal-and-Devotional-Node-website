<?php
require_once __DIR__ . '/config.php';

$sortParam = trim((string)($_GET['sort'] ?? 'newest'));
$orderClause = match ($sortParam) {
    'price_asc' => 'sale_price ASC, id DESC',
    'price_desc' => 'sale_price DESC, id DESC',
    default => 'id DESC',
};

$products = $pdo->query("SELECT * FROM products WHERE status = 'published' ORDER BY {$orderClause}")->fetchAll();
$cms = get_homepage_cms($pdo);
$summer = $cms['summerBanner'];
$story = $cms['storyBanner'];
$categories = $cms['categories'] ?? [];
$menuItems = array_filter($cms['menu'] ?? default_menu_items(), fn($m) => !empty($m['enabled']));
$cartCount = array_sum($_SESSION['cart'] ?? []);

$render_product_card = function (array $p): void {
    ?>
    <article class="card">
      <a href="product.php?slug=<?= e($p['slug']) ?>">
        <img src="<?= e($p['image_path']) ?>" alt="<?= e($p['name']) ?>" />
      </a>
      <div class="card-body">
        <div class="meta"><?= e($p['category']) ?> · <?= e($p['origin']) ?></div>
        <h3 style="font-size: 22px; margin-bottom: 8px;">
          <a href="product.php?slug=<?= e($p['slug']) ?>" style="color: inherit; text-decoration: none;">
            <?= e($p['name']) ?>
          </a>
        </h3>
        <?= php_render_countdown($p, 'countdown_label', 'countdown_ends_at', 'countdown_enabled') ?>
        <p style="font-size: 14px; color: var(--ink-muted);"><?= e((string)$p['short_description']) ?></p>
        <div class="price-row">
          <span class="sale-price"><?= format_price((float)$p['sale_price']) ?></span>
          <?php if ((float)$p['regular_price'] > (float)$p['sale_price']): ?>
            <span class="regular-price"><?= format_price((float)$p['regular_price']) ?></span>
          <?php endif; ?>
        </div>
        <form method="post" action="cart.php" style="display:flex; gap:8px;">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
          <input type="hidden" name="action" value="add" />
          <input type="hidden" name="product_id" value="<?= (int)$p['id'] ?>" />
          <input type="hidden" name="quantity" value="1" />
          <a class="btn-secondary" href="product.php?slug=<?= e($p['slug']) ?>">View</a>
          <button class="btn-primary" type="submit">Add to Cart</button>
        </form>
      </div>
    </article>
    <?php
};

$render_split_pair = function (array $left, array $right): void {
    ?>
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 20px; margin-top: 26px;">
      <?php foreach ([$left, $right] as $b): ?>
        <?php $catSlug = strtolower((string)($b['targetCategory'] ?? 'all')) === 'all' ? 'all' : slugify((string)$b['targetCategory']); ?>
        <a href="category.php?cat=<?= urlencode($catSlug) ?>" class="card" style="position:relative; min-height: 290px; display:flex; align-items:flex-end; text-decoration:none; color:#FAF7F2; overflow:hidden;">
          <?= php_render_banner_media($b, (string)$b['title'], 'position:absolute; inset:0; width:100%; height:100%; object-fit:cover;') ?>
          <div style="position:absolute; inset:0; background:linear-gradient(to top, rgba(31,26,22,0.88), rgba(31,26,22,0.35), transparent);"></div>
          <div style="position:relative; padding: 26px;">
            <p style="font-size:11px; text-transform:uppercase; letter-spacing:0.12em; color:#E8C67A; margin-bottom:4px;"><?= e((string)$b['eyebrow']) ?></p>
            <h3 style="font-size:26px; color:#FAF7F2; margin-bottom:6px;"><?= e((string)$b['title']) ?></h3>
            <p style="font-size:13px; color:#E4D9C8; margin-bottom:10px;"><?= e((string)$b['subtitle']) ?></p>
            <span style="font-size:12px; font-weight:600; color:#F2D89B;"><?= e((string)$b['ctaLabel']) ?> →</span>
          </div>
        </a>
      <?php endforeach; ?>
    </div>
    <?php
};
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Advitya Sanatani Store — Sacred Rudraksha &amp; Brass Artifacts</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <?php php_render_site_chrome($pdo, $cms, 'home'); ?>
  <?php
    $pc = $cms['pageCountdown'] ?? [];
    $pcPages = (array)($pc['pages'] ?? ['home']);
    $showHomePc = !empty($pc['enabled']) && in_array('home', $pcPages, true);
  ?>

  <main class="container" style="padding-top: 32px; padding-bottom: 56px; position:relative; z-index:10;">
    <?php if (!empty($summer['enabled'])): ?>
      <section class="box" style="background: var(--bg-sand); padding: 0; overflow: hidden; display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); margin-bottom: 36px;">
        <div style="padding: 36px;">
          <p style="font-size: 12px; font-weight: 600; color: #9A6F26; letter-spacing: 0.12em; text-transform: uppercase;">
            <?= e((string)$summer['eyebrow']) ?>
          </p>
          <h1 style="font-size: 40px; line-height: 1.1; margin: 10px 0 14px;">
            <?= e((string)$summer['title']) ?>
          </h1>
          <p style="color: var(--ink-muted); margin-bottom: 18px; font-size: 15px;">
            <?= e((string)$summer['subtitle']) ?>
          </p>
          <?php if ($showHomePc): ?>
            <div style="margin-bottom: 18px;">
              <?= php_render_countdown($pc, 'label', 'endsAt', 'enabled') ?>
            </div>
          <?php endif; ?>
          <a class="btn-primary" href="category.php?cat=<?= urlencode(strtolower((string)($summer['targetCategory'] ?? 'All')) === 'all' ? 'all' : slugify((string)$summer['targetCategory'])) ?>">
            <?= e((string)$summer['ctaLabel']) ?>
          </a>
        </div>
        <div style="min-height: 280px;">
          <?= php_render_banner_media($summer, (string)$summer['title']) ?>
        </div>
      </section>
    <?php endif; ?>

    <!-- SECTION 1: CENTERED ALL CATEGORIES SHOWCASE + OFFERINGS + 1/2 & 1/2 SPLIT BANNERS -->
    <section id="all-categories" style="margin-bottom: 48px;">
      <?= php_render_showcase_header('Complete Sacred Sanctuary', 'All Categories & Featured Offerings') ?>
      <?php if (empty($summer['enabled']) && $showHomePc): ?>
        <div style="text-align:center; margin-bottom:14px;">
          <?= php_render_countdown($pc, 'label', 'endsAt', 'enabled') ?>
        </div>
      <?php endif; ?>

      <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:22px;">
        <form method="get" style="margin:0;">
          <select name="sort" onchange="this.form.submit()" style="width:auto; margin:0;">
            <option value="newest" <?= $sortParam === 'newest' ? 'selected' : '' ?>>New to Latest</option>
            <option value="price_asc" <?= $sortParam === 'price_asc' ? 'selected' : '' ?>>Price: Low to High</option>
            <option value="price_desc" <?= $sortParam === 'price_desc' ? 'selected' : '' ?>>Price: High to Low</option>
          </select>
        </form>
        <?php foreach (['INR', 'USD', 'EUR', 'GBP'] as $c): ?>
          <a class="<?= $ACTIVE_CURRENCY === $c ? 'btn-primary' : 'btn-secondary' ?>" href="?currency=<?= e($c) ?>&amp;sort=<?= urlencode($sortParam) ?>"><?= e($c) ?></a>
        <?php endforeach; ?>
        <a class="btn-secondary" href="category.php?cat=all">Browse All Page →</a>
      </div>

      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px; margin-bottom: 28px;">
        <?php foreach ($categories as $cat): ?>
          <?php $catSlug = (string)($cat['slug'] ?? slugify((string)$cat['name'])); ?>
          <a href="category.php?cat=<?= urlencode($catSlug) ?>" class="sanctum-cat-card">
            <div class="sanctum-cat-ring">
              <img src="<?= e((string)$cat['imageUrl']) ?>" alt="<?= e((string)$cat['name']) ?>" />
            </div>
            <h3 style="font-size: 20px; margin-bottom: 4px;"><?= e((string)$cat['name']) ?></h3>
            <p style="font-size: 12px; color: var(--ink-muted); margin: 0 0 8px;"><?= e((string)$cat['subtitle']) ?></p>
            <?= php_render_countdown($cat) ?>
          </a>
        <?php endforeach; ?>
      </div>

      <div class="grid-3">
        <?php foreach (array_slice($products, 0, 6) as $p): ?>
          <?php $render_product_card($p); ?>
        <?php endforeach; ?>
      </div>

      <?php $render_split_pair($cms['allSplitLeftBanner'], $cms['allSplitRightBanner']); ?>
    </section>

    <!-- REPEATING RHYTHM: CENTERED CATEGORY SHOWCASE -> 1/2 + 1/2 BANNERS -> 1 FULL-WIDTH BANNER -->
    <?php foreach ($categories as $cat): ?>
      <?php if (isset($cat['showOnHome']) && !$cat['showOnHome']) continue; ?>
      <?php
        $catSlug = (string)($cat['slug'] ?? slugify((string)$cat['name']));
        $catProducts = array_values(array_filter(
            $products,
            fn($p) => strcasecmp((string)$p['category'], (string)$cat['name']) === 0
        ));
      ?>
      <section style="margin-bottom: 52px; padding-top: 36px; border-top: 1px solid var(--border-warm);">
        <?= php_render_showcase_header('Category Showcase', (string)$cat['name'], (string)$cat['subtitle']) ?>

        <div style="display:flex; justify-content:center; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:18px;">
          <?= php_render_countdown($cat) ?>
          <a class="btn-secondary" href="category.php?cat=<?= urlencode($catSlug) ?>">View All <?= e((string)$cat['name']) ?> →</a>
        </div>

        <?php if (!empty($catProducts)): ?>
          <div class="grid-3">
            <?php foreach (array_slice($catProducts, 0, 3) as $p): ?>
              <?php $render_product_card($p); ?>
            <?php endforeach; ?>
          </div>
        <?php else: ?>
          <div class="box" style="text-align:center; color:var(--ink-muted); font-size:14px;">
            Add products under <strong><?= e((string)$cat['name']) ?></strong> in the Admin Panel to showcase them here.
          </div>
        <?php endif; ?>

        <?php
          if (!empty($cat['splitLeftBanner']) && !empty($cat['splitRightBanner'])) {
              $render_split_pair($cat['splitLeftBanner'], $cat['splitRightBanner']);
          }
          if (!empty($cat['fullBanner'])):
              $fb = $cat['fullBanner'];
        ?>
          <a href="category.php?cat=<?= urlencode($catSlug) ?>" class="card" style="position:relative; min-height: 260px; display:flex; align-items:center; text-decoration:none; color:#FAF7F2; margin-top: 22px; overflow:hidden;">
            <?= php_render_banner_media($fb, (string)$fb['title'], 'position:absolute; inset:0; width:100%; height:100%; object-fit:cover;') ?>
            <div style="position:absolute; inset:0; background:linear-gradient(to right, rgba(31,26,22,0.88), rgba(31,26,22,0.6), rgba(31,26,22,0.2));"></div>
            <div style="position:relative; padding: 36px; max-width: 660px;">
              <p style="font-size:11px; text-transform:uppercase; letter-spacing:0.12em; color:#E8C67A; margin-bottom:6px;"><?= e((string)$fb['eyebrow']) ?></p>
              <h3 style="font-size:32px; color:#FAF7F2; margin-bottom:8px;"><?= e((string)$fb['title']) ?></h3>
              <p style="font-size:14px; color:#E4D9C8; margin-bottom:16px;"><?= e((string)$fb['subtitle']) ?></p>
              <span class="btn-primary" style="display:inline-block; background:#FAF7F2; color:#1F1A16;"><?= e((string)$fb['ctaLabel']) ?> →</span>
            </div>
          </a>
        <?php endif; ?>
      </section>
    <?php endforeach; ?>

    <!-- Story / Heritage Banner -->
    <section class="box" style="margin-top: 24px; padding: 0; overflow: hidden; display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));">
      <div style="min-height: 280px;">
        <?= php_render_banner_media($story, (string)$story['title']) ?>
      </div>
      <div style="padding: 36px;">
        <p style="font-size: 12px; font-weight: 600; color: #9A6F26; letter-spacing: 0.12em; text-transform: uppercase;">
          <?= e((string)$story['eyebrow']) ?>
        </p>
        <h2 style="font-size: 32px; margin: 8px 0 12px;"><?= e((string)$story['title']) ?></h2>
        <p style="font-size: 14px; color: var(--ink-muted); margin-bottom: 10px;"><?= e((string)$story['body']) ?></p>
        <p style="font-size: 13px; color: var(--ink-muted); margin-bottom: 18px;"><?= e((string)$story['secondaryBody']) ?></p>
        <a class="btn-secondary" href="about.php">Read Our Full Story</a>
      </div>
    </section>

    <!-- Google Business Reviews -->
    <?php $grev = $cms['googleReviews'] ?? []; ?>
    <?php if (!empty($grev['enabled'])): ?>
      <section style="margin-top: 48px;">
        <div class="box" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px; background:var(--bg-sand);">
          <div>
            <p style="font-size:11px; text-transform:uppercase; letter-spacing:0.14em; font-weight:700; color:#9A6F26;">Verified Google Business Profile</p>
            <h2 style="font-size:30px; margin:4px 0;"><?= e((string)($grev['businessName'] ?? 'Advitya Sanatani Store')) ?></h2>
            <p style="font-size:14px; color:var(--ink-muted); margin:0;">
              <strong style="color:#B58938;">★★★★★ <?= number_format((float)($grev['rating'] ?? 4.9), 1) ?> / 5.0</strong>
              · Based on <?= number_format((int)($grev['totalReviews'] ?? 1480)) ?> Google Reviews
            </p>
          </div>
          <?php if (!empty($grev['googleMapsUrl'])): ?>
            <a class="btn-secondary" href="<?= e((string)$grev['googleMapsUrl']) ?>" target="_blank" rel="noopener noreferrer">View on Google Maps ↗</a>
          <?php endif; ?>
        </div>
        <div class="slider-wrap" data-slider data-interval="4400">
          <div class="slider-viewport">
            <div class="slider-track">
              <?php foreach ((array)($grev['reviews'] ?? []) as $rev): ?>
                <div class="slider-slide">
                  <div class="box" style="height:100%; display:flex; flex-direction:column; justify-content:space-between;">
                    <div>
                      <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:12px;">
                        <span style="color:#D97706;"><?= str_repeat('★', max(1, min(5, (int)($rev['rating'] ?? 5)))) ?></span>
                        <span style="color:var(--ink-muted);"><?= e((string)($rev['relativeTime'] ?? '')) ?></span>
                      </div>
                      <p style="font-size:14px; margin-bottom:14px;">"<?= e((string)($rev['comment'] ?? '')) ?>"</p>
                    </div>
                    <strong style="font-size:13px;"><?= e((string)($rev['reviewerName'] ?? '')) ?></strong>
                  </div>
                </div>
              <?php endforeach; ?>
            </div>
          </div>
          <div class="slider-controls">
            <div class="slider-dots"></div>
            <div style="display:flex; gap:6px; align-items:center;">
              <button type="button" class="slider-btn" data-slider-toggle aria-label="Pause auto-slide">❚❚</button>
              <button type="button" class="slider-btn" data-slider-prev aria-label="Previous review">‹</button>
              <button type="button" class="slider-btn" data-slider-next aria-label="Next review">›</button>
            </div>
          </div>
        </div>
      </section>
    <?php endif; ?>

    <!-- Testimonials Sliding Carousel -->
    <section style="margin-top: 40px;">
      <?= php_render_showcase_header('Devotee Reflections', 'Words from Our Devotees') ?>
      <div class="slider-wrap" data-slider data-interval="4800">
        <div class="slider-viewport">
          <div class="slider-track">
            <?php foreach ($cms['testimonials'] as $t): ?>
              <div class="slider-slide">
                <div class="box" style="height:100%; display:flex; flex-direction:column; justify-content:space-between;">
                  <p style="font-size: 14px; font-style: italic; margin-bottom: 16px;">"<?= e((string)$t['quote']) ?>"</p>
                  <div>
                    <strong style="display:block; font-size: 14px;"><?= e((string)$t['customerName']) ?></strong>
                    <span style="font-size: 12px; color: var(--ink-muted);"><?= e((string)$t['locationRole']) ?> · <?= e((string)$t['productPurchased']) ?></span>
                  </div>
                </div>
              </div>
            <?php endforeach; ?>
          </div>
        </div>
        <div class="slider-controls">
          <div class="slider-dots"></div>
          <div style="display:flex; gap:6px; align-items:center;">
            <button type="button" class="slider-btn" data-slider-toggle aria-label="Pause auto-slide">❚❚</button>
            <button type="button" class="slider-btn" data-slider-prev aria-label="Previous story">‹</button>
            <button type="button" class="slider-btn" data-slider-next aria-label="Next story">›</button>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer style="background: var(--bg-sand); border-top: 1px solid var(--border-warm); padding: 28px 0; position:relative; z-index:10;">
    <div class="container" style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:16px; font-size:13px;">
      <strong>Advitya Sanatani Store</strong>
      <div style="display:flex; gap:16px; flex-wrap:wrap;">
        <a href="category.php?cat=all">All Categories</a>
        <a href="track.php">Track Order</a>
        <a href="about.php">About Us</a>
        <a href="contact.php">Contact Us</a>
        <a href="policies.php">Policies &amp; Terms</a>
        <a href="account.php">Customer Account</a>
        <a href="admin.php">Admin Panel</a>
      </div>
    </div>
  </footer>
</body>
</html>
