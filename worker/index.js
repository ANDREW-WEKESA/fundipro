const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json'
};

const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: CORS });

async function hash(pw) {
  const b = new TextEncoder().encode(pw + ':fundipro-salt');
  const a = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', b)));
  return a.map(x => x.toString(16).padStart(2, '0')).join('');
}

async function signJWT(payload, secret) {
  const h = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const b = btoa(JSON.stringify(payload));
  const e = new TextEncoder();
  const k = await crypto.subtle.importKey('raw', e.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const s = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', k, e.encode(h + '.' + b)))));
  return h + '.' + b + '.' + s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function verifyJWT(token, secret) {
  try {
    const p = token.split('.');
    if (p.length !== 3) return null;
    const e = new TextEncoder();
    const k = await crypto.subtle.importKey('raw', e.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const v = await crypto.subtle.verify('HMAC', k, Uint8Array.from(atob(p[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), e.encode(p[0] + '.' + p[1]));
    return v ? JSON.parse(atob(p[1])) : null;
  } catch { return null; }
}

function safeBind(stmt, vals) {
  return stmt.bind(...vals.map(v => v === undefined ? null : v));
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const u = new URL(req.url);
    const db = env.DB;

    try {
      // API Routes
      
      // HEALTH
      if (u.pathname === '/api/health') return json({ ok: true });

      // REGISTER
      if (u.pathname === '/api/auth/register' && req.method === 'POST') {
        const b = await req.json();
        const full_name = b.full_name || null;
        const email = b.email || null;
        const phone = b.phone || null;
        const password = b.password || null;
        const business_name = b.business_name || null;
        const category = b.category || null;
        const town = b.town || 'Kisii';
        const county = b.county || 'Kisii';
        const location = b.location || town;

        if (!full_name || !phone || !password || !business_name || !category) {
          return json({ error: 'Missing fields' }, 400);
        }

        const existing = await safeBind(db.prepare('SELECT id FROM users WHERE phone = ?'), [phone]).first();
        if (existing) return json({ error: 'Phone number already registered' }, 409);

        // Only check email uniqueness if an email was actually provided
        if (email) {
          const emailExists = await safeBind(db.prepare('SELECT id FROM users WHERE email = ?'), [email]).first();
          if (emailExists) return json({ error: 'Email already registered' }, 409);
        }

        const password_hash = await hash(password);
        const userRes = await safeBind(
          db.prepare('INSERT INTO users (full_name, email, phone, password_hash, role, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, datetime("now"))'),
          [full_name, email || null, phone, password_hash, 'fundi']
        ).run();

        const userId = userRes.meta.last_row_id;
        const slug = business_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + userId;

        await safeBind(
          db.prepare('INSERT INTO businesses (user_id, business_name, category, location, town, county, storefront_slug, subscription_status, trial_ends_at, monthly_fee, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, "trial", datetime("now", "+30 days"), ?, 1, datetime("now"))'),
          [userId, business_name, category, location, town, county, slug, parseFloat(env.MONTHLY_FEE || 500)]
        ).run();

        return json({ success: true, user_id: userId, slug });
      }

      // LOGIN
      if (u.pathname === '/api/auth/login' && req.method === 'POST') {
        const b = await req.json();
        const identifier = b.email || b.phone || null;
        const password = b.password || null;

        if (!identifier || !password) {
          return json({ error: 'Need email/phone and password' }, 400);
        }

        const user = await safeBind(
          db.prepare('SELECT * FROM users WHERE phone = ? OR email = ?'),
          [identifier, identifier]
        ).first();

        if (!user) return json({ error: 'Invalid credentials' }, 401);

        const hashCheck = await hash(password);
        if (hashCheck !== user.password_hash) return json({ error: 'Invalid credentials' }, 401);

        const token = await signJWT({ user_id: Number(user.id), role: user.role }, env.JWT_SECRET);
        return json({ success: true, token, user: { id: user.id, name: user.full_name, role: user.role } });
      }

      // FUNDI DASHBOARD
      if (u.pathname === '/api/fundi/dashboard' && req.method === 'GET') {
        const auth = req.headers.get('Authorization') || '';
        const token = auth.replace('Bearer ', '');
        const session = token ? await verifyJWT(token, env.JWT_SECRET) : null;
        if (!session) return json({ error: 'Unauthorized' }, 401);

        const business = await safeBind(db.prepare('SELECT * FROM businesses WHERE user_id = ?'), [session.user_id]).first();
        if (!business) return json({ error: 'No business' }, 404);

        const ts = await safeBind(db.prepare('SELECT COALESCE(SUM(sale_amount), 0) as t FROM sales WHERE business_id = ?'), [business.id]).first();
        const te = await safeBind(db.prepare('SELECT COALESCE(SUM(amount), 0) as t FROM expenses WHERE business_id = ?'), [business.id]).first();
        const aj = await safeBind(db.prepare('SELECT COUNT(*) as c FROM jobs WHERE business_id = ? AND status != "completed"'), [business.id]).first();
        const ms = await safeBind(db.prepare('SELECT COALESCE(SUM(sale_amount), 0) as t FROM sales WHERE business_id = ? AND strftime("%Y-%m", sale_date) = strftime("%Y-%m", "now")'), [business.id]).first();

        return json({
          business,
          stats: {
            total_sales: ts ? ts.t : 0,
            total_expenses: te ? te.t : 0,
            profit: (ts ? ts.t : 0) - (te ? te.t : 0),
            active_jobs: aj ? aj.c : 0,
            monthly_sales: ms ? ms.t : 0
          }
        });
      }

      // ADMIN STATS
      if (u.pathname === '/api/admin/stats' && req.method === 'GET') {
        const auth = req.headers.get('Authorization') || '';
        const token = auth.replace('Bearer ', '');
        const session = token ? await verifyJWT(token, env.JWT_SECRET) : null;
        if (!session || session.role !== 'admin') return json({ error: 'Forbidden' }, 403);

        const tf = await db.prepare('SELECT COUNT(*) as c FROM users WHERE role="fundi"').first();
        const tt = await db.prepare('SELECT COUNT(*) as c FROM businesses WHERE subscription_status = "trial"').first();
        const ta = await db.prepare('SELECT COUNT(*) as c FROM businesses WHERE subscription_status = "active"').first();
        const ts = await db.prepare('SELECT COALESCE(SUM(sale_amount), 0) as t FROM sales').first();
        const tc = await db.prepare('SELECT COALESCE(SUM(amount), 0) as t FROM commissions').first();

        return json({
          total_fundis: tf ? tf.c : 0,
          active_trials: tt ? tt.c : 0,
          active_subscriptions: ta ? ta.c : 0,
          total_sales_volume: ts ? ts.t : 0,
          pending_commissions: tc ? tc.t : 0
        });
      }

      // ADMIN - GET ALL FUNDIS WITH DETAILS
      if (u.pathname === '/api/admin/fundis' && req.method === 'GET') {
        const auth = req.headers.get('Authorization') || '';
        const token = auth.replace('Bearer ', '');
        const session = token ? await verifyJWT(token, env.JWT_SECRET) : null;
        if (!session || session.role !== 'admin') return json({ error: 'Forbidden' }, 403);

        const fundis = await db.prepare(`
          SELECT 
            u.id, u.full_name as name, u.phone, u.email, u.is_active,
            b.id as business_id, b.business_name as business,
            b.category, b.location, b.town, b.county,
            b.subscription_status as subscription,
            b.monthly_fee,
            b.trial_ends_at as trial_end,
            (SELECT COUNT(*) FROM products WHERE business_id=b.id) as product_count,
            (SELECT COUNT(*) FROM orders WHERE business_id=b.id) as order_count,
            COALESCE((SELECT SUM(sale_amount) FROM sales WHERE business_id=b.id),0) as total_sales,
            u.created_at as joined
          FROM users u
          LEFT JOIN businesses b ON u.id = b.user_id
          WHERE u.role = 'fundi'
          ORDER BY u.created_at DESC
        `).all();

        return json({ fundis: fundis.results || [] });
      }

      // ADMIN - UPDATE FUNDI SUBSCRIPTION
      const adminFundiMatch = u.pathname.match(/^\/api\/admin\/fundis\/(\d+)\/subscription$/);
      if (adminFundiMatch && req.method === 'PATCH') {
        const auth = req.headers.get('Authorization') || '';
        const session = await verifyJWT(auth.replace('Bearer ', ''), env.JWT_SECRET);
        if (!session || session.role !== 'admin') return json({ error: 'Forbidden' }, 403);
        const { status, months } = await req.json();
        const bizId = parseInt(adminFundiMatch[1]);
        const validStatuses = ['trial','active','expired','suspended'];
        if (!validStatuses.includes(status)) return json({ error: 'Invalid status' }, 400);
        const endDate = months ? `datetime('now', '+${parseInt(months)} months')` : `datetime('now', '+1 month')`;
        await safeBind(
          db.prepare(`UPDATE businesses SET subscription_status=?,
            subscription_end=${status==='active' ? endDate : 'subscription_end'},
            updated_at=datetime('now') WHERE id=?`),
          [status, bizId]
        ).run();
        return json({ success: true });
      }

      // ADMIN - TOGGLE FUNDI ACTIVE/SUSPENDED
      const adminFundiToggle = u.pathname.match(/^\/api\/admin\/fundis\/(\d+)\/toggle$/);
      if (adminFundiToggle && req.method === 'PATCH') {
        const auth = req.headers.get('Authorization') || '';
        const session = await verifyJWT(auth.replace('Bearer ', ''), env.JWT_SECRET);
        if (!session || session.role !== 'admin') return json({ error: 'Forbidden' }, 403);
        const userId = parseInt(adminFundiToggle[1]);
        const user = await safeBind(db.prepare('SELECT is_active FROM users WHERE id=?'), [userId]).first();
        if (!user) return json({ error: 'Not found' }, 404);
        await safeBind(db.prepare('UPDATE users SET is_active=? WHERE id=?'), [user.is_active ? 0 : 1, userId]).run();
        return json({ success: true, is_active: !user.is_active });
      }

      // ADMIN - RESET FUNDI PASSWORD
      const adminFundiReset = u.pathname.match(/^\/api\/admin\/fundis\/(\d+)\/reset-password$/);
      if (adminFundiReset && req.method === 'PATCH') {
        const auth = req.headers.get('Authorization') || '';
        const session = await verifyJWT(auth.replace('Bearer ', ''), env.JWT_SECRET);
        if (!session || session.role !== 'admin') return json({ error: 'Forbidden' }, 403);
        const userId = parseInt(adminFundiReset[1]);
        const { new_password } = await req.json();
        if (!new_password || new_password.length < 4) return json({ error: 'Password too short' }, 400);
        const password_hash = await hash(new_password);
        await safeBind(db.prepare('UPDATE users SET password_hash=? WHERE id=?'), [password_hash, userId]).run();
        return json({ success: true });
      }

      // ADMIN - UPDATE FUNDI MONTHLY FEE
      const adminFundiFee = u.pathname.match(/^\/api\/admin\/fundis\/(\d+)\/fee$/);
      if (adminFundiFee && req.method === 'PATCH') {
        const auth = req.headers.get('Authorization') || '';
        const session = await verifyJWT(auth.replace('Bearer ', ''), env.JWT_SECRET);
        if (!session || session.role !== 'admin') return json({ error: 'Forbidden' }, 403);
        const bizId = parseInt(adminFundiFee[1]);
        const { fee } = await req.json();
        await safeBind(db.prepare('UPDATE businesses SET monthly_fee=? WHERE id=?'), [parseFloat(fee)||500, bizId]).run();
        return json({ success: true });
      }

      // ── PRODUCTS (fundi CRUD) ──────────────────────────────────

      // GET all products for logged-in fundi
      if (u.pathname === '/api/fundi/products' && req.method === 'GET') {
        const auth = req.headers.get('Authorization') || '';
        const session = await verifyJWT(auth.replace('Bearer ', ''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const business = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id = ?'), [session.user_id]).first();
        if (!business) return json({ error: 'No business' }, 404);
        const products = await safeBind(
          db.prepare(`SELECT p.*,
            (SELECT COUNT(*) FROM orders o WHERE o.product_id=p.id AND o.status NOT IN ('cancelled','done')) as active_orders,
            (SELECT COUNT(*) FROM orders o WHERE o.product_id=p.id AND o.status='done') as completed_orders
            FROM products p WHERE p.business_id=? ORDER BY p.created_at DESC`),
          [business.id]
        ).all();
        return json({ products: products.results || [] });
      }

      // POST create product
      if (u.pathname === '/api/fundi/products' && req.method === 'POST') {
        const auth = req.headers.get('Authorization') || '';
        const session = await verifyJWT(auth.replace('Bearer ', ''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const business = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id = ?'), [session.user_id]).first();
        if (!business) return json({ error: 'No business' }, 404);
        const b = await req.json();
        if (!b.name) return json({ error: 'Product name required' }, 400);
        const result = await safeBind(
          db.prepare(`INSERT INTO products
            (business_id, name, description, category, price, photo_url, stock_quantity, status, completion_days,
             hire_purchase_enabled, deposit_amount, installment_amount, installment_months, installment_note,
             is_available, is_public, created_at, updated_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,1,datetime('now'),datetime('now'))`),
          [business.id, b.name, b.description||null, b.category||null,
           parseFloat(b.price)||0, b.photo_url||null, parseInt(b.stock_quantity)||0,
           b.status||'in_stock', parseInt(b.completion_days)||0,
           b.hire_purchase_enabled?1:0, parseFloat(b.deposit_amount)||0,
           parseFloat(b.installment_amount)||0, parseInt(b.installment_months)||1, b.installment_note||null]
        ).run();
        return json({ success: true, id: result.meta.last_row_id });
      }

      // PUT update product
      const productEditMatch = u.pathname.match(/^\/api\/fundi\/products\/(\d+)$/);
      if (productEditMatch && req.method === 'PUT') {
        const auth = req.headers.get('Authorization') || '';
        const session = await verifyJWT(auth.replace('Bearer ', ''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const business = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id = ?'), [session.user_id]).first();
        if (!business) return json({ error: 'No business' }, 404);
        const b = await req.json();
        await safeBind(
          db.prepare(`UPDATE products SET name=?,description=?,category=?,price=?,photo_url=?,
            stock_quantity=?,status=?,completion_days=?,hire_purchase_enabled=?,deposit_amount=?,
            installment_amount=?,installment_months=?,installment_note=?,updated_at=datetime('now')
            WHERE id=? AND business_id=?`),
          [b.name, b.description||null, b.category||null, parseFloat(b.price)||0, b.photo_url||null,
           parseInt(b.stock_quantity)||0, b.status||'in_stock', parseInt(b.completion_days)||0,
           b.hire_purchase_enabled?1:0, parseFloat(b.deposit_amount)||0,
           parseFloat(b.installment_amount)||0, parseInt(b.installment_months)||1, b.installment_note||null,
           parseInt(productEditMatch[1]), business.id]
        ).run();
        return json({ success: true });
      }

      // DELETE product
      if (u.pathname.match(/^\/api\/fundi\/products\/(\d+)$/) && req.method === 'DELETE') {
        const auth = req.headers.get('Authorization') || '';
        const session = await verifyJWT(auth.replace('Bearer ', ''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const business = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id = ?'), [session.user_id]).first();
        const id = parseInt(u.pathname.split('/').pop());
        await safeBind(db.prepare('DELETE FROM products WHERE id=? AND business_id=?'), [id, business.id]).run();
        return json({ success: true });
      }

      // ── SERVICES (price list) ─────────────────────────────────

      if (u.pathname === '/api/fundi/services' && req.method === 'GET') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const biz = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id=?'), [session.user_id]).first();
        if (!biz) return json({ error: 'No business' }, 404);
        const services = await safeBind(db.prepare('SELECT * FROM services WHERE business_id=? ORDER BY category, sort_order, name'), [biz.id]).all();
        return json({ services: services.results || [] });
      }

      if (u.pathname === '/api/fundi/services' && req.method === 'POST') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const biz = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id=?'), [session.user_id]).first();
        if (!biz) return json({ error: 'No business' }, 404);
        const b = await req.json();
        if (!b.name) return json({ error: 'Name required' }, 400);
        const r = await safeBind(db.prepare(`INSERT INTO services (business_id,name,description,unit,price,price_varies,category,is_active,created_at) VALUES (?,?,?,?,?,?,?,1,datetime('now'))`),
          [biz.id, b.name, b.description||null, b.unit||null, b.price_varies?null:parseFloat(b.price)||null, b.price_varies?1:0, b.category||'General']).run();
        return json({ success: true, id: r.meta.last_row_id });
      }

      const svcMatch = u.pathname.match(/^\/api\/fundi\/services\/(\d+)$/);
      if (svcMatch && req.method === 'PUT') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const biz = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id=?'), [session.user_id]).first();
        const b = await req.json();
        await safeBind(db.prepare(`UPDATE services SET name=?,description=?,unit=?,price=?,price_varies=?,category=? WHERE id=? AND business_id=?`),
          [b.name, b.description||null, b.unit||null, b.price_varies?null:parseFloat(b.price)||null, b.price_varies?1:0, b.category||'General', parseInt(svcMatch[1]), biz.id]).run();
        return json({ success: true });
      }

      if (svcMatch && req.method === 'DELETE') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const biz = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id=?'), [session.user_id]).first();
        await safeBind(db.prepare('DELETE FROM services WHERE id=? AND business_id=?'), [parseInt(svcMatch[1]), biz.id]).run();
        return json({ success: true });
      }

      // PUBLIC: get services for storefront
      const storeSvcMatch = u.pathname.match(/^\/api\/storefront\/([a-z0-9-]+)\/services$/);
      if (storeSvcMatch && req.method === 'GET') {
        const biz = await safeBind(db.prepare('SELECT id FROM businesses WHERE storefront_slug=?'), [storeSvcMatch[1]]).first();
        if (!biz) return json({ error: 'Not found' }, 404);
        const services = await safeBind(db.prepare('SELECT * FROM services WHERE business_id=? AND is_active=1 ORDER BY category, sort_order, name'), [biz.id]).all();
        return json({ services: services.results || [] });
      }

      if (u.pathname === '/api/fundi/jobs' && req.method === 'GET') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const biz = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id=?'), [session.user_id]).first();
        if (!biz) return json({ error: 'No business' }, 404);
        const jobs = await safeBind(db.prepare(`SELECT j.*, c.customer_name as client_name FROM jobs j LEFT JOIN customers c ON j.customer_id=c.id WHERE j.business_id=? ORDER BY j.created_at DESC`), [biz.id]).all();
        return json({ jobs: jobs.results || [] });
      }

      if (u.pathname === '/api/fundi/jobs' && req.method === 'POST') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const biz = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id=?'), [session.user_id]).first();
        if (!biz) return json({ error: 'No business' }, 404);
        const b = await req.json();
        if (!b.title) return json({ error: 'Title required' }, 400);
        const r = await safeBind(db.prepare(`INSERT INTO jobs (business_id,title,description,status,quote_amount,customer_id,start_date,end_date,created_at,updated_at) VALUES (?,?,?,'pending',?,?,?,?,datetime('now'),datetime('now'))`),
          [biz.id, b.title, b.description||null, parseFloat(b.quote_amount)||0, b.customer_id||null, b.start_date||null, b.end_date||null]).run();
        return json({ success: true, id: r.meta.last_row_id });
      }

      const jobMatch = u.pathname.match(/^\/api\/fundi\/jobs\/(\d+)$/);
      if (jobMatch && req.method === 'PATCH') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const biz = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id=?'), [session.user_id]).first();
        const b = await req.json();
        const jobId = parseInt(jobMatch[1]);
        await safeBind(db.prepare(`UPDATE jobs SET status=?,quote_amount=?,amount_paid=?,payment_method=?,notes=?,invoice_number=?,invoice_date=?,updated_at=datetime('now') WHERE id=? AND business_id=?`),
          [b.status||'pending', parseFloat(b.quote_amount)||0, parseFloat(b.amount_paid)||0,
           b.payment_method||'cash', b.notes||null, b.invoice_number||null,
           b.invoice_date||null, jobId, biz.id]).run();
        // if completed, auto-record sale
        if (b.status === 'completed' && b.quote_amount > 0) {
          const existing = await safeBind(db.prepare('SELECT id FROM sales WHERE job_id=?'), [jobId]).first();
          if (!existing) {
            const amt = parseFloat(b.amount_paid || b.quote_amount) || 0;
            const comm = amt * 0.025;
            await safeBind(db.prepare(`INSERT INTO sales (business_id,job_id,item_name,sale_amount,commission,net_amount,payment_method,sale_date) VALUES (?,?,?,?,?,?,?,datetime('now'))`),
              [biz.id, jobId, b.title||'Job', amt, comm, amt-comm, b.payment_method||'cash']).run();
          }
        }
        return json({ success: true });
      }

      if (jobMatch && req.method === 'DELETE') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const biz = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id=?'), [session.user_id]).first();
        await safeBind(db.prepare('DELETE FROM jobs WHERE id=? AND business_id=?'), [parseInt(jobMatch[1]), biz.id]).run();
        return json({ success: true });
      }

      // ── EXPENSES ──────────────────────────────────────────────

      if (u.pathname === '/api/fundi/expenses' && req.method === 'GET') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const biz = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id=?'), [session.user_id]).first();
        if (!biz) return json({ error: 'No business' }, 404);
        const expenses = await safeBind(db.prepare('SELECT * FROM expenses WHERE business_id=? ORDER BY expense_date DESC'), [biz.id]).all();
        return json({ expenses: expenses.results || [] });
      }

      if (u.pathname === '/api/fundi/expenses' && req.method === 'POST') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const biz = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id=?'), [session.user_id]).first();
        if (!biz) return json({ error: 'No business' }, 404);
        const b = await req.json();
        if (!b.amount || !b.expense_type) return json({ error: 'Amount and type required' }, 400);
        const r = await safeBind(db.prepare(`INSERT INTO expenses (business_id,expense_type,description,amount,expense_date) VALUES (?,?,?,?,datetime('now'))`),
          [biz.id, b.expense_type, b.description||null, parseFloat(b.amount)]).run();
        return json({ success: true, id: r.meta.last_row_id });
      }

      const expMatch = u.pathname.match(/^\/api\/fundi\/expenses\/(\d+)$/);
      if (expMatch && req.method === 'DELETE') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const biz = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id=?'), [session.user_id]).first();
        await safeBind(db.prepare('DELETE FROM expenses WHERE id=? AND business_id=?'), [parseInt(expMatch[1]), biz.id]).run();
        return json({ success: true });
      }

      // ── REPORTS ───────────────────────────────────────────────

      if (u.pathname === '/api/fundi/reports' && req.method === 'GET') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const biz = await safeBind(db.prepare('SELECT * FROM businesses WHERE user_id=?'), [session.user_id]).first();
        if (!biz) return json({ error: 'No business' }, 404);
        const year = u.searchParams.get('year') || new Date().getFullYear();

        const monthly = await safeBind(db.prepare(`
          SELECT strftime('%m', sale_date) as month,
            SUM(sale_amount) as sales, SUM(commission) as commission, SUM(net_amount) as net
          FROM sales WHERE business_id=? AND strftime('%Y', sale_date)=?
          GROUP BY month ORDER BY month`), [biz.id, String(year)]).all();

        const expenses = await safeBind(db.prepare(`
          SELECT strftime('%m', expense_date) as month, SUM(amount) as total
          FROM expenses WHERE business_id=? AND strftime('%Y', expense_date)=?
          GROUP BY month`), [biz.id, String(year)]).all();

        const jobs = await safeBind(db.prepare(`
          SELECT status, COUNT(*) as count, SUM(quote_amount) as total
          FROM jobs WHERE business_id=? GROUP BY status`), [biz.id]).all();

        const totals = await safeBind(db.prepare(`
          SELECT SUM(sale_amount) as total_sales, SUM(net_amount) as net_earnings,
            SUM(commission) as total_commission, COUNT(*) as sale_count
          FROM sales WHERE business_id=? AND strftime('%Y', sale_date)=?`), [biz.id, String(year)]).first();

        const totalExp = await safeBind(db.prepare(`SELECT SUM(amount) as t FROM expenses WHERE business_id=? AND strftime('%Y', expense_date)=?`), [biz.id, String(year)]).first();

        return json({ monthly: monthly.results||[], expenses: expenses.results||[], jobs: jobs.results||[], totals, totalExpenses: totalExp?.t||0, year, business: biz });
      }

      // ── FUNDI SETTINGS ────────────────────────────────────────

      if (u.pathname === '/api/fundi/settings' && req.method === 'GET') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const biz = await safeBind(db.prepare('SELECT * FROM businesses WHERE user_id=?'), [session.user_id]).first();
        if (!biz) return json({ error: 'No business' }, 404);
        const user = await safeBind(db.prepare('SELECT id,full_name,email,phone FROM users WHERE id=?'), [session.user_id]).first();
        const settings = await safeBind(db.prepare('SELECT * FROM fundi_settings WHERE business_id=?'), [biz.id]).first();
        return json({ user, business: biz, settings: settings || {} });
      }

      if (u.pathname === '/api/fundi/settings' && req.method === 'POST') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const biz = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id=?'), [session.user_id]).first();
        if (!biz) return json({ error: 'No business' }, 404);
        const b = await req.json();
        // Update user name/email
        if (b.full_name) await safeBind(db.prepare('UPDATE users SET full_name=?,email=? WHERE id=?'), [b.full_name, b.email||null, session.user_id]).run();
        // Update business
        if (b.business_name) await safeBind(db.prepare('UPDATE businesses SET business_name=?,category=?,location=?,town=?,county=?,description=? WHERE id=?'),
          [b.business_name, b.category||null, b.town||null, b.town||null, b.county||null, b.description||null, biz.id]).run();
        // Upsert settings
        await safeBind(db.prepare(`INSERT INTO fundi_settings (business_id,notification_email,whatsapp_number,store_description,store_banner_url,updated_at)
          VALUES (?,?,?,?,?,datetime('now'))
          ON CONFLICT(business_id) DO UPDATE SET notification_email=excluded.notification_email,
          whatsapp_number=excluded.whatsapp_number,store_description=excluded.store_description,
          store_banner_url=excluded.store_banner_url,updated_at=datetime('now')`),
          [biz.id, b.notification_email||null, b.whatsapp_number||null, b.store_description||null, b.store_banner_url||null]).run();
        // Change password if provided
        if (b.new_password && b.new_password.length >= 4) {
          const pw_hash = await hash(b.new_password);
          await safeBind(db.prepare('UPDATE users SET password_hash=? WHERE id=?'), [pw_hash, session.user_id]).run();
        }
        return json({ success: true });
      }

      // ── ORDERS (fundi sees all orders) ────────────────────────

      if (u.pathname === '/api/fundi/orders' && req.method === 'GET') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const biz = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id=?'), [session.user_id]).first();
        if (!biz) return json({ error: 'No business' }, 404);
        const orders = await safeBind(db.prepare(`SELECT o.*, p.name as product_name, p.photo_url, p.completion_days FROM orders o JOIN products p ON o.product_id=p.id WHERE o.business_id=? ORDER BY o.created_at DESC`), [biz.id]).all();
        return json({ orders: orders.results || [] });
      }

      const orderPatchMatch = u.pathname.match(/^\/api\/fundi\/orders\/(\d+)\/status$/);
      if (orderPatchMatch && req.method === 'PATCH') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const biz = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id=?'), [session.user_id]).first();
        const { status } = await req.json();
        const valid = ['pending','in_progress','done','cancelled'];
        if (!valid.includes(status)) return json({ error: 'Invalid status' }, 400);
        await safeBind(db.prepare(`UPDATE orders SET status=?,completed_at=${status==='done'?"datetime('now')":'NULL'},updated_at=datetime('now') WHERE id=? AND business_id=?`),
          [status, parseInt(orderPatchMatch[1]), biz.id]).run();
        return json({ success: true });
      }

      // ── PUBLIC: Place order ────────────────────────────────────

      const placeOrderMatch = u.pathname.match(/^\/api\/storefront\/([a-z0-9-]+)\/order$/);
      if (placeOrderMatch && req.method === 'POST') {
        const slug = placeOrderMatch[1];
        const biz = await safeBind(db.prepare('SELECT id FROM businesses WHERE storefront_slug=?'), [slug]).first();
        if (!biz) return json({ error: 'Store not found' }, 404);
        const b = await req.json();
        if (!b.buyer_name || !b.buyer_phone || !b.product_id) return json({ error: 'Missing fields' }, 400);
        const product = await safeBind(db.prepare('SELECT * FROM products WHERE id=? AND business_id=?'), [b.product_id, biz.id]).first();
        if (!product) return json({ error: 'Product not found' }, 404);
        const qty = parseInt(b.quantity)||1;
        const totalAmount = b.payment_type==='hire_purchase'
          ? parseFloat(product.deposit_amount)+(parseFloat(product.installment_amount)*parseInt(product.installment_months))
          : parseFloat(product.price)*qty;
        const days = parseInt(product.completion_days)||0;
        const r = await safeBind(db.prepare(`INSERT INTO orders (business_id,product_id,buyer_name,buyer_phone,buyer_email,quantity,payment_type,total_amount,deposit_paid,status,note,expected_date,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,'pending',?,${days>0?`datetime('now','+${days} days')`:'NULL'},datetime('now'),datetime('now'))`),
          [biz.id,b.product_id,b.buyer_name,b.buyer_phone,b.buyer_email||null,qty,b.payment_type||'cash',totalAmount,
           b.payment_type==='hire_purchase'?parseFloat(product.deposit_amount)||0:0, b.note||null]).run();
        return json({ success: true, order_id: r.meta.last_row_id, expected_date: days>0?`${days} days`:null });
      }

      // ── PUBLIC: Account Request ────────────────────────────────

      if (u.pathname === '/api/request-account' && req.method === 'POST') {
        const b = await req.json();
        if (!b.full_name || !b.phone) return json({ error: 'Name and phone required' }, 400);
        await safeBind(db.prepare(`INSERT INTO account_requests (full_name,phone,email,trade,town,message,created_at) VALUES (?,?,?,?,?,?,datetime('now'))`),
          [b.full_name, b.phone, b.email||null, b.trade||null, b.town||null, b.message||null]).run();
        return json({ success: true });
      }

      // ADMIN: Get account requests
      if (u.pathname === '/api/admin/requests' && req.method === 'GET') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session || session.role !== 'admin') return json({ error: 'Forbidden' }, 403);
        const requests = await db.prepare('SELECT * FROM account_requests ORDER BY created_at DESC').all();
        return json({ requests: requests.results || [] });
      }

      // ── FUNDI PAY (M-Pesa STK Push) ───────────────────────────
      if (u.pathname === '/api/fundi/pay' && req.method === 'POST') {
        const session = await verifyJWT((req.headers.get('Authorization')||'').replace('Bearer ',''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const biz = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id=?'), [session.user_id]).first();
        if (!biz) return json({ error: 'No business' }, 404);
        const { phone, plan, amount } = await req.json();
        if (!phone || !plan || !amount) return json({ error: 'Missing fields' }, 400);

        // Format phone for M-Pesa (254XXXXXXXXX)
        let mpesaPhone = phone.replace(/\s+/g,'').replace(/^\+/,'').replace(/^0/,'254');
        if (!mpesaPhone.startsWith('254')) mpesaPhone = '254' + mpesaPhone;

        // M-Pesa STK Push
        try {
          const consumerKey    = env.MPESA_CONSUMER_KEY;
          const consumerSecret = env.MPESA_CONSUMER_SECRET;
          const shortcode      = env.MPESA_SHORTCODE || '174379';
          const passkey        = env.MPESA_PASSKEY;
          const callbackUrl    = env.MPESA_CALLBACK_URL;

          // Get access token
          const authRes = await fetch('https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials', {
            headers: { Authorization: 'Basic ' + btoa(consumerKey + ':' + consumerSecret) }
          });
          const authData = await authRes.json();
          const accessToken = authData.access_token;

          // Generate timestamp & password
          const ts  = new Date().toISOString().replace(/[-T:.Z]/g,'').slice(0,14);
          const pwd = btoa(shortcode + passkey + ts);

          // STK push
          const stkRes = await fetch('https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest', {
            method: 'POST',
            headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              BusinessShortCode: shortcode,
              Password: pwd,
              Timestamp: ts,
              TransactionType: 'CustomerPayBillOnline',
              Amount: amount,
              PartyA: mpesaPhone,
              PartyB: shortcode,
              PhoneNumber: mpesaPhone,
              CallBackURL: callbackUrl || 'https://fundipro.andrewwekesa675.workers.dev/api/mpesa/callback',
              AccountReference: 'FundiPro-' + plan,
              TransactionDesc: `FundiPro ${plan} plan`,
            }),
          });
          const stkData = await stkRes.json();

          if (stkData.ResponseCode === '0') {
            // Optimistically upgrade plan (will be confirmed via callback)
            await safeBind(db.prepare(`UPDATE businesses SET plan=?, mpesa_phone=?, subscription_status='active', updated_at=datetime('now') WHERE id=?`),
              [plan, mpesaPhone, biz.id]).run();
            return json({ success: true, message: 'M-Pesa prompt sent', checkout_request_id: stkData.CheckoutRequestID });
          } else {
            return json({ error: stkData.errorMessage || stkData.ResponseDescription || 'M-Pesa failed' }, 400);
          }
        } catch (err) {
          // If M-Pesa env not configured, do a simulated upgrade for testing
          if (!env.MPESA_CONSUMER_KEY || env.MPESA_CONSUMER_KEY === 'your-mpesa-consumer-key') {
            await safeBind(db.prepare(`UPDATE businesses SET plan=?, subscription_status='active', updated_at=datetime('now') WHERE id=?`),
              [plan, biz.id]).run();
            return json({ success: true, message: 'Plan upgraded (test mode — M-Pesa not configured)' });
          }
          return json({ error: 'Payment service unavailable: ' + err.message }, 500);
        }
      }

      // M-Pesa callback
      if (u.pathname === '/api/mpesa/callback' && req.method === 'POST') {
        const body = await req.json().catch(()=>({}));
        // Log and confirm — in production you'd verify and activate plan here
        console.log('M-Pesa callback:', JSON.stringify(body));
        return json({ success: true });
      }

      // PUBLIC STOREFRONT
      const storeMatch = u.pathname.match(/^\/api\/storefront\/([a-z0-9-]+)$/);
      if (storeMatch && req.method === 'GET') {
        const slug = storeMatch[1];
        const business = await safeBind(
          db.prepare('SELECT b.*, u.full_name as owner_name FROM businesses b JOIN users u ON b.user_id = u.id WHERE b.storefront_slug = ? AND b.is_active = 1'),
          [slug]
        ).first();
        if (!business) return json({ error: 'Not found' }, 404);

        const products = await safeBind(
          db.prepare(`SELECT p.*,
            (SELECT COUNT(*) FROM orders o WHERE o.product_id=p.id AND o.status NOT IN ('cancelled','done')) as active_orders,
            (SELECT COUNT(*) FROM orders o WHERE o.product_id=p.id AND o.status='done') as completed_orders
            FROM products p WHERE p.business_id=? AND p.is_available=1 AND p.is_public=1
            ORDER BY p.created_at DESC`),
          [business.id]
        ).all();

        return json({ business, products: products.results || [] });
      }

      // 404 for API routes
      if (u.pathname.startsWith('/api')) {
        return json({ error: 'Not found' }, 404);
      }

      // Serve static assets or SPA fallback
      const response = await env.ASSETS.fetch(req);
      if (response.status === 404) {
        // Fallback to index.html for SPA routing
        return env.ASSETS.fetch(new Request(new URL('/index.html', req.url), req));
      }
      return response;

    } catch (err) {
      console.error('ERROR:', err);
      return json({ error: err.message }, 500);
    }
  }
};
