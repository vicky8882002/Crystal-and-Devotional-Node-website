<?php
require_once __DIR__ . '/config.php';

$cms = get_homepage_cms($pdo);
$categories = $cms['categories'] ?? [];
$menuItems = array_filter($cms['menu'] ?? default_menu_items(), fn($m) => !empty($m['enabled']));
$cartCount = array_sum($_SESSION['cart'] ?? []);

$catParam = trim((string)($_GET['cat'] ?? 'all'));
$sortParam = trim((string)($_GET['sort'] ?? 'newest'));
$searchParam = trim((string)($_GET['q'] ?? ''));

$activeCategory = null;
if ($catParam !== '' && strtolower($catParam) !== 'all') {
    foreach ($categories as $cat) {
        $catSlug = (string)($cat['slug'] ?? slugify((string)$cat['name']));
        if (strcasecmp((string)$cat['name'], $catParam) === 0 || strcasecmp($catSlug, $catParam) === 0) {
            $activeCategory = $cat;
            break;
        }
    }
}

$orderClause = match ($sortParam) {
    'price_asc' => 'sale_price ASC, id DESC',
    'price_desc' => 'sale_price DESC, id DESC',
    'featured' => 'prepaid_bonus_eligible DESC, id DESC',
    default => 'id DESC',
};

$whereParts = ["status = 'published'"];
$params = [];

if ($activeCategory) {
    $whereParts[] = 'LOWER(category) = LOWER(?)';
    $params[] = (string)$activeCategory['name'];
} elseif ($catParam !== '' && strtolower($catParam) !== 'all') {
    $whereParts[] = 'LOWER(category) = LOWER(?)';
    $params[] = $catParam;
}

if ($searchParam !== '') {
    $whereParts[] = '(name LIKE ? OR category LIKE ? OR sku LIKE ? OR short_description LIKE ?)';
    $like = '%' . $searchParam . '%';
    array_push($params, $like, $like, $like, $like);
}

$sql = 'SELECT * FROM products WHERE ' . implode(' AND ', $whereParts) . ' ORDER BY ' . $orderClause;
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$products = $stmt->fetchAll();

$heading = $activeCategory
    ? (string)$activeCategory['name']
    : ($catParam !== '' && strtolower($catParam) !== 'all' ? $catParam : 'All Sacred Offerings');
$subtitle = $activeCategory
    ? (string)$activeCategory['subtitle']
    : 'Browse every handcrafted Rudraksha, Chola Brass Idol, Sacred Mala, and Sphatik Shivling.';
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title><?= e($heading) ?> — Advitya Sanatani Store</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <?php php_render_site_chrome($pdo, $cms, 'category'); ?>

  <main class="container" style="padding-top: 32px; padding-bottom: 56px; position:relative; z-index:10;">
    <section class="box" style="background: var(--bg-sand); margin-bottom: 24px;">
      <?= php_render_showcase_header('Curated Collection Page', $heading, $subtitle) ?>
      <?php if ($activeCategory): ?>
        <div style="text-align:center; margin-bottom:14px;">
          <?= php_render_countdown($activeCategory) ?>
        </div>
      <?php elseif (!empty($cms['pageCountdown']['enabled'])): ?>
        <div style="text-align:center; margin-bottom:14px;">
          <?= php_render_countdown($cms['pageCountdown'], 'label', 'endsAt', 'enabled') ?>
        </div>
      <?php endif; ?>

      <div style="display:flex; flex-wrap:wrap; gap:8px; justify-content:center;">
        <a class="<?= strtolower($catParam) === 'all' ? 'btn-primary' : 'btn-secondary' ?>" href="category.php?cat=all&amp;sort=<?= urlencode($sortParam) ?>">
          All Offerings
        </a>
        <?php foreach ($categories as $cat): ?>
          <?php $slug = (string)($cat['slug'] ?? slugify((string)$cat['name'])); ?>
          <a class="<?= ($activeCategory && $activeCategory['name'] === $cat['name']) ? 'btn-primary' : 'btn-secondary' ?>" href="category.php?cat=<?= urlencode($slug) ?>&amp;sort=<?= urlencode($sortParam) ?>">
            <?= e((string)$cat['name']) ?>
          </a>
        <?php endforeach; ?>
      </div>
    </section>

    <form method="get" action="category.php" class="box" style="margin-bottom: 24px; display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between;">
      <input type="hidden" name="cat" value="<?= e($catParam) ?>" />
      <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
        <input name="q" value="<?= e($searchParam) ?>" placeholder="Search Rudraksha, Brass Idol, SKU..." style="min-width:240px; margin-top:0;" />
        <button class="btn-secondary" type="submit">Search</button>
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
        <label style="margin:0; font-size:12px; font-weight:600;">Sort By:</label>
        <select name="sort" onchange="this.form.submit()" style="width:auto; margin-top:0;">
          <option value="newest" <?= $sortParam === 'newest' ? 'selected' : '' ?>>New to Latest</option>
          <option value="price_asc" <?= $sortParam === 'price_asc' ? 'selected' : '' ?>>Price: Low to High</option>
          <option value="price_desc" <?= $sortParam === 'price_desc' ? 'selected' : '' ?>>Price: High to Low</option>
          <option value="featured" <?= $sortParam === 'featured' ? 'selected' : '' ?>>Featured</option>
        </select>
        <?php foreach (['INR', 'USD', 'EUR', 'GBP'] as $c): ?>
          <a class="<?= $ACTIVE_CURRENCY === $c ? 'btn-primary' : 'btn-secondary' ?>" href="category.php?cat=<?= urlencode($catParam) ?>&amp;sort=<?= urlencode($sortParam) ?>&amp;currency=<?= e($c) ?>"><?= e($c) ?></a>
        <?php endforeach; ?>
      </div>
    </form>

    <?php if (empty($products)): ?>
      <div class="box" style="text-align:center; padding: 48px;">
        <h2 style="font-size:26px;">No products found in this category</h2>
        <p style="color:var(--ink-muted); margin-bottom:18px;">View all categories or add a new item inside the Admin Panel.</p>
        <a class="btn-primary" href="category.php?cat=all">Browse All Offerings</a>
      </div>
    <?php else: ?>
      <div class="grid-3">
        <?php foreach ($products as $p): ?>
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
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
  </main>

  <footer style="background: var(--bg-sand); border-top: 1px solid var(--border-warm); padding: 28px 0;">
    <div class="container" style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:16px; font-size:13px;">
      <strong>Advitya Sanatani Store</strong>
      <div style="display:flex; gap:16px; flex-wrap:wrap;">
        <a href="category.php?cat=all">All Categories</a>
        <a href="track.php">Track Order</a>
        <a href="about.php">About Us</a>
        <a href="contact.php">Contact Us</a>
        <a href="policies.php">Policies &amp; Terms</a>
        <a href="account.php">Account</a>
        <a href="admin.php">Admin Panel</a>
      </div>
    </div>
  </footer>
</body>
</html>
