CREATE DATABASE IF NOT EXISTS advitya_sanatani CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE advitya_sanatani;

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  sku VARCHAR(64) NOT NULL,
  category VARCHAR(100) NOT NULL DEFAULT 'Rudraksha',
  product_type ENUM('simple','grouped','variable','external','virtual','downloadable') NOT NULL DEFAULT 'simple',
  regular_price DECIMAL(10,2) NOT NULL,
  sale_price DECIMAL(10,2) NOT NULL,
  stock INT NOT NULL DEFAULT 10,
  low_stock_threshold INT NOT NULL DEFAULT 5,
  backorder_mode ENUM('deny','notify','allow') NOT NULL DEFAULT 'deny',
  weight_kg DECIMAL(8,3) NOT NULL DEFAULT 0.350,
  shipping_class VARCHAR(64) NULL,
  tax_class VARCHAR(64) NOT NULL DEFAULT 'standard',
  tax_mode ENUM('exclusive','inclusive','exclusive_after_coupon','exclusive_after_shipping','inclusive_after_coupon','inclusive_after_shipping') NOT NULL DEFAULT 'inclusive',
  hsn_code VARCHAR(32) NULL,
  shiprocket_product_id VARCHAR(64) NULL,
  digital_file_url VARCHAR(255) NULL,
  download_limit INT NULL DEFAULT 3,
  download_expiry_days INT NULL DEFAULT 30,
  tags_json TEXT NULL,
  attributes_json TEXT NULL,
  upsell_ids_json TEXT NULL,
  cross_sell_ids_json TEXT NULL,
  origin VARCHAR(120) NOT NULL DEFAULT 'Himalayan Nepal',
  short_description TEXT,
  description TEXT,
  ritual_note TEXT,
  image_path VARCHAR(255) NOT NULL,
  prepaid_bonus_eligible TINYINT(1) NOT NULL DEFAULT 1,
  countdown_enabled TINYINT(1) NOT NULL DEFAULT 0,
  countdown_label VARCHAR(120) NULL,
  countdown_ends_at VARCHAR(64) NULL,
  status ENUM('published','draft') NOT NULL DEFAULT 'published',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_number VARCHAR(40) NOT NULL UNIQUE,
  customer_name VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(150),
  address TEXT NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NULL,
  country VARCHAR(100) NOT NULL DEFAULT 'India',
  pin_code VARCHAR(10) NOT NULL,
  gotra_note VARCHAR(255),
  payment_method ENUM('prepaid','cod') NOT NULL DEFAULT 'prepaid',
  payment_gateway VARCHAR(50) NOT NULL DEFAULT 'razorpay',
  display_currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  coupon_code VARCHAR(64) NULL,
  coupon_discount DECIMAL(10,2) NOT NULL DEFAULT 0,
  shipping_fee DECIMAL(10,2) NOT NULL DEFAULT 0,
  shipping_method_name VARCHAR(150) NULL,
  tax_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  refunded_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  courier_id VARCHAR(64) NULL,
  courier_name VARCHAR(120) NULL,
  shiprocket_awb VARCHAR(100) NULL,
  tracking_url VARCHAR(500) NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  source ENUM('storefront','manual','csv_import') NOT NULL DEFAULT 'storefront',
  status ENUM('processing','shipped','delivered','cancelled','refunded','failed') NOT NULL DEFAULT 'processing',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NULL,
  product_name VARCHAR(255) NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  quantity INT NOT NULL,
  tax_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  is_free_gift TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS product_reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NULL,
  order_number VARCHAR(40) NULL,
  customer_name VARCHAR(150) NOT NULL,
  customer_email VARCHAR(150) NOT NULL,
  rating TINYINT NOT NULL DEFAULT 5,
  title VARCHAR(200) NULL,
  comment TEXT NOT NULL,
  verified_buyer TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('pending','published') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS coupons (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(64) NOT NULL UNIQUE,
  discount_type ENUM('percentage','fixed_cart','fixed_product') NOT NULL DEFAULT 'percentage',
  amount DECIMAL(10,2) NOT NULL,
  eligibility ENUM('all','first_order','first_n_orders','old_customer') NOT NULL DEFAULT 'all',
  eligibility_order_count INT NOT NULL DEFAULT 1,
  max_uses INT NOT NULL DEFAULT 100,
  used_count INT NOT NULL DEFAULT 0,
  min_spend DECIMAL(10,2) NOT NULL DEFAULT 0,
  free_shipping TINYINT(1) NOT NULL DEFAULT 0,
  expires_at DATETIME NULL,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS shipping_zones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  countries_json TEXT NOT NULL,
  states_json TEXT NOT NULL,
  pin_prefixes_json TEXT NOT NULL,
  flat_rate DECIMAL(10,2) NOT NULL DEFAULT 0,
  free_shipping_threshold DECIMAL(10,2) NOT NULL DEFAULT 0,
  per_kg_rate DECIMAL(10,2) NOT NULL DEFAULT 0,
  enabled TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS shipping_methods (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  method_type ENUM('local_pickup','flat_rate','live_carrier') NOT NULL DEFAULT 'flat_rate',
  region ENUM('india','global','all') NOT NULL DEFAULT 'all',
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  free_over_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  estimated_days VARCHAR(64) NULL,
  pickup_address VARCHAR(255) NULL,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT IGNORE INTO shipping_methods (id, name, method_type, region, price, free_over_amount, estimated_days, pickup_address, enabled) VALUES
(1, 'India Standard Insured Dispatch (Shiprocket / Delhivery)', 'live_carrier', 'india', 79.00, 999.00, '3-5 business days', '', 1),
(2, 'India Priority Air Express (Blue Dart / DTDC)', 'live_carrier', 'india', 149.00, 0.00, '1-3 business days', '', 1),
(3, 'Worldwide International Air Express (DHL / FedEx)', 'live_carrier', 'global', 1450.00, 12000.00, '5-9 business days', '', 1),
(4, 'Local Pickup — Kashi Sanctum Desk', 'local_pickup', 'india', 0.00, 0.00, 'Same-day pickup', 'Dashashwamedh Sanctum Counter, Varanasi', 1);

CREATE TABLE IF NOT EXISTS cms_posts_pages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  type ENUM('post','page') NOT NULL DEFAULT 'page',
  status ENUM('published','draft') NOT NULL DEFAULT 'published',
  excerpt TEXT NULL,
  content LONGTEXT NOT NULL,
  featured_image_url VARCHAR(255) NULL,
  video_url VARCHAR(255) NULL,
  blocks_json LONGTEXT NULL,
  app_sync_enabled TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admin_users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  role ENUM('super_admin','catalog_manager','order_fulfillment','support') NOT NULL DEFAULT 'catalog_manager',
  password_hash VARCHAR(255) NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  totp_enabled TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS webhooks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  event VARCHAR(64) NOT NULL,
  target_url VARCHAR(500) NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS product_notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL,
  product_id INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admin_settings (
  id INT PRIMARY KEY DEFAULT 1,
  website_name VARCHAR(150) NOT NULL DEFAULT 'Advitya Sanatani Store',
  invoice_prefix VARCHAR(32) NOT NULL DEFAULT 'INV-',
  invoice_suffix VARCHAR(32) NOT NULL DEFAULT '',
  courier_partners_json LONGTEXT NULL,
  email VARCHAR(150) NULL,
  password_hash VARCHAR(255) NOT NULL,
  totp_secret VARCHAR(64) NULL,
  totp_enabled TINYINT(1) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(30) NULL,
  password_hash VARCHAR(255) NOT NULL,
  auth_provider ENUM('email','google','microsoft','guest_auto') NOT NULL DEFAULT 'email',
  saved_addresses_json LONGTEXT NULL,
  totp_secret VARCHAR(64) NULL,
  totp_enabled TINYINT(1) NOT NULL DEFAULT 0,
  account_disabled TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS password_resets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL,
  role ENUM('customer','admin') NOT NULL DEFAULT 'customer',
  purpose ENUM('password_reset','totp_recovery') NOT NULL DEFAULT 'password_reset',
  otp_hash VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS contact_inquiries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NULL,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS homepage_cms (
  id INT PRIMARY KEY DEFAULT 1,
  content_json LONGTEXT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT IGNORE INTO products (name, slug, sku, category, regular_price, sale_price, stock, origin, short_description, description, ritual_note, image_path, prepaid_bonus_eligible, countdown_enabled, countdown_label, countdown_ends_at, status) VALUES
('Nirakar (Zero) Mukhi Rudraksha — Nepal', 'nirakar-zero-mukhi-rudraksha', 'ADV-RUD-000', 'Rudraksha', 2879.00, 1151.00, 24, 'Himalayan Nepal',
 'Rare formless Nirakar (Zero Mukhi) Nepali Rudraksha symbolizing Parabrahman—boundless stillness and protection.',
 'Sourced ethically from mature Elaeocarpus ganitrus groves in Nepal, the Nirakar Rudraksha carries an uninterrupted organic surface symbolizing Nirguna Shiva.',
 'Cleanse gently with Ganga Jal on a Monday morning and chant Om Namah Shivaya 108 times.',
 'uploads/product_nirakar_rudraksha_1796471959626.jpg', 1, 1, '60% Off + Free 5 Mukhi Ends In', '2026-12-31T23:59:00Z', 'published'),
('Chola Heritage Antique Brass Ganesha Idol', 'chola-heritage-brass-ganesha', 'ADV-BRS-101', 'Brass Idols', 6400.00, 4850.00, 9, 'Kumbakonam',
 'Museum-grade solid brass Vighnaharta Ganesha cast using traditional lost-wax craftsmanship.',
 'Hand-cast by sthapatis in Kumbakonam with antique temple patina.',
 'Wipe dry with a soft cotton cloth after abhishekam.',
 'uploads/product_brass_ganesha_1796471961255.jpg', 1, 1, 'Foundry Casting Batch Ends In', '2026-12-31T23:59:00Z', 'published');
