-- Subscription tiers: free | pro | business
ALTER TABLE businesses ADD COLUMN plan TEXT DEFAULT 'free';
ALTER TABLE businesses ADD COLUMN plan_jobs_used INTEGER DEFAULT 0;
ALTER TABLE businesses ADD COLUMN plan_reset_date TEXT;
ALTER TABLE businesses ADD COLUMN mpesa_phone TEXT;
ALTER TABLE businesses ADD COLUMN last_payment_date TEXT;
ALTER TABLE businesses ADD COLUMN last_payment_ref TEXT;
