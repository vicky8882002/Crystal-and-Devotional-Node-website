CREATE DATABASE IF NOT EXISTS advitya_sanatani CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE advitya_sanatani;

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  sku VARCHAR(64) NOT NULL,
  category VARCHAR(100) NOT NULL DEFAULT 'Rudraksha',
  regular_price DECIMAL(10,2) NOT NULL,
  sale_price DECIMAL(10,2) NOT NULL,
  stock INT NOT NULL DEFAULT 10,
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
  pin_code VARCHAR(10) NOT NULL,
  gotra_note VARCHAR(255),
  payment_method ENUM('prepaid','cod') NOT NULL DEFAULT 'prepaid',
  payment_gateway VARCHAR(50) NOT NULL DEFAULT 'razorpay',
  display_currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  shiprocket_awb VARCHAR(100) NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  status ENUM('processing','shipped','delivered','cancelled') NOT NULL DEFAULT 'processing',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NULL,
  product_name VARCHAR(255) NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  quantity INT NOT NULL,
  is_free_gift TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS product_notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL,
  product_id INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admin_settings (
  id INT PRIMARY KEY DEFAULT 1,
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
  auth_provider ENUM('email','google','microsoft') NOT NULL DEFAULT 'email',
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
