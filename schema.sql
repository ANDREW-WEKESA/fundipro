-- ============================================================
-- FUNDIPRO DATABASE SCHEMA
-- Cloudflare D1 (SQLite)
-- Andrew Wekesa | andrewwekesa675@gmail.com
-- ============================================================

-- USERS (fundis + admin)
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE,
    phone TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'fundi',
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- BUSINESSES (each fundi has one business)
CREATE TABLE IF NOT EXISTS businesses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    business_name TEXT NOT NULL,
    category TEXT NOT NULL,
    location TEXT,
    town TEXT DEFAULT 'Kisii',
    county TEXT DEFAULT 'Kisii',
    description TEXT,
    profile_photo TEXT,
    storefront_slug TEXT UNIQUE,
    storefront_visible INTEGER DEFAULT 1,
    subscription_status TEXT DEFAULT 'trial',
    subscription_plan TEXT DEFAULT 'basic',
    trial_start DATETIME DEFAULT CURRENT_TIMESTAMP,
    trial_end DATETIME,
    subscription_start DATETIME,
    subscription_end DATETIME,
    monthly_fee REAL DEFAULT 500,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
);

-- CUSTOMERS
CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL,
    customer_name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    location TEXT,
    notes TEXT,
    total_orders INTEGER DEFAULT 0,
    total_spent REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id)
);

-- JOBS
CREATE TABLE IF NOT EXISTS jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL,
    customer_id INTEGER,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    quote_amount REAL DEFAULT 0,
    delivery_location TEXT,
    delivery_cost REAL DEFAULT 0,
    start_date DATETIME,
    end_date DATETIME,
    delivery_date DATETIME,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id),
    FOREIGN KEY(customer_id) REFERENCES customers(id)
);

-- JOB COSTS
CREATE TABLE IF NOT EXISTS job_costs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id INTEGER NOT NULL,
    business_id INTEGER NOT NULL,
    cost_type TEXT NOT NULL DEFAULT 'material',
    description TEXT NOT NULL,
    quantity REAL DEFAULT 1,
    unit TEXT,
    unit_price REAL NOT NULL,
    total_amount REAL NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(job_id) REFERENCES jobs(id) ON DELETE CASCADE,
    FOREIGN KEY(business_id) REFERENCES businesses(id)
);

-- SALES
CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL,
    job_id INTEGER,
    customer_id INTEGER,
    item_name TEXT NOT NULL,
    quantity INTEGER DEFAULT 1,
    sale_amount REAL NOT NULL,
    total_costs REAL DEFAULT 0,
    gross_profit REAL DEFAULT 0,
    discount_amount REAL DEFAULT 0,
    net_profit REAL DEFAULT 0,
    commission_rate REAL DEFAULT 2.5,
    commission REAL DEFAULT 0,
    net_amount REAL DEFAULT 0,
    payment_method TEXT DEFAULT 'cash',
    mpesa_code TEXT,
    commission_paid INTEGER DEFAULT 0,
    commission_paid_at DATETIME,
    sale_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY(business_id) REFERENCES businesses(id),
    FOREIGN KEY(job_id) REFERENCES jobs(id),
    FOREIGN KEY(customer_id) REFERENCES customers(id)
);

-- EXPENSES
CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL,
    expense_type TEXT NOT NULL,
    description TEXT,
    amount REAL NOT NULL,
    expense_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id)
);

-- PRODUCTS
CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT,
    price REAL,
    photo_url TEXT,
    is_available INTEGER DEFAULT 1,
    is_public INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id)
);

-- STOREFRONT INQUIRIES
CREATE TABLE IF NOT EXISTS inquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL,
    product_id INTEGER,
    buyer_name TEXT NOT NULL,
    buyer_phone TEXT NOT NULL,
    buyer_email TEXT,
    message TEXT,
    status TEXT DEFAULT 'new',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id),
    FOREIGN KEY(product_id) REFERENCES products(id)
);

-- SUBSCRIPTIONS
CREATE TABLE IF NOT EXISTS subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL,
    plan TEXT DEFAULT 'basic',
    amount REAL DEFAULT 500,
    status TEXT DEFAULT 'pending',
    mpesa_code TEXT,
    mpesa_phone TEXT,
    period_start DATETIME,
    period_end DATETIME,
    paid_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id)
);

-- COMMISSIONS (Andrew's 2.5%)
CREATE TABLE IF NOT EXISTS commissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL,
    sale_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    status TEXT DEFAULT 'pending',
    paid_at DATETIME,
    mpesa_code TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id),
    FOREIGN KEY(sale_id) REFERENCES sales(id)
);

-- PROFIT REPORTS
CREATE TABLE IF NOT EXISTS profit_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL,
    period_start DATETIME,
    period_end DATETIME,
    total_sales REAL DEFAULT 0,
    total_costs REAL DEFAULT 0,
    total_expenses REAL DEFAULT 0,
    gross_profit REAL DEFAULT 0,
    commission REAL DEFAULT 0,
    net_earnings REAL DEFAULT 0,
    jobs_completed INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id)
);

-- NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    message TEXT NOT NULL,
    channel TEXT DEFAULT 'sms',
    status TEXT DEFAULT 'pending',
    sent_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
CREATE INDEX IF NOT EXISTS idx_businesses_user ON businesses(user_id);
CREATE INDEX IF NOT EXISTS idx_businesses_slug ON businesses(storefront_slug);
CREATE INDEX IF NOT EXISTS idx_businesses_category ON businesses(category);
CREATE INDEX IF NOT EXISTS idx_jobs_business ON jobs(business_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_job_costs_job ON job_costs(job_id);
CREATE INDEX IF NOT EXISTS idx_sales_business ON sales(business_id);
CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(sale_date);
CREATE INDEX IF NOT EXISTS idx_commissions_status ON commissions(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_business ON subscriptions(business_id);
CREATE INDEX IF NOT EXISTS idx_products_business ON products(business_id);
CREATE INDEX IF NOT EXISTS idx_customers_business ON customers(business_id);

-- ============================================================
-- SEED DATA
-- ============================================================
INSERT OR IGNORE INTO users (full_name, phone, email, password_hash, role)
VALUES ('Andrew Wekesa', '+254700000000', 'andrewwekesa675@gmail.com', 'REPLACE_WITH_HASHED_PASSWORD', 'admin');