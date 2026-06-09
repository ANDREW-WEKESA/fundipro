-- Safe adds (ignore if column already exists via separate statements)
ALTER TABLE products ADD COLUMN status TEXT DEFAULT 'in_stock';
ALTER TABLE products ADD COLUMN booked_count INTEGER DEFAULT 0;
ALTER TABLE products ADD COLUMN sold_count INTEGER DEFAULT 0;
ALTER TABLE products ADD COLUMN completion_days INTEGER DEFAULT 0;

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id   INTEGER NOT NULL,
    product_id    INTEGER NOT NULL,
    buyer_name    TEXT    NOT NULL,
    buyer_phone   TEXT    NOT NULL,
    buyer_email   TEXT,
    quantity      INTEGER DEFAULT 1,
    payment_type  TEXT    DEFAULT 'cash',
    total_amount  REAL    DEFAULT 0,
    deposit_paid  REAL    DEFAULT 0,
    status        TEXT    DEFAULT 'pending',
    note          TEXT,
    expected_date DATETIME,
    completed_at  DATETIME,
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id),
    FOREIGN KEY(product_id)  REFERENCES products(id)
);

CREATE INDEX IF NOT EXISTS idx_orders_business ON orders(business_id);
CREATE INDEX IF NOT EXISTS idx_orders_product  ON orders(product_id);
CREATE INDEX IF NOT EXISTS idx_orders_status   ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_phone    ON orders(buyer_phone);
