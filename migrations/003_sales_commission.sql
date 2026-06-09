-- Add commission fields to sales

ALTER TABLE sales ADD COLUMN commission REAL DEFAULT 0;
ALTER TABLE sales ADD COLUMN net_amount REAL DEFAULT 0;
