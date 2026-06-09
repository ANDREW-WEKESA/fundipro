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
        if (existing) return json({ error: 'Phone exists' }, 409);

        const password_hash = await hash(password);
        const userRes = await safeBind(
          db.prepare('INSERT INTO users (full_name, email, phone, password_hash, role, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, datetime("now"))'),
          [full_name, email, phone, password_hash]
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

        const tf = await db.prepare('SELECT COUNT(*) as c FROM businesses').first();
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
            b.trial_end,
            (SELECT COUNT(*) FROM products WHERE business_id=b.id) as product_count,
            (SELECT COUNT(*) FROM orders WHERE business_id=b.id) as order_count,
            COALESCE((SELECT SUM(sale_amount) FROM sales WHERE business_id=b.id),0) as total_sales,
            COALESCE((SELECT SUM(amount) FROM expenses WHERE business_id=b.id),0) as total_expenses,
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
          db.prepare('SELECT * FROM products WHERE business_id = ? ORDER BY created_at DESC'),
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
            (business_id, name, description, category, price, photo_url, stock_quantity,
             hire_purchase_enabled, deposit_amount, installment_amount, installment_months, installment_note,
             is_available, is_public, created_at, updated_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1,1,datetime('now'),datetime('now'))`),
          [
            business.id,
            b.name, b.description || null, b.category || null,
            parseFloat(b.price) || 0, b.photo_url || null,
            parseInt(b.stock_quantity) || 0,
            b.hire_purchase_enabled ? 1 : 0,
            parseFloat(b.deposit_amount) || 0,
            parseFloat(b.installment_amount) || 0,
            parseInt(b.installment_months) || 1,
            b.installment_note || null,
          ]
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

        const productId = parseInt(productEditMatch[1]);
        const b = await req.json();

        await safeBind(
          db.prepare(`UPDATE products SET
            name=?, description=?, category=?, price=?, photo_url=?,
            stock_quantity=?, hire_purchase_enabled=?, deposit_amount=?,
            installment_amount=?, installment_months=?, installment_note=?,
            updated_at=datetime('now')
            WHERE id=? AND business_id=?`),
          [
            b.name, b.description || null, b.category || null,
            parseFloat(b.price) || 0, b.photo_url || null,
            parseInt(b.stock_quantity) || 0,
            b.hire_purchase_enabled ? 1 : 0,
            parseFloat(b.deposit_amount) || 0,
            parseFloat(b.installment_amount) || 0,
            parseInt(b.installment_months) || 1,
            b.installment_note || null,
            productId, business.id,
          ]
        ).run();

        return json({ success: true });
      }

      // DELETE product
      const productDeleteMatch = u.pathname.match(/^\/api\/fundi\/products\/(\d+)$/);
      if (productDeleteMatch && req.method === 'DELETE') {
        const auth = req.headers.get('Authorization') || '';
        const session = await verifyJWT(auth.replace('Bearer ', ''), env.JWT_SECRET);
        if (!session) return json({ error: 'Unauthorized' }, 401);
        const business = await safeBind(db.prepare('SELECT id FROM businesses WHERE user_id = ?'), [session.user_id]).first();
        if (!business) return json({ error: 'No business' }, 404);

        const productId = parseInt(productDeleteMatch[1]);
        await safeBind(
          db.prepare('DELETE FROM products WHERE id = ? AND business_id = ?'),
          [productId, business.id]
        ).run();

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
