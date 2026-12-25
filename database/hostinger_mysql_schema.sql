-- Hostinger Built-in MySQL / MariaDB Schema for Thrifts & Fits by Hershe (shop.hersheofficial.com)
-- Note: The backend server also creates these tables automatically on startup if MySQL env vars are configured.

CREATE TABLE IF NOT EXISTS categories (
  `key` VARCHAR(120) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  image VARCHAR(500) NOT NULL,
  bg VARCHAR(500) NOT NULL,
  full_bleed TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
  id VARCHAR(120) PRIMARY KEY,
  slug VARCHAR(191) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  category_key VARCHAR(120) NOT NULL,
  collection VARCHAR(160) NOT NULL DEFAULT 'New Arrivals',
  price DOUBLE NOT NULL,
  compare_at_price DOUBLE NULL,
  stock INT NOT NULL DEFAULT 0,
  variations_json LONGTEXT NOT NULL,
  images_json LONGTEXT NOT NULL,
  badge VARCHAR(120) DEFAULT 'Iterate',
  badge_tag VARCHAR(120) NULL,
  is_featured TINYINT(1) NOT NULL DEFAULT 1,
  is_new_arrival TINYINT(1) NOT NULL DEFAULT 1,
  is_archived TINYINT(1) NOT NULL DEFAULT 0,
  rating DOUBLE NOT NULL DEFAULT 5.0,
  reviews_count INT NOT NULL DEFAULT 0,
  material TEXT NOT NULL,
  dimensions VARCHAR(255) NOT NULL,
  description LONGTEXT NOT NULL,
  shipping_info TEXT NOT NULL,
  card_gradient VARCHAR(500) NOT NULL,
  full_bleed TINYINT(1) NOT NULL DEFAULT 0,
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS promotions (
  id VARCHAR(120) PRIMARY KEY,
  code VARCHAR(120) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  discount_type VARCHAR(20) NOT NULL,
  discount_value DOUBLE NOT NULL,
  min_spend DOUBLE NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS store_settings (
  `key` VARCHAR(120) PRIMARY KEY,
  value_json LONGTEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(120) PRIMARY KEY,
  reference_number VARCHAR(120) NOT NULL UNIQUE,
  idempotency_key VARCHAR(191) NULL UNIQUE,
  customer_name VARCHAR(255) NOT NULL,
  customer_email VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(80) NOT NULL,
  address_street TEXT NOT NULL,
  address_city VARCHAR(160) NOT NULL,
  address_province VARCHAR(160) NOT NULL,
  address_postal VARCHAR(60) NOT NULL DEFAULT '',
  order_notes TEXT NOT NULL,
  items_json LONGTEXT NOT NULL,
  subtotal DOUBLE NOT NULL,
  discount_code VARCHAR(120) NULL,
  discount_amount DOUBLE NOT NULL DEFAULT 0,
  shipping_fee DOUBLE NOT NULL DEFAULT 0,
  total DOUBLE NOT NULL,
  payment_method VARCHAR(120) NOT NULL,
  payment_reference VARCHAR(191) NOT NULL DEFAULT '',
  paymongo_session_id VARCHAR(191) NULL,
  payment_status VARCHAR(80) NOT NULL DEFAULT 'Pending',
  order_status VARCHAR(80) NOT NULL DEFAULT 'Pending',
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL,
  country_code VARCHAR(16) NOT NULL DEFAULT '',
  destination_zone VARCHAR(32) NOT NULL DEFAULT '',
  validated_address_json LONGTEXT NOT NULL,
  reward_tier VARCHAR(60) NOT NULL DEFAULT 'regular',
  reward_summary VARCHAR(255) NOT NULL DEFAULT '',
  qualifying_orders_at_checkout INT NOT NULL DEFAULT 0,
  payment_method_key VARCHAR(60) NOT NULL DEFAULT '',
  currency VARCHAR(16) NOT NULL DEFAULT 'HKD',
  policy_accepted TINYINT(1) NOT NULL DEFAULT 0,
  payment_proof_image LONGTEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payment_transactions (
  id VARCHAR(120) PRIMARY KEY,
  order_id VARCHAR(120) NOT NULL,
  order_ref VARCHAR(120) NOT NULL,
  customer_name VARCHAR(255) NOT NULL,
  customer_email VARCHAR(255) NOT NULL,
  payment_method_key VARCHAR(60) NOT NULL,
  payment_method_label VARCHAR(120) NOT NULL,
  amount_hkd DOUBLE NOT NULL,
  currency VARCHAR(16) NOT NULL DEFAULT 'HKD',
  payment_reference VARCHAR(191) NOT NULL DEFAULT '',
  proof_image_data LONGTEXT NULL,
  status VARCHAR(80) NOT NULL DEFAULT 'Pending Verification',
  verified_by_admin TINYINT(1) NOT NULL DEFAULT 0,
  notes TEXT NULL,
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inquiries (
  id VARCHAR(120) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  message LONGTEXT NOT NULL,
  status VARCHAR(60) NOT NULL DEFAULT 'New',
  created_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subscribers (
  id VARCHAR(120) PRIMARY KEY,
  email VARCHAR(191) NOT NULL UNIQUE,
  created_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reward_transactions (
  id VARCHAR(120) PRIMARY KEY,
  customer_key VARCHAR(191) NOT NULL,
  customer_email VARCHAR(191) NOT NULL DEFAULT '',
  customer_phone VARCHAR(80) NOT NULL DEFAULT '',
  order_id VARCHAR(120) NOT NULL,
  order_ref VARCHAR(120) NOT NULL,
  reward_type VARCHAR(80) NOT NULL,
  milestone_index INT NOT NULL DEFAULT 0,
  discount_amount DOUBLE NOT NULL DEFAULT 0,
  shipping_saved DOUBLE NOT NULL DEFAULT 0,
  status VARCHAR(60) NOT NULL DEFAULT 'Applied',
  note TEXT NOT NULL,
  created_at VARCHAR(40) NOT NULL,
  UNIQUE KEY uniq_order_reward (order_id, reward_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
