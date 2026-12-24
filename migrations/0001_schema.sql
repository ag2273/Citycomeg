-- One row. Every catalogue or content write raises the version, which tells Workers to reload their copy.
CREATE TABLE catalogue_version (id INTEGER PRIMARY KEY CHECK (id = 1), version INTEGER NOT NULL);
INSERT INTO catalogue_version (id, version) VALUES (1, 1);

CREATE TABLE brands (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE
);

CREATE TABLE categories (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  image TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  model TEXT NOT NULL,
  name_ar TEXT,
  name_en TEXT NOT NULL,
  brand_id INTEGER REFERENCES brands (id),
  price REAL CHECK (price > 0),                         -- NULL: Price on Request
  list_price REAL,                                      -- NULL: no discount
  stock INTEGER CHECK (stock >= 0),                     -- NULL: Untracked Stock
  low_stock_at INTEGER NOT NULL DEFAULT 2,
  ports INTEGER,
  poe INTEGER NOT NULL DEFAULT 0,
  management TEXT CHECK (management IN ('unmanaged', 'smart', 'managed')),
  hidden INTEGER NOT NULL DEFAULT 0,
  featured INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  images TEXT NOT NULL DEFAULT '[]',                    -- JSON list of image paths, main image first
  specs TEXT NOT NULL DEFAULT '[]',                     -- JSON list of {label, value}
  description TEXT NOT NULL DEFAULT ''                  -- cleaned HTML
);

CREATE TABLE product_categories (
  product_id INTEGER NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories (id),
  PRIMARY KEY (product_id, category_id)
) WITHOUT ROWID;

-- One row holding the editable texts and contact details as JSON.
CREATE TABLE site_content (id INTEGER PRIMARY KEY CHECK (id = 1), content TEXT NOT NULL);

CREATE TABLE pages (
  slug TEXT PRIMARY KEY,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  body_ar TEXT NOT NULL,
  body_en TEXT NOT NULL
);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'confirmed', 'delivered', 'cancelled')),
  created_at TEXT NOT NULL
);
CREATE INDEX orders_by_status ON orders (status);

CREATE TABLE order_lines (
  order_id INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  product_id INTEGER,                                   -- the Product may be deleted later
  model TEXT NOT NULL,
  image TEXT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  price REAL,                                           -- NULL: Price on Request, not quoted yet
  stock_taken INTEGER NOT NULL DEFAULT 0,               -- what confirming really took, so cancelling restores it
  PRIMARY KEY (order_id, position)
) WITHOUT ROWID;

CREATE TABLE uploads (path TEXT PRIMARY KEY, bytes INTEGER NOT NULL, created_at TEXT NOT NULL);
