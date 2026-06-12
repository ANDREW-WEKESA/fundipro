-- Sample services for business_id=1 (test carpenter)
INSERT INTO services (business_id, name, description, unit, price, price_varies, category, sort_order) VALUES
(1, 'Timber (Hardwood)', 'Mahogany, oak or mvule timber', 'per foot', 300, 0, 'Materials', 1),
(1, 'Timber (Softwood)', 'Pine or cypress timber', 'per foot', 150, 0, 'Materials', 2),
(1, 'Plywood (4x8 sheet)', 'Standard grade plywood sheet', 'per sheet', 2500, 0, 'Materials', 3),
(1, 'Nails / Screws', 'Assorted sizes', 'per packet', 200, 0, 'Materials', 4),
(1, 'Wood Glue', 'Carpenter grade adhesive', 'per bottle', 350, 0, 'Materials', 5),
(1, 'Wood Varnish / Paint', 'Finishing coat', 'per litre', 800, 0, 'Materials', 6),
(1, 'Door Hinges (pair)', 'Heavy duty steel hinges', 'per pair', 250, 0, 'Hardware', 7),
(1, 'Door Lock / Handle', 'Mortise lock with handle', 'per set', 1200, 0, 'Hardware', 8),
(1, 'Sandpaper', 'Assorted grit', 'per sheet', 50, 0, 'Materials', 9),
(1, 'Labour - Simple Repair', 'Small fixes, adjustments', 'per job', NULL, 1, 'Labour', 10),
(1, 'Labour - Furniture Making', 'Custom furniture build', 'per job', NULL, 1, 'Labour', 11),
(1, 'Labour - Cabinet Installation', 'Fitting and mounting', 'per job', NULL, 1, 'Labour', 12),
(1, 'Labour - Door Fitting', 'Hanging and aligning doors', 'per door', NULL, 1, 'Labour', 13),
(1, 'Transport / Delivery', 'Delivery of finished items', 'per trip', NULL, 1, 'Transport', 14),
(1, 'Design Consultation', 'Custom design planning', 'per session', 500, 0, 'Services', 15);
