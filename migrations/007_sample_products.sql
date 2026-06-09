INSERT INTO products 
  (business_id, name, description, category, price, photo_url, stock_quantity, status, completion_days,
   hire_purchase_enabled, deposit_amount, installment_amount, installment_months, installment_note,
   is_available, is_public, created_at, updated_at)
VALUES
  (1, 'Oak Dining Table (6-seater)',
   'Handcrafted solid oak dining table, seats 6 comfortably. Smooth finish, strong joints, custom sizes available.',
   'Tables', 28000,
   'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&q=80',
   2, 'in_stock', 14,
   1, 5000, 3900, 6, 'Pay on 1st of every month. Deposit secures your order.',
   1, 1, datetime('now'), datetime('now')),

  (1, 'Double Bed Frame with Headboard',
   'Solid mahogany double bed frame with decorative headboard. Fits standard 5×6 mattress. Durable and elegant.',
   'Beds', 18500,
   'https://images.unsplash.com/photo-1505693314120-0d443867891c?w=600&q=80',
   1, 'on_sale', 10,
   1, 3000, 2600, 6, 'Deposit paid on order. Balance in 6 monthly installments.',
   1, 1, datetime('now'), datetime('now')),

  (1, 'Kitchen Cabinet Set (4 doors)',
   'Wall-mounted kitchen cabinet, 4 doors with soft-close hinges. Finished in white enamel. Made to measure.',
   'Cabinets', 32000,
   'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=600&q=80',
   0, 'booked', 21,
   0, 0, 0, 1, null,
   1, 1, datetime('now'), datetime('now')),

  (1, 'Wooden Baby Cot',
   'Safe, smooth-finish baby cot with adjustable mattress height. Made from pine wood. No sharp edges.',
   'Baby Furniture', 8500,
   'https://images.unsplash.com/photo-1586015555751-63f21ead5b75?w=600&q=80',
   3, 'in_stock', 7,
   0, 0, 0, 1, null,
   1, 1, datetime('now'), datetime('now')),

  (1, 'Office Desk with Drawers',
   'Spacious office desk with 3-drawer pedestal. Made from treated hardwood. Ideal for home office or school use.',
   'Office Furniture', 15000,
   'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=600&q=80',
   4, 'in_stock', 12,
   1, 2500, 2100, 6, 'Hire purchase available. Pay deposit to start. 6 months plan.',
   1, 1, datetime('now'), datetime('now'));
