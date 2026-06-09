-- Add hire purchase and stock fields to products
ALTER TABLE products ADD COLUMN stock_quantity INTEGER DEFAULT 0;
ALTER TABLE products ADD COLUMN hire_purchase_enabled INTEGER DEFAULT 0;
ALTER TABLE products ADD COLUMN deposit_amount REAL DEFAULT 0;
ALTER TABLE products ADD COLUMN installment_amount REAL DEFAULT 0;
ALTER TABLE products ADD COLUMN installment_months INTEGER DEFAULT 1;
ALTER TABLE products ADD COLUMN installment_note TEXT;
