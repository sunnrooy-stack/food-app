const path = require('node:path');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = process.env.DB_PATH || path.join(dataDir, 'food_delivery.db');
const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

function normalizeRow(row) {
  if (!row) return null;
  return Object.assign({}, row);
}

function get(sql, params = []) {
  const stmt = db.prepare(sql);
  return normalizeRow(stmt.get(...params));
}

function all(sql, params = []) {
  const stmt = db.prepare(sql);
  return stmt.all(...params).map((row) => Object.assign({}, row));
}

function run(sql, params = []) {
  const stmt = db.prepare(sql);
  return stmt.run(...params);
}

function transaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT NOT NULL UNIQUE,
      name TEXT DEFAULT 'Foodie Guest',
      email TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      default_city TEXT DEFAULT 'Bengaluru',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS otp_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT NOT NULL,
      otp_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts INTEGER DEFAULT 0,
      verified INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      label TEXT NOT NULL DEFAULT 'Home',
      recipient_name TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      full_address TEXT NOT NULL,
      landmark TEXT DEFAULT '',
      city TEXT NOT NULL DEFAULT 'Bengaluru',
      pincode TEXT NOT NULL DEFAULT '560001',
      lat REAL DEFAULT 12.9716,
      lng REAL DEFAULT 77.5946,
      is_default INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      icon TEXT NOT NULL,
      image_url TEXT NOT NULL,
      description TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS restaurants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      cuisine TEXT NOT NULL,
      description TEXT NOT NULL,
      rating REAL NOT NULL DEFAULT 4.5,
      review_count INTEGER NOT NULL DEFAULT 120,
      delivery_time_min INTEGER NOT NULL DEFAULT 25,
      delivery_time_max INTEGER NOT NULL DEFAULT 35,
      price_for_two INTEGER NOT NULL DEFAULT 500,
      distance_km REAL NOT NULL DEFAULT 2.4,
      image_url TEXT NOT NULL,
      banner_url TEXT NOT NULL,
      address TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT 'Bengaluru',
      lat REAL NOT NULL DEFAULT 12.9716,
      lng REAL NOT NULL DEFAULT 77.5946,
      is_popular INTEGER DEFAULT 0,
      is_veg_only INTEGER DEFAULT 0,
      offer_badge TEXT DEFAULT '',
      is_open INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      restaurant_id INTEGER NOT NULL,
      category_id INTEGER NOT NULL,
      section_name TEXT NOT NULL DEFAULT 'Recommended',
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price REAL NOT NULL,
      original_price REAL,
      image_url TEXT NOT NULL,
      is_veg INTEGER NOT NULL DEFAULT 1,
      is_bestseller INTEGER DEFAULT 0,
      is_recommended INTEGER DEFAULT 0,
      rating REAL DEFAULT 4.5,
      review_count INTEGER DEFAULT 64,
      prep_time_min INTEGER DEFAULT 15,
      calories INTEGER DEFAULT 380,
      spice_level TEXT DEFAULT 'Medium',
      customization_json TEXT DEFAULT '[]',
      in_stock INTEGER DEFAULT 1,
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      restaurant_id INTEGER NOT NULL,
      menu_item_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      customizations_json TEXT DEFAULT '[]',
      unit_price REAL NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
      FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      discount_type TEXT NOT NULL CHECK(discount_type IN ('PERCENT', 'FLAT')),
      discount_value REAL NOT NULL,
      max_discount REAL DEFAULT 0,
      min_order_amount REAL DEFAULT 0,
      valid_until TEXT NOT NULL,
      badge_text TEXT DEFAULT '',
      is_active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS banners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      badge TEXT NOT NULL,
      cta_text TEXT NOT NULL,
      restaurant_id INTEGER,
      coupon_code TEXT,
      image_url TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      restaurant_id INTEGER NOT NULL,
      address_json TEXT NOT NULL,
      items_json TEXT NOT NULL,
      item_total REAL NOT NULL,
      delivery_fee REAL NOT NULL DEFAULT 0,
      platform_fee REAL NOT NULL DEFAULT 5,
      taxes REAL NOT NULL DEFAULT 0,
      discount_amount REAL NOT NULL DEFAULT 0,
      coupon_code TEXT DEFAULT '',
      total_amount REAL NOT NULL,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'PENDING',
      razorpay_order_id TEXT DEFAULT '',
      razorpay_payment_id TEXT DEFAULT '',
      upi_id TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'PLACED',
      delivery_instructions TEXT DEFAULT '',
      rider_json TEXT DEFAULT '{}',
      eta_minutes INTEGER DEFAULT 28,
      rating_given INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
    );

    CREATE TABLE IF NOT EXISTS order_status_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      status TEXT NOT NULL,
      note TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'ORDER',
      order_id INTEGER,
      is_read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS support_tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      order_id INTEGER,
      category TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'OPEN',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant ON menu_items(restaurant_id);
    CREATE INDEX IF NOT EXISTS idx_menu_items_category ON menu_items(category_id);
    CREATE INDEX IF NOT EXISTS idx_cart_items_user ON cart_items(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);

    -- Driver App Tables
    CREATE TABLE IF NOT EXISTS drivers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT NOT NULL UNIQUE,
      full_name TEXT DEFAULT 'Delivery Partner',
      email TEXT DEFAULT '',
      city TEXT DEFAULT 'Bengaluru',
      profile_photo TEXT DEFAULT '',
      vehicle_type TEXT DEFAULT 'Two-Wheeler',
      vehicle_model TEXT DEFAULT '',
      vehicle_number TEXT DEFAULT '',
      rc_number TEXT DEFAULT '',
      license_number TEXT DEFAULT '',
      kyc_status TEXT NOT NULL DEFAULT 'NOT_SUBMITTED',
      rejection_reason TEXT DEFAULT '',
      is_online INTEGER DEFAULT 0,
      current_lat REAL DEFAULT 12.9716,
      current_lng REAL DEFAULT 77.5946,
      rating REAL DEFAULT 4.9,
      total_deliveries INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS driver_documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      driver_id INTEGER NOT NULL,
      doc_type TEXT NOT NULL,
      doc_number_masked TEXT DEFAULT '',
      file_name TEXT DEFAULT '',
      mime_type TEXT DEFAULT '',
      storage_path TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'PENDING',
      rejection_note TEXT DEFAULT '',
      uploaded_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(driver_id, doc_type),
      FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS driver_bank_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      driver_id INTEGER NOT NULL UNIQUE,
      account_holder TEXT NOT NULL,
      bank_name TEXT DEFAULT '',
      account_number_hash TEXT NOT NULL,
      account_last4 TEXT NOT NULL,
      ifsc_code TEXT NOT NULL,
      upi_id TEXT DEFAULT '',
      verified INTEGER DEFAULT 0,
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS driver_earnings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      driver_id INTEGER NOT NULL,
      order_id INTEGER NOT NULL UNIQUE,
      base_pay REAL NOT NULL DEFAULT 35,
      distance_bonus REAL NOT NULL DEFAULT 0,
      tip_amount REAL NOT NULL DEFAULT 0,
      incentive_amount REAL NOT NULL DEFAULT 0,
      total_earning REAL NOT NULL,
      distance_km REAL NOT NULL DEFAULT 2.5,
      status TEXT NOT NULL DEFAULT 'CREDITED',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS driver_payouts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      driver_id INTEGER NOT NULL,
      payout_ref TEXT NOT NULL UNIQUE,
      amount REAL NOT NULL,
      method TEXT NOT NULL DEFAULT 'IMPS Bank Transfer',
      bank_last4 TEXT DEFAULT '4821',
      status TEXT NOT NULL DEFAULT 'SETTLED',
      period_label TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS driver_incentives (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      target_deliveries INTEGER NOT NULL,
      bonus_amount REAL NOT NULL,
      period_type TEXT NOT NULL DEFAULT 'DAILY',
      badge_text TEXT DEFAULT '',
      is_active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS driver_notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      driver_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'ORDER',
      order_id INTEGER,
      is_read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS driver_support_tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      driver_id INTEGER NOT NULL,
      order_id INTEGER,
      category TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'OPEN',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS driver_rejected_orders (
      driver_id INTEGER NOT NULL,
      order_id INTEGER NOT NULL,
      rejected_at TEXT DEFAULT (datetime('now')),
      PRIMARY KEY (driver_id, order_id),
      FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS driver_settings (
      driver_id INTEGER PRIMARY KEY,
      push_alerts INTEGER DEFAULT 1,
      sound_alerts INTEGER DEFAULT 1,
      auto_nav_app TEXT DEFAULT 'Google Maps',
      language TEXT DEFAULT 'English',
      dark_map INTEGER DEFAULT 0,
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS digilocker_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      driver_id INTEGER NOT NULL,
      state_token TEXT NOT NULL UNIQUE,
      aadhaar_hash TEXT DEFAULT '',
      aadhaar_masked TEXT DEFAULT '',
      consent_given INTEGER DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'PENDING',
      expires_at INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE CASCADE
    );

    -- Admin Panel Tables
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'STAFF' CHECK(role IN ('SUPER_ADMIN', 'STAFF')),
      phone TEXT DEFAULT '',
      is_active INTEGER DEFAULT 1,
      last_login_at TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_id INTEGER,
      admin_email TEXT DEFAULT '',
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT DEFAULT '',
      details_json TEXT DEFAULT '{}',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      platform_name TEXT DEFAULT 'CrimsonBite',
      support_email TEXT DEFAULT 'support@crimsonbite.in',
      support_phone TEXT DEFAULT '+91 80 4455 9900',
      delivery_fee_base REAL DEFAULT 35,
      free_delivery_threshold REAL DEFAULT 499,
      platform_commission_pct REAL DEFAULT 18,
      min_order_amount REAL DEFAULT 99,
      tax_pct REAL DEFAULT 5,
      razorpay_mode TEXT DEFAULT 'sandbox',
      cod_enabled INTEGER DEFAULT 1,
      upi_enabled INTEGER DEFAULT 1,
      push_notifications_enabled INTEGER DEFAULT 1,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS refunds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PROCESSED',
      refund_ref TEXT NOT NULL,
      processed_by TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS restaurant_payouts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      restaurant_id INTEGER NOT NULL,
      payout_ref TEXT NOT NULL UNIQUE,
      gross_amount REAL NOT NULL,
      commission_amount REAL NOT NULL,
      net_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'SETTLED',
      period_label TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS broadcast_notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      target_audience TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      sent_by TEXT DEFAULT '',
      recipients_count INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  // Safe migrations on existing orders table
  const orderCols = all(`PRAGMA table_info(orders)`).map((c) => c.name);
  const migrations = [
    ['driver_id', 'INTEGER'],
    ['delivery_otp', "TEXT DEFAULT ''"],
    ['driver_earning', 'REAL DEFAULT 0'],
    ['distance_km', 'REAL DEFAULT 2.5'],
    ['accepted_at', 'TEXT'],
    ['picked_up_at', 'TEXT'],
    ['delivered_at', 'TEXT'],
    ['refund_status', "TEXT DEFAULT ''"],
    ['refund_amount', 'REAL DEFAULT 0'],
  ];
  for (const [col, def] of migrations) {
    if (!orderCols.includes(col)) {
      db.exec(`ALTER TABLE orders ADD COLUMN ${col} ${def}`);
    }
  }

  // Safe migrations on driver_documents for DigiLocker, PAN verification & encryption
  const docCols = all(`PRAGMA table_info(driver_documents)`).map((c) => c.name);
  const docMigrations = [
    ['verification_method', "TEXT DEFAULT ''"],
    ['reference_id', "TEXT DEFAULT ''"],
    ['encrypted_payload', "TEXT DEFAULT ''"],
    ['verified_name', "TEXT DEFAULT ''"],
    ['name_match', 'INTEGER DEFAULT 0'],
    ['consent_given', 'INTEGER DEFAULT 0'],
    ['consent_at', 'TEXT'],
  ];
  for (const [col, def] of docMigrations) {
    if (!docCols.includes(col)) {
      db.exec(`ALTER TABLE driver_documents ADD COLUMN ${col} ${def}`);
    }
  }

  // Safe migrations for Admin Panel control over Restaurants, Menu, Customers, Coupons & Support
  const restCols = all(`PRAGMA table_info(restaurants)`).map((c) => c.name);
  for (const [col, def] of [
    ['approval_status', "TEXT DEFAULT 'APPROVED'"],
    ['commission_pct', 'REAL DEFAULT 18'],
    ['opening_hours', "TEXT DEFAULT '09:00 AM - 11:30 PM'"],
    ['owner_name', "TEXT DEFAULT ''"],
    ['owner_phone', "TEXT DEFAULT ''"],
    ['documents_json', "TEXT DEFAULT '{}'"],
  ]) {
    if (!restCols.includes(col)) db.exec(`ALTER TABLE restaurants ADD COLUMN ${col} ${def}`);
  }

  const menuCols = all(`PRAGMA table_info(menu_items)`).map((c) => c.name);
  for (const [col, def] of [
    ['is_published', 'INTEGER DEFAULT 1'],
    ['is_featured', 'INTEGER DEFAULT 0'],
  ]) {
    if (!menuCols.includes(col)) db.exec(`ALTER TABLE menu_items ADD COLUMN ${col} ${def}`);
  }

  const userCols = all(`PRAGMA table_info(users)`).map((c) => c.name);
  for (const [col, def] of [
    ['is_blocked', 'INTEGER DEFAULT 0'],
    ['block_reason', "TEXT DEFAULT ''"],
  ]) {
    if (!userCols.includes(col)) db.exec(`ALTER TABLE users ADD COLUMN ${col} ${def}`);
  }

  const couponCols = all(`PRAGMA table_info(coupons)`).map((c) => c.name);
  for (const [col, def] of [
    ['usage_limit', 'INTEGER DEFAULT 500'],
    ['used_count', 'INTEGER DEFAULT 0'],
    ['restaurant_id', 'INTEGER'],
  ]) {
    if (!couponCols.includes(col)) db.exec(`ALTER TABLE coupons ADD COLUMN ${col} ${def}`);
  }

  for (const tbl of ['support_tickets', 'driver_support_tickets']) {
    const cols = all(`PRAGMA table_info(${tbl})`).map((c) => c.name);
    if (!cols.includes('admin_reply')) db.exec(`ALTER TABLE ${tbl} ADD COLUMN admin_reply TEXT DEFAULT ''`);
    if (!cols.includes('replied_at')) db.exec(`ALTER TABLE ${tbl} ADD COLUMN replied_at TEXT`);
  }
}

module.exports = {
  db,
  get,
  all,
  run,
  transaction,
  initSchema,
};

