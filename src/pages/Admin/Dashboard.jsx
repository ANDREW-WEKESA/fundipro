import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LogOut, Users, TrendingUp, DollarSign, Clock, UserPlus,
  XCircle, Award, CheckCircle, X, ShieldCheck, ShieldOff,
  RefreshCw, Key, CreditCard, Store, Package, ShoppingBag,
  ChevronRight, AlertTriangle, CheckCircle2, Menu,
} from 'lucide-react';
import { LogoFull } from '../../components/Logo';

const API = import.meta.env.VITE_API_URL || window.location.origin + '/api';

function KpiCard({ label, value, icon: Icon, color = 'teal' }) {
  const styles = {
    teal:  { wrap: 'bg-teal-50  border-teal-200',  val: 'text-teal-600'  },
    gold:  { wrap: 'bg-amber-50 border-amber-200', val: 'text-amber-600' },
    red:   { wrap: 'bg-red-50   border-red-200',   val: 'text-red-600'   },
    green: { wrap: 'bg-green-50 border-green-200', val: 'text-green-700' },
  };
  const s = styles[color];
  return (
    <div className={`rounded-xl border p-4 md:p-5 ${s.wrap}`}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
        <Icon size={16} className={s.val} />
      </div>
      <p className={`text-2xl font-bold ${s.val}`}>{value}</p>
    </div>
  );
}

