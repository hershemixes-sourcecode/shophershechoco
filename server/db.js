import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');

function resolveMysqlConfig() {
  const databaseUrl = process.env.DATABASE_URL || process.env.MYSQL_URL || '';
  if (databaseUrl && /^mysql2?:\/\//i.test(databaseUrl)) {
    return { uri: databaseUrl };
  }

  const host = process.env.DB_HOST || process.env.MYSQL_HOST || '';
  const database = process.env.DB_NAME || process.env.MYSQL_DATABASE || '';
  const user = process.env.DB_USER || process.env.MYSQL_USER || '';
  const password = process.env.DB_PASSWORD ?? process.env.MYSQL_PASSWORD ?? '';
  const port = Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306);

  if (host && database && user) {
    return { host, port, database, user, password };
  }
  return null;
}

const MYSQL_SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS categories (
    \`key\` VARCHAR(120) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    image VARCHAR(500) NOT NULL,
    bg VARCHAR(500) NOT NULL,
    full_bleed TINYINT(1) NOT NULL DEFAULT 0,
    sort_order INT NOT NULL DEFAULT 0
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS products (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS promotions (
    id VARCHAR(120) PRIMARY KEY,
    code VARCHAR(120) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    discount_type VARCHAR(20) NOT NULL,
    discount_value DOUBLE NOT NULL,
    min_spend DOUBLE NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at VARCHAR(40) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS store_settings (
    \`key\` VARCHAR(120) PRIMARY KEY,
    value_json LONGTEXT NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS orders (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS payment_transactions (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS inquiries (
    id VARCHAR(120) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    message LONGTEXT NOT NULL,
    status VARCHAR(60) NOT NULL DEFAULT 'New',
    created_at VARCHAR(40) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS subscribers (
    id VARCHAR(120) PRIMARY KEY,
    email VARCHAR(191) NOT NULL UNIQUE,
    created_at VARCHAR(40) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS reward_transactions (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
];

async function createSqliteAdapter() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const DB_PATH = path.join(DATA_DIR, 'thrifts_fits.sqlite');
  const { DatabaseSync } = await import('node:sqlite');
  const rawDb = new DatabaseSync(DB_PATH);

  rawDb.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS categories (
      key TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL,
      bg TEXT NOT NULL,
      full_bleed INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      full_name TEXT NOT NULL,
      category_key TEXT NOT NULL,
      collection TEXT NOT NULL DEFAULT 'New Arrivals',
      price REAL NOT NULL,
      compare_at_price REAL,
      stock INTEGER NOT NULL DEFAULT 0,
      variations_json TEXT NOT NULL DEFAULT '[]',
      images_json TEXT NOT NULL DEFAULT '[]',
      badge TEXT DEFAULT 'Iterate',
      badge_tag TEXT,
      is_featured INTEGER NOT NULL DEFAULT 1,
      is_new_arrival INTEGER NOT NULL DEFAULT 1,
      is_archived INTEGER NOT NULL DEFAULT 0,
      rating REAL NOT NULL DEFAULT 5.0,
      reviews_count INTEGER NOT NULL DEFAULT 0,
      material TEXT NOT NULL DEFAULT '',
      dimensions TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      shipping_info TEXT NOT NULL DEFAULT '',
      card_gradient TEXT NOT NULL DEFAULT '',
      full_bleed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS promotions (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
      discount_value REAL NOT NULL,
      min_spend REAL NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      reference_number TEXT NOT NULL UNIQUE,
      idempotency_key TEXT UNIQUE,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      address_street TEXT NOT NULL,
      address_city TEXT NOT NULL,
      address_province TEXT NOT NULL,
      address_postal TEXT NOT NULL DEFAULT '',
      order_notes TEXT NOT NULL DEFAULT '',
      items_json TEXT NOT NULL,
      subtotal REAL NOT NULL,
      discount_code TEXT,
      discount_amount REAL NOT NULL DEFAULT 0,
      shipping_fee REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL,
      payment_method TEXT NOT NULL,
      payment_reference TEXT NOT NULL DEFAULT '',
      paymongo_session_id TEXT,
      payment_status TEXT NOT NULL DEFAULT 'Pending',
      order_status TEXT NOT NULL DEFAULT 'Pending',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subscribers (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reward_transactions (
      id TEXT PRIMARY KEY,
      customer_key TEXT NOT NULL,
      customer_email TEXT NOT NULL DEFAULT '',
      customer_phone TEXT NOT NULL DEFAULT '',
      order_id TEXT NOT NULL,
      order_ref TEXT NOT NULL,
      reward_type TEXT NOT NULL,
      milestone_index INTEGER NOT NULL DEFAULT 0,
      discount_amount REAL NOT NULL DEFAULT 0,
      shipping_saved REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Applied',
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      UNIQUE(order_id, reward_type)
    );

    CREATE TABLE IF NOT EXISTS payment_transactions (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      order_ref TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      payment_method_key TEXT NOT NULL,
      payment_method_label TEXT NOT NULL,
      amount_hkd REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'HKD',
      payment_reference TEXT NOT NULL DEFAULT '',
      proof_image_data TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Pending Verification',
      verified_by_admin INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  const cols = new Set(rawDb.prepare('PRAGMA table_info(orders)').all().map((c) => c.name));
  const addOrderCols = [
    ['country_code', "TEXT NOT NULL DEFAULT ''"],
    ['destination_zone', "TEXT NOT NULL DEFAULT ''"],
    ['validated_address_json', "TEXT NOT NULL DEFAULT '{}'"],
    ['reward_tier', "TEXT NOT NULL DEFAULT 'regular'"],
    ['reward_summary', "TEXT NOT NULL DEFAULT ''"],
    ['qualifying_orders_at_checkout', 'INTEGER NOT NULL DEFAULT 0'],
    ['payment_method_key', "TEXT NOT NULL DEFAULT ''"],
    ['currency', "TEXT NOT NULL DEFAULT 'HKD'"],
    ['policy_accepted', 'INTEGER NOT NULL DEFAULT 0'],
    ['payment_proof_image', "TEXT NOT NULL DEFAULT ''"]
  ];
  for (const [col, def] of addOrderCols) {
    if (!cols.has(col)) {
      rawDb.exec(`ALTER TABLE orders ADD COLUMN ${col} ${def}`);
    }
  }

  const normalizeBackticks = (sql) => sql.replace(/`key`/g, 'key');

  const runner = {
    dialect: 'sqlite',
    async get(sql, ...params) {
      return rawDb.prepare(normalizeBackticks(sql)).get(...params) ?? null;
    },
    async all(sql, ...params) {
      return rawDb.prepare(normalizeBackticks(sql)).all(...params);
    },
    async run(sql, ...params) {
      return rawDb.prepare(normalizeBackticks(sql)).run(...params);
    },
    async upsertSetting(key, value) {
      rawDb
        .prepare(
          'INSERT INTO store_settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json'
        )
        .run(key, JSON.stringify(value));
    },
    async upsertCategory({ key, title, description, image, bg, fullBleed, sortOrder }) {
      rawDb
        .prepare(
          `INSERT INTO categories (key, title, description, image, bg, full_bleed, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET
             title = excluded.title,
             description = excluded.description,
             image = excluded.image,
             bg = excluded.bg,
             full_bleed = excluded.full_bleed,
             sort_order = excluded.sort_order`
        )
        .run(key, title, description, image, bg, fullBleed ? 1 : 0, Number(sortOrder || 0));
    },
    async upsertPromo({ id, code, title, description, discountType, discountValue, minSpend, isActive, createdAt }) {
      rawDb
        .prepare(
          `INSERT INTO promotions (id, code, title, description, discount_type, discount_value, min_spend, is_active, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             code = excluded.code,
             title = excluded.title,
             description = excluded.description,
             discount_type = excluded.discount_type,
             discount_value = excluded.discount_value,
             min_spend = excluded.min_spend,
             is_active = excluded.is_active`
        )
        .run(id, code, title, description, discountType, discountValue, minSpend, isActive ? 1 : 0, createdAt);
    },
    async insertSubscriberIgnore(id, email, createdAt) {
      rawDb
        .prepare('INSERT INTO subscribers (id, email, created_at) VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING')
        .run(id, email, createdAt);
    }
  };

  return {
    ...runner,
    async transaction(fn) {
      rawDb.exec('BEGIN IMMEDIATE');
      try {
        const result = await fn(runner);
        rawDb.exec('COMMIT');
        return result;
      } catch (err) {
        try {
          rawDb.exec('ROLLBACK');
        } catch {
          // Ignore rollback failure
        }
        throw err;
      }
    }
  };
}

async function createMysqlAdapter(mysqlCfg) {
  const pool = mysqlCfg.uri
    ? mysql.createPool({
        uri: mysqlCfg.uri,
        waitForConnections: true,
        connectionLimit: 10,
        connectTimeout: 5000
      })
    : mysql.createPool({
        host: mysqlCfg.host,
        port: mysqlCfg.port || 3306,
        database: mysqlCfg.database,
        user: mysqlCfg.user,
        password: mysqlCfg.password,
        waitForConnections: true,
        connectionLimit: 10,
        connectTimeout: 5000,
        charset: 'utf8mb4'
      });

  // Auto-create all required tables inside Hostinger's built-in MySQL database
  for (const stmt of MYSQL_SCHEMA_STATEMENTS) {
    await pool.query(stmt);
  }

  // Ensure additive columns exist even if an older orders table was imported manually
  const [colRows] = await pool.query('SHOW COLUMNS FROM orders');
  const existingCols = new Set(colRows.map((c) => c.Field));
  const addOrderCols = [
    ['country_code', "VARCHAR(16) NOT NULL DEFAULT ''"],
    ['destination_zone', "VARCHAR(32) NOT NULL DEFAULT ''"],
    ['validated_address_json', 'LONGTEXT NOT NULL'],
    ['reward_tier', "VARCHAR(60) NOT NULL DEFAULT 'regular'"],
    ['reward_summary', "VARCHAR(255) NOT NULL DEFAULT ''"],
    ['qualifying_orders_at_checkout', 'INT NOT NULL DEFAULT 0'],
    ['payment_method_key', "VARCHAR(60) NOT NULL DEFAULT ''"],
    ['currency', "VARCHAR(16) NOT NULL DEFAULT 'HKD'"],
    ['policy_accepted', 'TINYINT(1) NOT NULL DEFAULT 0'],
    ['payment_proof_image', 'LONGTEXT NULL']
  ];
  for (const [col, def] of addOrderCols) {
    if (!existingCols.has(col)) {
      await pool.query(`ALTER TABLE orders ADD COLUMN ${col} ${def}`);
    }
  }

  const wrapExecutor = (execTarget) => ({
    dialect: 'mysql',
    async get(sql, ...params) {
      const [rows] = await execTarget.execute(sql, params);
      return rows[0] ?? null;
    },
    async all(sql, ...params) {
      const [rows] = await execTarget.execute(sql, params);
      return rows;
    },
    async run(sql, ...params) {
      const [result] = await execTarget.execute(sql, params);
      return result;
    },
    async upsertSetting(key, value) {
      await execTarget.execute(
        `INSERT INTO store_settings (\`key\`, value_json) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE value_json = VALUES(value_json)`,
        [key, JSON.stringify(value)]
      );
    },
    async upsertCategory({ key, title, description, image, bg, fullBleed, sortOrder }) {
      await execTarget.execute(
        `INSERT INTO categories (\`key\`, title, description, image, bg, full_bleed, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           title = VALUES(title),
           description = VALUES(description),
           image = VALUES(image),
           bg = VALUES(bg),
           full_bleed = VALUES(full_bleed),
           sort_order = VALUES(sort_order)`,
        [key, title, description, image, bg, fullBleed ? 1 : 0, Number(sortOrder || 0)]
      );
    },
    async upsertPromo({ id, code, title, description, discountType, discountValue, minSpend, isActive, createdAt }) {
      await execTarget.execute(
        `INSERT INTO promotions (id, code, title, description, discount_type, discount_value, min_spend, is_active, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           code = VALUES(code),
           title = VALUES(title),
           description = VALUES(description),
           discount_type = VALUES(discount_type),
           discount_value = VALUES(discount_value),
           min_spend = VALUES(min_spend),
           is_active = VALUES(is_active)`,
        [id, code, title, description, discountType, discountValue, minSpend, isActive ? 1 : 0, createdAt]
      );
    },
    async insertSubscriberIgnore(id, email, createdAt) {
      await execTarget.execute(
        'INSERT IGNORE INTO subscribers (id, email, created_at) VALUES (?, ?, ?)',
        [id, email, createdAt]
      );
    }
  });

  const base = wrapExecutor(pool);
  return {
    ...base,
    async transaction(fn) {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const tx = wrapExecutor(conn);
        const result = await fn(tx);
        await conn.commit();
        return result;
      } catch (err) {
        try {
          await conn.rollback();
        } catch {
          // Ignore rollback failure
        }
        throw err;
      } finally {
        conn.release();
      }
    }
  };
}

export async function createDatabase() {
  const mysqlCfg = resolveMysqlConfig();
  if (mysqlCfg) {
    try {
      return await createMysqlAdapter(mysqlCfg);
    } catch (err) {
      const msg = err?.message || String(err);
      console.error(`MySQL connection failed (${mysqlCfg.host || 'uri'}): ${msg}. Falling back to SQLite.`);
      try {
        const sqlite = await createSqliteAdapter();
        sqlite.mysqlError = msg;
        return sqlite;
      } catch (sqliteErr) {
        throw new Error(`MySQL failed (${msg}) and SQLite fallback unavailable (${sqliteErr?.message || sqliteErr})`);
      }
    }
  }
  return await createSqliteAdapter();
}