function SubBadge({ status }) {
  const map = {
    active:    'bg-green-100 text-green-700',
    trial:     'bg-amber-100 text-amber-700',
    expired:   'bg-red-100 text-red-600',
    suspended: 'bg-gray-200 text-gray-500',
  };
  return (
    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${map[status] || map.trial}`}>
      {(status || 'trial').toUpperCase()}
    </span>
  );
}

/* ── Fundi Settings Drawer ─────────────────────────────────── */
function FundiDrawer({ fundi, onClose, onSaved }) {
  const [subStatus,   setSubStatus]   = useState(fundi.subscription || 'trial');
  const [months,      setMonths]      = useState('1');
  const [fee,         setFee]         = useState(fundi.monthly_fee || 500);
  const [newPassword, setNewPassword] = useState('');
  const [saving,      setSaving]      = useState(null); // which action is saving
  const [msg,         setMsg]         = useState('');

  const token = localStorage.getItem('token');
  const bizId = fundi.business_id;
  const userId = fundi.id;

  async function call(url, body, key) {
    setSaving(key); setMsg('');
    try {
      const res  = await fetch(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
      const data = await res.json();
      if (data.success) { setMsg('✓ Saved'); onSaved(); }
      else setMsg('Error: ' + (data.error || 'Failed'));
    } catch { setMsg('Network error'); }
    finally { setSaving(null); }
  }

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" onClick={onClose} />

      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full max-w-sm bg-white z-50 shadow-2xl flex flex-col overflow-y-auto">
        {/* Header */}
        <div className="bg-[#0d7c6e] text-white px-5 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-bold text-lg shrink-0">
            {(fundi.name||'F').charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold truncate">{fundi.name}</p>
            <p className="text-teal-100 text-xs capitalize">{fundi.category} · {fundi.location}</p>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-lg shrink-0"><X size={18}/></button>
        </div>

        <div className="p-5 space-y-5 flex-1">

          {msg && (
            <div className={`px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 ${msg.startsWith('✓') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-600 border border-red-200'}`}>
              {msg.startsWith('✓') ? <CheckCircle2 size={15}/> : <AlertTriangle size={15}/>} {msg}
            </div>
          )}

          {/* Stats */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-gray-50 rounded-xl p-3 text-center">
              <p className="text-lg font-bold text-gray-900">{fundi.product_count||0}</p>
              <p className="text-xs text-gray-400 flex items-center justify-center gap-1 mt-0.5"><Package size={10}/>Products</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3 text-center">
              <p className="text-lg font-bold text-gray-900">{fundi.order_count||0}</p>
              <p className="text-xs text-gray-400 flex items-center justify-center gap-1 mt-0.5"><ShoppingBag size={10}/>Orders</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3 text-center">
              <p className="text-lg font-bold text-[#0d7c6e]">KES {Number(fundi.total_sales||0).toLocaleString()}</p>
              <p className="text-xs text-gray-400 mt-0.5">Sales</p>
            </div>
          </div>

          {/* Contact */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-1.5 text-sm">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Contact</p>
            <p className="text-gray-700">📞 {fundi.phone || '—'}</p>
            <p className="text-gray-700">✉️ {fundi.email || '—'}</p>
            <p className="text-gray-700">📍 {fundi.town}{fundi.county ? ', '+fundi.county : ''}</p>
            <p className="text-gray-700">🗓 Joined: {fundi.joined ? new Date(fundi.joined).toLocaleDateString('en-KE') : '—'}</p>
          </div>

          {/* ── Subscription ── */}
          <div className="border border-gray-200 rounded-xl p-4 space-y-3">
            <p className="text-sm font-bold text-gray-800 flex items-center gap-2"><CreditCard size={15} className="text-[#0d7c6e]"/> Subscription</p>
            <div className="flex gap-2 flex-wrap">
              {['trial','active','expired','suspended'].map(s => (
                <button key={s} onClick={()=>setSubStatus(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition capitalize
                    ${subStatus===s ? 'bg-[#0d7c6e] text-white border-[#0d7c6e]' : 'border-gray-200 text-gray-600 hover:border-[#0d7c6e]'}`}>
                  {s}
                </button>
              ))}
            </div>
            {subStatus === 'active' && (
              <div>
                <label className="block text-xs text-gray-500 mb-1">Extend by (months)</label>
                <input type="number" min="1" max="24" value={months} onChange={e=>setMonths(e.target.value)}
                  className="w-24 px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-[#0d7c6e]"/>
              </div>
            )}
            <button onClick={()=>call(`${API}/admin/fundis/${bizId}/subscription`,{status:subStatus,months:parseInt(months)},'sub')}
              disabled={saving==='sub'}
              className="w-full py-2.5 bg-[#0d7c6e] text-white text-sm font-semibold rounded-xl hover:bg-[#0a6b5e] transition disabled:opacity-50">
              {saving==='sub' ? 'Saving…' : 'Update Subscription'}
            </button>
          </div>

          {/* ── Monthly Fee ── */}
          <div className="border border-gray-200 rounded-xl p-4 space-y-3">
            <p className="text-sm font-bold text-gray-800 flex items-center gap-2"><DollarSign size={15} className="text-[#c9a84c]"/> Monthly Fee</p>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">KES</span>
              <input type="number" value={fee} onChange={e=>setFee(e.target.value)}
                className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-[#0d7c6e]"/>
            </div>
            <button onClick={()=>call(`${API}/admin/fundis/${bizId}/fee`,{fee},'fee')}
              disabled={saving==='fee'}
              className="w-full py-2.5 bg-amber-500 text-white text-sm font-semibold rounded-xl hover:bg-amber-600 transition disabled:opacity-50">
              {saving==='fee' ? 'Saving…' : 'Update Fee'}
            </button>
          </div>

          {/* ── Account Status ── */}
          <div className="border border-gray-200 rounded-xl p-4 space-y-3">
            <p className="text-sm font-bold text-gray-800 flex items-center gap-2">
              {fundi.is_active ? <ShieldCheck size={15} className="text-green-600"/> : <ShieldOff size={15} className="text-red-500"/>}
              Account Status — <span className={fundi.is_active ? 'text-green-600' : 'text-red-500'}>{fundi.is_active ? 'Active' : 'Suspended'}</span>
            </p>
            <button onClick={()=>call(`${API}/admin/fundis/${userId}/toggle`,{},'toggle')}
              disabled={saving==='toggle'}
              className={`w-full py-2.5 text-white text-sm font-semibold rounded-xl transition disabled:opacity-50
                ${fundi.is_active ? 'bg-red-500 hover:bg-red-600' : 'bg-green-600 hover:bg-green-700'}`}>
              {saving==='toggle' ? 'Saving…' : fundi.is_active ? '🔒 Suspend Account' : '✅ Activate Account'}
            </button>
          </div>

          {/* ── Reset Password ── */}
          <div className="border border-gray-200 rounded-xl p-4 space-y-3">
            <p className="text-sm font-bold text-gray-800 flex items-center gap-2"><Key size={15} className="text-gray-500"/> Reset Password</p>
            <input type="text" value={newPassword} onChange={e=>setNewPassword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-[#0d7c6e]"
              placeholder="New password (min 4 chars)"/>
            <button onClick={()=>call(`${API}/admin/fundis/${userId}/reset-password`,{new_password:newPassword},'reset')}
              disabled={saving==='reset'||newPassword.length<4}
              className="w-full py-2.5 bg-gray-700 text-white text-sm font-semibold rounded-xl hover:bg-gray-800 transition disabled:opacity-50">
              {saving==='reset' ? 'Saving…' : 'Reset Password'}
            </button>
          </div>

          {/* ── View Storefront ── */}
          <a href={`/store/${fundi.business?.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+fundi.business_id}`}
            target="_blank" rel="noreferrer"
            className="flex items-center justify-between px-4 py-3 bg-teal-50 border border-teal-200 rounded-xl text-sm font-semibold text-teal-700 hover:bg-teal-100 transition">
            <span className="flex items-center gap-2"><Store size={15}/> View Storefront</span>
            <ChevronRight size={15}/>
          </a>
        </div>
      </div>
    </>
  );
}

/* ══════════════════════════════════════════════════════════════ */
export default function AdminDashboard() {
  const [stats,       setStats]      = useState(null);
  const [fundis,      setFundis]     = useState([]);
  const [activeTab,   setActiveTab]  = useState('overview');
  const [loading,     setLoading]    = useState(true);
  const [selected,    setSelected]   = useState(null);
  const [search,      setSearch]     = useState('');
  const [menuOpen,    setMenuOpen]   = useState(false);
  const [lastRefresh, setLastRefresh]= useState(null);
  const nav = useNavigate();

  const token = localStorage.getItem('token');

  function loadData() {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (!token || user.role !== 'admin') { nav('/login'); return; }
    Promise.all([
      fetch(`${API}/admin/stats`,  { headers: { Authorization: `Bearer ${token}` } }).then(r=>r.json()),
      fetch(`${API}/admin/fundis`, { headers: { Authorization: `Bearer ${token}` } }).then(r=>r.json()),
    ]).then(([s,f]) => {
      setStats(s);
      setFundis(Array.isArray(f) ? f : f.fundis || []);
      setLastRefresh(new Date());
    }).catch(console.error).finally(()=>setLoading(false));
  }

  useEffect(() => {
    loadData();
    // Auto-refresh every 30 seconds
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);
  
  function logout() { localStorage.clear(); nav('/login'); }

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-[#0d7c6e] border-t-transparent rounded-full animate-spin mx-auto mb-4"/>
        <p className="text-gray-400 text-sm">Loading platform data…</p>
      </div>
    </div>
  );

  const today = new Date().toLocaleDateString('en-KE', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
  const tabs  = [
    { id:'overview',    label:'Overview'    },
    { id:'all-fundis',  label:'All Fundis'  },
    { id:'commissions', label:'Commissions' },
  ];

  const filtered = fundis.filter(f =>
    !search ||
    (f.name||'').toLowerCase().includes(search.toLowerCase()) ||
    (f.business||'').toLowerCase().includes(search.toLowerCase()) ||
    (f.category||'').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-[#0d7c6e] text-white h-16 flex items-center px-4 md:px-8 sticky top-0 z-30 shadow">
        {/* Hamburger — mobile only */}
        <button onClick={()=>setMenuOpen(true)} className="md:hidden p-1.5 hover:bg-white/10 rounded-lg mr-3">
          <Menu size={22}/>
        </button>
        <LogoFull light/>
        <div className="ml-auto flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold">AW</div>
          <span className="text-sm hidden md:inline">Andrew W.</span>
          <button onClick={logout} className="p-2 rounded-lg hover:bg-white/10 transition"><LogOut size={16}/></button>
        </div>
      </nav>

      {/* Mobile slide-out menu */}
      {menuOpen && (
        <>
          <div className="md:hidden fixed inset-0 bg-black/50 z-40" onClick={()=>setMenuOpen(false)}/>
          <div className="md:hidden fixed left-0 top-0 h-full w-64 bg-[#0e1a18] text-white z-50 flex flex-col shadow-2xl">
            <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between">
              <LogoFull light/>
              <button onClick={()=>setMenuOpen(false)} className="p-1.5 hover:bg-white/10 rounded-lg"><X size={18}/></button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {tabs.map(t=>(
                <button key={t.id} onClick={()=>{ setActiveTab(t.id); setMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition
                    ${activeTab===t.id ? 'bg-[#0d7c6e] text-white' : 'text-gray-300 hover:bg-white/10 hover:text-white'}`}>
                  {t.label}
                </button>
              ))}
            </nav>
            <div className="p-3 border-t border-white/10">
              <button onClick={logout} className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-300 hover:bg-white/10 hover:text-white transition">
                <LogOut size={18}/> Logout
              </button>
            </div>
          </div>
        </>
      )}

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        {/* Header */}
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Platform Overview</h1>
            <p className="text-sm text-gray-400 mt-1">{today}</p>
            {lastRefresh && <p className="text-xs text-gray-300 mt-0.5">Updated {lastRefresh.toLocaleTimeString('en-KE', {hour:'2-digit',minute:'2-digit'})}</p>}
          </div>
          <button onClick={loadData}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 hover:border-[#0d7c6e] hover:text-[#0d7c6e] transition">
            <RefreshCw size={15}/> Refresh
          </button>
        </div>

        {/* KPIs row 1 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-3 mb-2 md:mb-3">
          <KpiCard label="Total Fundis"         value={stats?.total_fundis??0}                                              icon={Users}       color="teal"  />
          <KpiCard label="Active Subs"          value={stats?.active_subscriptions??0}                                     icon={CheckCircle} color="green" />
          <KpiCard label="Monthly Revenue"      value={`KES ${((stats?.active_subscriptions??0)*500).toLocaleString()}`}   icon={TrendingUp}  color="teal"  />
          <KpiCard label="Commission Owed"      value={`KES ${Number(stats?.pending_commissions??0).toLocaleString()}`}    icon={DollarSign}  color="gold"  />
        </div>
        {/* KPIs row 2 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-3 mb-6 md:mb-8">
          <KpiCard label="Trial Users"    value={stats?.active_trials??0} icon={Clock}    color="gold"  />
          <KpiCard label="Expired"        value="2"                       icon={XCircle}  color="red"   />
          <KpiCard label="New This Month" value="3"                       icon={UserPlus} color="teal"  />
          <KpiCard label="Total Collected"value="KES 125,000"             icon={Award}    color="green" />
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-gray-200 mb-6">
          {tabs.map(t=>(
            <button key={t.id} onClick={()=>setActiveTab(t.id)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition
                ${activeTab===t.id ? 'border-[#0d7c6e] text-[#0d7c6e]' : 'border-transparent text-gray-400 hover:text-gray-700'}`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* ── Overview ── */}
        {activeTab === 'overview' && (
          <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
            <div className="px-6 py-4 flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">Recent Fundis</h2>
              <button onClick={()=>setActiveTab('all-fundis')} className="text-xs text-[#0d7c6e] font-semibold hover:underline">View all →</button>
            </div>
            {fundis.slice(0,6).map(f=>(
              <div key={f.id} onClick={()=>setSelected(f)}
                className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-gray-50 cursor-pointer transition">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-teal-100 flex items-center justify-center text-sm font-bold text-teal-700">
                    {(f.name||'F').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{f.name||'N/A'}</p>
                    <p className="text-xs text-gray-400 capitalize">{f.category||'Fundi'} · {f.location||'—'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <SubBadge status={f.subscription}/>
                  <ChevronRight size={14} className="text-gray-300"/>
                </div>
              </div>
            ))}
            {fundis.length===0 && <p className="px-6 py-8 text-sm text-gray-400 text-center">No fundis yet.</p>}
          </div>
        )}

        {/* ── All Fundis ── */}
        {activeTab === 'all-fundis' && (
          <div className="space-y-3">
            {/* Search */}
            <input value={search} onChange={e=>setSearch(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#0d7c6e]"
              placeholder="Search by name, business, trade…"/>

            <p className="text-xs text-gray-400">{filtered.length} fundi{filtered.length!==1?'s':''} · click to manage</p>

            {filtered.map(f=>(
              <div key={f.id} onClick={()=>setSelected(f)}
                className="bg-white rounded-xl border border-gray-200 px-4 py-4 flex items-center gap-3 hover:shadow-sm hover:border-[#0d7c6e] cursor-pointer transition">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${f.is_active ? 'bg-teal-100 text-teal-700' : 'bg-gray-200 text-gray-400'}`}>
                  {(f.name||'F').charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-gray-900 truncate">{f.name||'N/A'}</p>
                    {!f.is_active && <span className="text-xs bg-red-100 text-red-500 px-1.5 py-0.5 rounded font-semibold shrink-0">SUSPENDED</span>}
                  </div>
                  <p className="text-xs text-gray-400 capitalize truncate">{f.business||f.category} · {f.location||'—'}</p>
                  <div className="flex gap-3 mt-1 text-xs text-gray-400">
                    <span>{f.product_count||0} products</span>
                    <span>{f.order_count||0} orders</span>
                    <span>KES {Number(f.total_sales||0).toLocaleString()} sales</span>
                  </div>
                </div>
                <div className="shrink-0 flex flex-col items-end gap-1">
                  <SubBadge status={f.subscription}/>
                  <p className="text-xs text-gray-400">KES {f.monthly_fee||500}/mo</p>
                </div>
              </div>
            ))}
            {filtered.length===0 && <p className="text-sm text-gray-400 text-center py-12">No fundis found.</p>}
          </div>
        )}

        {/* ── Commissions ── */}
        {activeTab === 'commissions' && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-4 md:px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-800">Commission Tracker</h2>
            </div>
            {/* Mobile: cards */}
            <div className="md:hidden divide-y divide-gray-100">
              {fundis.map(f=>(
                <div key={f.id} className="px-4 py-4 space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{f.name||'N/A'}</p>
                      <p className="text-xs text-gray-400 capitalize">{f.category}</p>
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-1 bg-amber-100 text-amber-700 rounded-full">PENDING</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Sales: <b className="text-gray-800">KES {Number(f.total_sales||0).toLocaleString()}</b></span>
                    <span className="text-amber-700 font-bold">KES {(Number(f.total_sales||0)*0.025).toLocaleString()}</span>
                  </div>
                  <button className="w-full py-2 text-xs font-semibold bg-[#0d7c6e] text-white rounded-lg hover:bg-[#0a6b5e] transition">Mark Paid</button>
                </div>
              ))}
            </div>
            {/* Desktop: table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-xs uppercase text-gray-400 tracking-wide">
                    <th className="text-left px-6 py-3">Fundi</th>
                    <th className="text-right px-6 py-3">Sales</th>
                    <th className="text-right px-6 py-3">Commission</th>
                    <th className="text-center px-6 py-3">Status</th>
                    <th className="text-center px-6 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {fundis.map(f=>(
                    <tr key={f.id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-4">
                        <p className="font-medium text-gray-900">{f.name||'N/A'}</p>
                        <p className="text-xs text-gray-400 capitalize">{f.category}</p>
                      </td>
                      <td className="px-6 py-4 text-right text-gray-700">KES {Number(f.total_sales||0).toLocaleString()}</td>
                      <td className="px-6 py-4 text-right font-semibold text-amber-700">KES {(Number(f.total_sales||0)*0.025).toLocaleString()}</td>
                      <td className="px-6 py-4 text-center">
                        <span className="text-xs font-semibold px-2.5 py-1 bg-amber-100 text-amber-700 rounded-full">PENDING</span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button className="text-xs font-semibold px-3 py-1.5 bg-[#0d7c6e] text-white rounded-lg hover:bg-[#0a6b5e] transition">Mark Paid</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Fundi settings drawer */}
      {selected && (
        <FundiDrawer
          fundi={selected}
          onClose={()=>setSelected(null)}
          onSaved={()=>{ loadData(); }}
        />
      )}
    </div>
  );
}
