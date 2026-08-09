import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Calculator, Briefcase, Users, DollarSign, LogOut,
  Plus, Trash2, Copy, CheckCheck, Store, Wrench, Package, Star,
  ExternalLink, Edit2, X, CreditCard, Banknote, ShoppingBag,
  Clock, CheckCircle2, XCircle, AlertCircle, RefreshCw, ImagePlus, Loader2,
  Receipt, BarChart2, Settings, Tag, Menu,
} from 'lucide-react';
import { LogoFull } from '../../components/Logo';
import Jobs from './Jobs';
import Expenses from './Expenses';
import Reports from './Reports';
import FundiSettings from './Settings';
import Services from './Services';
import Billing from './Billing';

const API = import.meta.env.VITE_API_URL || window.location.origin + '/api';
// Free Cloudinary unsigned upload — no account needed for basic use
const CLOUDINARY_URL  = 'https://api.cloudinary.com/v1_1/demo/image/upload';
const CLOUDINARY_PRESET = 'ml_default'; // demo unsigned preset

/* ── status config ─────────────────────────────────────────── */
const PRODUCT_STATUSES = {
  in_stock:    { label: 'In Stock',    bg: 'bg-green-100',  text: 'text-green-700',  dot: 'bg-green-500'  },
  on_sale:     { label: 'On Sale',     bg: 'bg-blue-100',   text: 'text-blue-700',   dot: 'bg-blue-500'   },
  booked:      { label: 'Booked',      bg: 'bg-amber-100',  text: 'text-amber-700',  dot: 'bg-amber-500'  },
  out_of_stock:{ label: 'Out of Stock',bg: 'bg-red-100',    text: 'text-red-600',    dot: 'bg-red-500'    },
  sold:        { label: 'Sold',        bg: 'bg-gray-100',   text: 'text-gray-500',   dot: 'bg-gray-400'   },
};
const ORDER_STATUSES = {
  pending:     { label: 'Pending',     bg: 'bg-amber-100',  text: 'text-amber-700',  icon: AlertCircle   },
  in_progress: { label: 'In Progress', bg: 'bg-blue-100',   text: 'text-blue-700',   icon: RefreshCw     },
  done:        { label: 'Done',        bg: 'bg-green-100',  text: 'text-green-700',  icon: CheckCircle2  },
  cancelled:   { label: 'Cancelled',   bg: 'bg-red-100',    text: 'text-red-600',    icon: XCircle       },
};

function StatusBadge({ status, type = 'product' }) {
  const map = type === 'product' ? PRODUCT_STATUSES : ORDER_STATUSES;
  const s   = map[status] || map.in_stock || map.pending;
  const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${s.bg} ${s.text}`}>
      {type === 'product' ? <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} /> : Icon ? <Icon size={11} /> : null}
      {s.label}
    </span>
  );
}

/* ── tiny helpers ─────────────────────────────────────────── */
function KpiCard({ label, value, accent }) {
  return (
    <div className={`rounded-xl border p-4 ${accent ? 'bg-[#0d7c6e] border-[#0d7c6e]' : 'bg-white border-gray-200'}`}>
      <p className={`text-xs font-semibold uppercase tracking-wide mb-2 ${accent ? 'text-teal-100' : 'text-gray-400'}`}>{label}</p>
      <p className={`text-2xl font-bold ${accent ? 'text-white' : 'text-[#0d7c6e]'}`}>{value}</p>
    </div>
  );
}
function SideBtn({ icon: Icon, label, active, onClick, badge }) {
  return (
    <button onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition
        ${active ? 'bg-[#0d7c6e] text-white' : 'text-gray-300 hover:bg-white/10 hover:text-white'}`}>
      <Icon size={18} /><span className="flex-1 text-left">{label}</span>
      {badge > 0 && <span className="text-xs bg-amber-500 text-white px-1.5 py-0.5 rounded-full">{badge}</span>}
    </button>
  );
}
function NavBtn({ icon: Icon, label, active, onClick, badge }) {
  return (
    <button onClick={onClick}
      className={`relative flex flex-col items-center gap-0.5 px-3 py-2 text-xs font-medium transition
        ${active ? 'text-[#0d7c6e]' : 'text-gray-400 hover:text-gray-600'}`}>
      <Icon size={20} strokeWidth={active ? 2.5 : 1.8} />
      <span>{label}</span>
      {badge > 0 && <span className="absolute top-1 right-1 w-4 h-4 bg-amber-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">{badge}</span>}
    </button>
  );
}
function Field({ label, children, required }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1.5">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}
/* ── Photo Upload Box ─────────────────────────────────────── */
function PhotoUpload({ value, onChange }) {
  const [uploading, setUploading] = useState(false);
  const [dragOver,  setDragOver]  = useState(false);
  const [error,     setError]     = useState('');
  const fileRef = useRef();

  async function upload(file) {
    if (!file || !file.type.startsWith('image/')) { setError('Please select an image file'); return; }
    if (file.size > 5 * 1024 * 1024) { setError('Image must be under 5MB'); return; }
    setUploading(true); setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('upload_preset', CLOUDINARY_PRESET);
      const res  = await fetch(CLOUDINARY_URL, { method: 'POST', body: fd });
      const data = await res.json();
      if (data.secure_url) onChange(data.secure_url);
      else setError('Upload failed — try a URL instead');
    } catch {
      setError('Upload failed — check connection');
    } finally { setUploading(false); }
  }

  function onDrop(e) {
    e.preventDefault(); setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) upload(file);
  }

  return (
    <div className="space-y-2">
      {/* Upload rectangle */}
      <div
        onDragOver={e=>{ e.preventDefault(); setDragOver(true); }}
        onDragLeave={()=>setDragOver(false)}
        onDrop={onDrop}
        onClick={()=>!uploading && fileRef.current.click()}
        className={`relative border-2 border-dashed rounded-2xl cursor-pointer transition overflow-hidden
          ${dragOver ? 'border-[#0d7c6e] bg-teal-50' : 'border-gray-300 hover:border-[#0d7c6e] hover:bg-gray-50'}
          ${uploading ? 'pointer-events-none' : ''}`}
        style={{ minHeight: 160 }}
      >
        {value ? (
          /* Preview */
          <div className="relative w-full h-40">
            <img src={value} alt="Product" className="w-full h-full object-cover"/>
            <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 hover:opacity-100 transition">
              <p className="text-white text-xs font-semibold">Click to change</p>
            </div>
            <button
              type="button"
              onClick={e=>{ e.stopPropagation(); onChange(''); }}
              className="absolute top-2 right-2 w-7 h-7 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition z-10"
            >
              <X size={13}/>
            </button>
          </div>
        ) : (
          /* Empty state */
          <div className="flex flex-col items-center justify-center py-10 px-4 text-center gap-3">
            {uploading ? (
              <>
                <Loader2 size={32} className="text-[#0d7c6e] animate-spin"/>
                <p className="text-sm text-[#0d7c6e] font-medium">Uploading…</p>
              </>
            ) : (
              <>
                <div className="w-14 h-14 rounded-2xl bg-teal-50 border-2 border-teal-200 flex items-center justify-center">
                  <ImagePlus size={24} className="text-[#0d7c6e]"/>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-700">Click or drag photo here</p>
                  <p className="text-xs text-gray-400 mt-0.5">JPG, PNG, WEBP · max 5MB</p>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Hidden file input */}
      <input ref={fileRef} type="file" accept="image/*" className="hidden"
        onChange={e=>{ const f=e.target.files[0]; if(f) upload(f); e.target.value=''; }}/>

      {/* OR paste URL */}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-px bg-gray-200"/>
        <span className="text-xs text-gray-400">or paste URL</span>
        <div className="flex-1 h-px bg-gray-200"/>
      </div>
      <input
        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs focus:outline-none focus:border-[#0d7c6e] text-gray-500"
        value={value || ''}
        onChange={e=>onChange(e.target.value)}
        placeholder="https://…/photo.jpg"
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

function ModeToggle({ mode, onChange }) {
  return (
    <div className="flex items-center bg-white/15 rounded-xl p-1 gap-1">
      <button onClick={() => onChange('workspace')}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition
          ${mode === 'workspace' ? 'bg-white text-[#0d7c6e]' : 'text-white/80 hover:text-white'}`}>
        <Wrench size={12} /> Workspace
      </button>
      <button onClick={() => onChange('storefront')}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition
          ${mode === 'storefront' ? 'bg-white text-[#c9a84c]' : 'text-white/80 hover:text-white'}`}>
        <Store size={12} /> Storefront
      </button>
    </div>
  );
}

const inp = 'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-[#0d7c6e] bg-white';
const EMPTY_P = { name:'', description:'', category:'', price:'', stock_quantity:'',
  status:'in_stock', completion_days:'', photo_url:'',
  hire_purchase_enabled:false, deposit_amount:'', installment_amount:'', installment_months:'3', installment_note:'' };

/* ── Product Form ─────────────────────────────────────────── */
function ProductForm({ initial, onSave, onCancel, saving }) {
  const [form, setForm] = useState(initial ? {
    ...EMPTY_P, ...initial,
    hire_purchase_enabled: !!initial.hire_purchase_enabled,
  } : EMPTY_P);
  const set = (k,v) => setForm(f => ({...f,[k]:v}));

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-gray-900">{initial?.id ? 'Edit Product' : 'New Product'}</h3>
        <button onClick={onCancel} className="text-gray-400 hover:text-gray-600"><X size={18}/></button>
      </div>

      {/* Photo */}
      <Field label="Product Photo">
        <PhotoUpload value={form.photo_url} onChange={v => set('photo_url', v)} />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Product Name" required><input className={inp} value={form.name} onChange={e=>set('name',e.target.value)} placeholder="e.g. Oak Dining Table" /></Field>
        <Field label="Category"><input className={inp} value={form.category} onChange={e=>set('category',e.target.value)} placeholder="e.g. Furniture" /></Field>
      </div>
      <Field label="Description"><textarea className={inp} rows={2} value={form.description} onChange={e=>set('description',e.target.value)} placeholder="Materials, size, finish…" /></Field>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Field label="Cash Price (KES)" required><input type="number" className={inp} value={form.price} onChange={e=>set('price',e.target.value)} /></Field>
        <Field label="Stock Qty"><input type="number" className={inp} value={form.stock_quantity} onChange={e=>set('stock_quantity',e.target.value)} placeholder="0" /></Field>
        <Field label="Status">
          <select className={inp} value={form.status} onChange={e=>set('status',e.target.value)}>
            {Object.entries(PRODUCT_STATUSES).map(([v,{label}])=><option key={v} value={v}>{label}</option>)}
          </select>
        </Field>
        <Field label="Days to Complete"><input type="number" className={inp} value={form.completion_days} onChange={e=>set('completion_days',e.target.value)} placeholder="0 = ready" /></Field>
      </div>

      {/* HP toggle */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
        <label className="flex items-center gap-3 cursor-pointer select-none">
          <div onClick={()=>set('hire_purchase_enabled',!form.hire_purchase_enabled)}
            className={`w-10 h-6 rounded-full flex items-center px-0.5 transition ${form.hire_purchase_enabled?'bg-[#c9a84c]':'bg-gray-300'}`}>
            <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${form.hire_purchase_enabled?'translate-x-4':'translate-x-0'}`}/>
          </div>
          <div><p className="text-sm font-semibold text-gray-800">Hire Purchase</p><p className="text-xs text-gray-400">Deposit + monthly installments</p></div>
        </label>
        {form.hire_purchase_enabled && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Deposit (KES)"><input type="number" className={inp} value={form.deposit_amount} onChange={e=>set('deposit_amount',e.target.value)} /></Field>
            <Field label="Monthly (KES)"><input type="number" className={inp} value={form.installment_amount} onChange={e=>set('installment_amount',e.target.value)} /></Field>
            <Field label="Months"><input type="number" className={inp} value={form.installment_months} onChange={e=>set('installment_months',e.target.value)} /></Field>
            <Field label="Note"><input className={inp} value={form.installment_note} onChange={e=>set('installment_note',e.target.value)} placeholder="e.g. Pay on 1st" /></Field>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <button onClick={()=>onSave(form)} disabled={saving||!form.name||!form.price}
          className="flex-1 py-3 bg-[#0d7c6e] text-white text-sm font-semibold rounded-xl hover:bg-[#0a6b5e] transition disabled:opacity-50">
          {saving ? 'Saving…' : initial?.id ? 'Save Changes' : 'Add Product'}
        </button>
        <button onClick={onCancel} className="px-5 py-3 bg-gray-100 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-200 transition">Cancel</button>
      </div>
    </div>
  );
}

/* ── Product Card (fundi view) ─────────────────────────────── */
function FundiProductCard({ product, onEdit, onDelete }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden flex flex-col group">
      <div className="relative h-40 bg-gray-100 flex items-center justify-center overflow-hidden">
        {product.photo_url
          ? <img src={product.photo_url} alt={product.name} className="w-full h-full object-cover"/>
          : <Package size={32} className="text-gray-300"/>}
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition">
          <button onClick={()=>onEdit(product)} className="w-7 h-7 rounded-lg bg-white shadow flex items-center justify-center text-gray-500 hover:text-[#0d7c6e]"><Edit2 size={13}/></button>
          <button onClick={()=>onDelete(product.id)} className="w-7 h-7 rounded-lg bg-white shadow flex items-center justify-center text-gray-500 hover:text-red-500"><Trash2 size={13}/></button>
        </div>
        {product.hire_purchase_enabled ? <span className="absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 bg-[#c9a84c] text-white rounded-full">HP</span> : null}
      </div>
      <div className="p-3 flex flex-col flex-1">
        <p className="font-bold text-gray-900 text-sm truncate">{product.name}</p>
        {product.category && <p className="text-xs text-gray-400 mb-1">{product.category}</p>}
        <StatusBadge status={product.status||'in_stock'} type="product" />
        <div className="mt-2 grid grid-cols-3 gap-1 text-center">
          <div className="bg-gray-50 rounded-lg py-1.5"><p className="text-xs text-gray-400">Stock</p><p className="text-sm font-bold text-gray-700">{product.stock_quantity||0}</p></div>
          <div className="bg-blue-50 rounded-lg py-1.5"><p className="text-xs text-blue-400">Orders</p><p className="text-sm font-bold text-blue-600">{product.active_orders||0}</p></div>
          <div className="bg-green-50 rounded-lg py-1.5"><p className="text-xs text-green-400">Done</p><p className="text-sm font-bold text-green-600">{product.completed_orders||0}</p></div>
        </div>
        <p className="text-sm font-bold text-[#0d7c6e] mt-2">KES {Number(product.price).toLocaleString()}</p>
        {product.completion_days > 0 && <p className="text-xs text-gray-400 mt-0.5">⏱ {product.completion_days} days to complete</p>}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════ */
export default function FundiDashboard() {
  const [data,            setData]           = useState(null);
  const [mode,            setMode]           = useState('workspace');
  const [activeTab,       setActiveTab]      = useState('overview');
  const [sidebarOpen,     setSidebarOpen]    = useState(false);
  const [costItems,       setCostItems]      = useState([]);
  const [profitMargin,    setProfitMargin]   = useState(30);
  const [clients,         setClients]        = useState([]);
  const [products,        setProducts]       = useState([]);
  const [orders,          setOrders]         = useState([]);
  const [loadingProds,    setLoadingProds]   = useState(false);
  const [loadingOrders,   setLoadingOrders]  = useState(false);
  const [showCostForm,    setShowCostForm]   = useState(false);
  const [showClientForm,  setShowClientForm] = useState(false);
  const [showProductForm, setShowProductForm]= useState(false);
  const [editingProduct,  setEditingProduct] = useState(null);
  const [savingProduct,   setSavingProduct]  = useState(false);
  const [copied,          setCopied]         = useState(false);
  const [orderFilter,     setOrderFilter]    = useState('all');
  const [costForm,  setCostForm]  = useState({ description:'', quantity:1, unit_price:0, type:'material' });
  const [clientForm,setClientForm]= useState({ name:'', phone:'', email:'' });
  const nav = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return nav('/login');
    fetch(`${API}/fundi/dashboard`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json()).then(setData).catch(() => nav('/login'));
  }, [nav]);

  const fetchProducts = () => {
    const token = localStorage.getItem('token');
    setLoadingProds(true);
    fetch(`${API}/fundi/products`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r=>r.json()).then(d=>setProducts(d.products||[])).catch(console.error).finally(()=>setLoadingProds(false));
  };
  const fetchOrders = () => {
    const token = localStorage.getItem('token');
    setLoadingOrders(true);
    fetch(`${API}/fundi/orders`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r=>r.json()).then(d=>setOrders(d.orders||[])).catch(console.error).finally(()=>setLoadingOrders(false));
  };

  useEffect(() => {
    if (mode === 'storefront') { fetchProducts(); fetchOrders(); }
  }, [mode]);

  function logout() { localStorage.clear(); nav('/login'); }

  async function saveProduct(form) {
    setSavingProduct(true);
    const token = localStorage.getItem('token');
    try {
      const url    = editingProduct?.id ? `${API}/fundi/products/${editingProduct.id}` : `${API}/fundi/products`;
      const method = editingProduct?.id ? 'PUT' : 'POST';
      await fetch(url, { method, headers: { 'Content-Type':'application/json', Authorization:`Bearer ${token}` }, body: JSON.stringify(form) });
      fetchProducts();
      setShowProductForm(false); setEditingProduct(null);
    } finally { setSavingProduct(false); }
  }
  async function deleteProduct(id) {
    if (!confirm('Delete this product?')) return;
    const token = localStorage.getItem('token');
    await fetch(`${API}/fundi/products/${id}`, { method:'DELETE', headers:{ Authorization:`Bearer ${token}` } });
    setProducts(products.filter(p=>p.id!==id));
  }
  async function updateOrderStatus(orderId, status) {
    const token = localStorage.getItem('token');
    await fetch(`${API}/fundi/orders/${orderId}/status`, {
      method:'PATCH', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
    fetchOrders(); fetchProducts();
  }

  function addCostItem() {
    if (!costForm.description || costForm.unit_price <= 0) return;
    setCostItems([...costItems, { id:Date.now(), ...costForm, total:costForm.quantity*costForm.unit_price }]);
    setCostForm({ description:'', quantity:1, unit_price:0, type:'material' }); setShowCostForm(false);
  }
  function addClient() {
    if (!clientForm.name || !clientForm.phone) return;
    setClients([...clients, { id:Date.now(), ...clientForm }]);
    setClientForm({ name:'', phone:'', email:'' }); setShowClientForm(false);
  }
  function copyLink(url) {
    navigator.clipboard.writeText(url).then(()=>{ setCopied(true); setTimeout(()=>setCopied(false),2000); });
  }

  if (!data) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-[#0d7c6e] border-t-transparent rounded-full animate-spin mx-auto mb-4"/>
        <p className="text-gray-400 text-sm">Loading…</p>
      </div>
    </div>
  );

  const stats    = data.stats    || {};
  const business = data.business || {};
  const totalCost    = costItems.reduce((s,i)=>s+i.total,0);
  const profitAmount = (totalCost*profitMargin)/100;
  const finalPrice   = totalCost+profitAmount;
  const storeUrl     = `${window.location.origin}/store/${business.storefront_slug}`;
  const pendingOrders = orders.filter(o=>o.status==='pending').length;

  const workspaceNav = [
    { id:'overview',   icon:LayoutDashboard, label:'Home'       },
    { id:'calculator', icon:Calculator,      label:'Calculator' },
    { id:'jobs',       icon:Briefcase,       label:'Jobs'       },
    { id:'expenses',   icon:Receipt,         label:'Expenses'   },
    { id:'services',   icon:Tag,             label:'Services'   },
    { id:'clients',    icon:Users,           label:'Clients'    },
    { id:'financials', icon:BarChart2,       label:'Reports'    },
    { id:'billing',    icon:CreditCard,      label:'Billing'    },
    { id:'settings',   icon:Settings,        label:'Settings'   },
  ];
  const storefrontNav = [
    { id:'store-home',     icon:Store,       label:'Store'    },
    { id:'store-products', icon:Package,     label:'Products' },
    { id:'store-orders',   icon:ShoppingBag, label:'Orders', badge:pendingOrders },
  ];
  const currentNav = mode === 'workspace' ? workspaceNav : storefrontNav;

  const filteredOrders = orderFilter === 'all' ? orders : orders.filter(o=>o.status===orderFilter);

  /* ── Storefront Panel ─────────────────────────────────────── */
  const StorefrontView = () => (<>
    {activeTab === 'store-home' && (
      <div className="space-y-5">
        <div className="bg-[#0d7c6e] rounded-2xl text-white p-6 flex items-start gap-4 justify-between">
          <div>
            <h2 className="text-xl font-bold">{business.business_name}</h2>
            <p className="text-teal-100 text-sm capitalize mt-1">{business.category} · {business.location}</p>
            <div className="flex gap-0.5 mt-2">{[1,2,3,4,5].map(s=><Star key={s} size={12} className="fill-amber-300 text-amber-300"/>)}</div>
          </div>
          <div className="shrink-0 flex flex-col items-center gap-1">
            <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center text-2xl font-bold">
              {(business.business_name||'F').charAt(0).toUpperCase()}
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs font-semibold text-gray-700 mb-2">Share your store</p>
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
            <span className="text-xs text-gray-500 truncate flex-1 font-mono">{storeUrl}</span>
            <button onClick={()=>copyLink(storeUrl)} className="text-[#0d7c6e] shrink-0">
              {copied ? <CheckCheck size={14}/> : <Copy size={14}/>}
            </button>
          </div>
          <a href={storeUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-[#0d7c6e] font-semibold mt-2 hover:underline">
            <ExternalLink size={12}/> Open store
          </a>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center"><p className="text-2xl font-bold text-[#0d7c6e]">{products.length}</p><p className="text-xs text-gray-400 mt-1">Products</p></div>
          <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 text-center"><p className="text-2xl font-bold text-amber-600">{orders.filter(o=>o.status==='pending').length}</p><p className="text-xs text-amber-500 mt-1">Pending</p></div>
          <div className="bg-green-50 rounded-xl border border-green-200 p-4 text-center"><p className="text-2xl font-bold text-green-600">{orders.filter(o=>o.status==='done').length}</p><p className="text-xs text-green-500 mt-1">Completed</p></div>
        </div>
        {pendingOrders > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-2"><AlertCircle size={18} className="text-amber-500"/><p className="text-sm font-semibold text-amber-700">{pendingOrders} new order{pendingOrders>1?'s':''} waiting</p></div>
            <button onClick={()=>setActiveTab('store-orders')} className="text-xs text-amber-700 font-bold hover:underline">View →</button>
          </div>
        )}
      </div>
    )}

    {activeTab === 'store-products' && (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Products ({products.length})</h2>
          {!showProductForm && (
            <button onClick={()=>{ setEditingProduct(null); setShowProductForm(true); }}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#0d7c6e] text-white text-sm font-semibold rounded-xl hover:bg-[#0a6b5e] transition">
              <Plus size={14}/> Add
            </button>
          )}
        </div>
        {showProductForm && <ProductForm initial={editingProduct} onSave={saveProduct} onCancel={()=>{ setShowProductForm(false); setEditingProduct(null); }} saving={savingProduct}/>}
        {loadingProds ? <div className="py-12 flex justify-center"><div className="w-8 h-8 border-4 border-[#0d7c6e] border-t-transparent rounded-full animate-spin"/></div>
          : products.length === 0 && !showProductForm ? (
            <div className="bg-white rounded-2xl border border-dashed border-gray-300 py-16 text-center">
              <Package size={32} className="text-gray-300 mx-auto mb-3"/>
              <p className="text-sm text-gray-400">No products yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {products.map(p=><FundiProductCard key={p.id} product={p}
                onEdit={p=>{setEditingProduct(p);setShowProductForm(true);}}
                onDelete={deleteProduct}/>)}
            </div>
          )}
      </div>
    )}

    {activeTab === 'store-orders' && (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Orders ({orders.length})</h2>
          <button onClick={fetchOrders} className="text-gray-400 hover:text-gray-600"><RefreshCw size={16}/></button>
        </div>
        {/* Filter tabs */}
        <div className="flex gap-1 flex-wrap">
          {['all','pending','in_progress','done','cancelled'].map(f=>(
            <button key={f} onClick={()=>setOrderFilter(f)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-full transition capitalize
                ${orderFilter===f ? 'bg-[#0d7c6e] text-white' : 'bg-white border border-gray-200 text-gray-500 hover:border-[#0d7c6e]'}`}>
              {f==='all'?'All':f.replace('_',' ')}
              {f!=='all' && <span className="ml-1 opacity-70">({orders.filter(o=>o.status===f).length})</span>}
            </button>
          ))}
        </div>

        {loadingOrders ? <div className="py-12 flex justify-center"><div className="w-8 h-8 border-4 border-[#0d7c6e] border-t-transparent rounded-full animate-spin"/></div>
          : filteredOrders.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-gray-300 py-16 text-center">
              <ShoppingBag size={32} className="text-gray-300 mx-auto mb-3"/>
              <p className="text-sm text-gray-400">No {orderFilter === 'all' ? '' : orderFilter} orders</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map(order=>{
                const s = ORDER_STATUSES[order.status] || ORDER_STATUSES.pending;
                return (
                  <div key={order.id} className="bg-white rounded-2xl border border-gray-200 p-4">
                    <div className="flex items-start gap-3">
                      {order.photo_url
                        ? <img src={order.photo_url} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0"/>
                        : <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center shrink-0"><Package size={18} className="text-gray-400"/></div>
                      }
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-bold text-gray-900 text-sm truncate">{order.product_name}</p>
                            <p className="text-xs text-gray-500 mt-0.5">{order.buyer_name} · {order.buyer_phone}</p>
                          </div>
                          <StatusBadge status={order.status} type="order"/>
                        </div>
                        <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
                          <span>Qty: <b className="text-gray-700">{order.quantity}</b></span>
                          <span>KES <b className="text-gray-700">{Number(order.total_amount).toLocaleString()}</b></span>
                          <span className="capitalize">{order.payment_type==='hire_purchase'?'💳 HP':'💵 Cash'}</span>
                          {order.expected_date && <span>📅 Due: <b className="text-gray-700">{new Date(order.expected_date).toLocaleDateString('en-KE',{day:'numeric',month:'short'})}</b></span>}
                          {order.completion_days > 0 && order.status !== 'done' && <span>⏱ {order.completion_days}d build time</span>}
                        </div>
                        {order.note && <p className="text-xs text-gray-400 mt-1 italic">"{order.note}"</p>}
                      </div>
                    </div>
                    {/* Status action buttons */}
                    {order.status !== 'done' && order.status !== 'cancelled' && (
                      <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
                        {order.status === 'pending' && (
                          <button onClick={()=>updateOrderStatus(order.id,'in_progress')}
                            className="flex-1 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition">
                            Start Working
                          </button>
                        )}
                        {order.status === 'in_progress' && (
                          <button onClick={()=>updateOrderStatus(order.id,'done')}
                            className="flex-1 py-2 bg-green-600 text-white text-xs font-semibold rounded-lg hover:bg-green-700 transition">
                            Mark Done ✓
                          </button>
                        )}
                        <button onClick={()=>updateOrderStatus(order.id,'cancelled')}
                          className="px-4 py-2 bg-gray-100 text-gray-600 text-xs font-semibold rounded-lg hover:bg-gray-200 transition">
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
      </div>
    )}
  </>);

  /* ── Workspace Panel ─────────────────────────────────────── */
  const WorkspaceView = () => (<>
    {activeTab === 'overview' && (
      <div className="space-y-4">
        {/* Free tier limit banner */}
        {(data.business?.plan === 'free' || !data.business?.plan) && (() => {
          const used = data.business?.plan_jobs_used || 0;
          if (used >= 3) return (
            <div key="limit" className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-4 flex items-start gap-3">
              <span className="text-2xl shrink-0">⚠️</span>
              <div className="flex-1">
                <p className="font-black text-amber-800">You've used all 3 free jobs this month</p>
                <p className="text-sm text-amber-700 mt-0.5">Upgrade to Pro (KES 500/mo) for unlimited jobs + business statement.</p>
              </div>
              <button onClick={()=>setActiveTab('billing')} className="shrink-0 px-4 py-2 bg-amber-500 text-white font-black rounded-xl text-sm hover:bg-amber-600 transition">Upgrade</button>
            </div>
          );
          if (used === 2) return (
            <div key="warn" className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-center gap-3">
              <span className="text-lg shrink-0">💡</span>
              <p className="text-sm text-blue-700 flex-1">You have <b>1 free job left</b> this month. <button onClick={()=>setActiveTab('billing')} className="underline font-bold">Upgrade to Pro</button> for unlimited.</p>
            </div>
          );
          return null;
        })()}
        <div className="grid grid-cols-2 gap-3">
          <KpiCard label="Total Sales" value={`KES ${(stats.total_sales||0).toLocaleString()}`} accent/>
          <KpiCard label="Net Profit"  value={`KES ${(stats.profit||0).toLocaleString()}`}/>
          <KpiCard label="Active Jobs" value={stats.active_jobs||0}/>
          <KpiCard label="This Month"  value={`KES ${(stats.monthly_sales||0).toLocaleString()}`}/>
        </div>
      </div>
    )}
    {activeTab === 'calculator' && (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Cost Calculator</h2>
          {!showCostForm && <button onClick={()=>setShowCostForm(true)} className="flex items-center gap-1.5 px-4 py-2 bg-[#0d7c6e] text-white text-sm font-semibold rounded-xl hover:bg-[#0a6b5e] transition"><Plus size={14}/>Add Item</button>}
        </div>
        {showCostForm && (
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <Field label="Type"><select className={inp} value={costForm.type} onChange={e=>setCostForm({...costForm,type:e.target.value})}><option value="material">Material</option><option value="labour">Labour</option><option value="transport">Transport</option></select></Field>
            <Field label="Description"><input className={inp} value={costForm.description} onChange={e=>setCostForm({...costForm,description:e.target.value})} placeholder="e.g. Timber, Paint…"/></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Quantity"><input type="number" className={inp} value={costForm.quantity} onChange={e=>setCostForm({...costForm,quantity:parseFloat(e.target.value)||0})}/></Field>
              <Field label="Unit Price (KES)"><input type="number" className={inp} value={costForm.unit_price} onChange={e=>setCostForm({...costForm,unit_price:parseFloat(e.target.value)||0})}/></Field>
            </div>
            <div className="bg-teal-50 border border-teal-200 rounded-lg px-4 py-3 flex justify-between">
              <span className="text-sm text-teal-700 font-medium">Line Total</span>
              <span className="font-bold text-teal-700">KES {(costForm.quantity*costForm.unit_price).toLocaleString()}</span>
            </div>
            <div className="flex gap-2">
              <button onClick={addCostItem} className="flex-1 py-2.5 bg-[#0d7c6e] text-white text-sm font-semibold rounded-lg hover:bg-[#0a6b5e] transition">Add</button>
              <button onClick={()=>setShowCostForm(false)} className="flex-1 py-2.5 bg-gray-100 text-gray-700 text-sm font-semibold rounded-lg transition">Cancel</button>
            </div>
          </div>
        )}
        {costItems.length > 0 && (<>
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="bg-gray-50 text-xs text-gray-400 uppercase">
                  <th className="text-left px-4 py-3">Type</th><th className="text-left px-4 py-3">Desc</th>
                  <th className="text-right px-4 py-3">Qty</th><th className="text-right px-4 py-3">Unit</th>
                  <th className="text-right px-4 py-3">Total</th><th className="px-4 py-3"/>
                </tr></thead>
                <tbody className="divide-y divide-gray-100">
                  {costItems.map(item=>(
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 capitalize text-gray-500">{item.type}</td>
                      <td className="px-4 py-3 font-medium">{item.description}</td>
                      <td className="px-4 py-3 text-right">{item.quantity}</td>
                      <td className="px-4 py-3 text-right">{item.unit_price.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right font-semibold">KES {item.total.toLocaleString()}</td>
                      <td className="px-4 py-3 text-center"><button onClick={()=>setCostItems(costItems.filter(i=>i.id!==item.id))} className="text-red-400 hover:text-red-600"><Trash2 size={14}/></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <div className="flex justify-between text-sm"><span className="text-gray-500">Total Costs</span><span className="font-bold">KES {totalCost.toLocaleString()}</span></div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500 shrink-0">Profit Margin (%)</span>
              <input type="number" value={profitMargin} onChange={e=>setProfitMargin(parseFloat(e.target.value)||0)} className="w-20 px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-[#0d7c6e]"/>
              <span className="text-sm font-semibold text-green-600 ml-auto">+KES {profitAmount.toLocaleString()}</span>
            </div>
            <div className="border-t pt-4 flex justify-between items-center">
              <span className="font-semibold">Charge Customer</span>
              <span className="text-2xl font-bold text-[#0d7c6e]">KES {finalPrice.toLocaleString()}</span>
            </div>
          </div>
        </>)}
        {costItems.length===0&&!showCostForm&&<div className="bg-white rounded-xl border border-dashed border-gray-300 py-16 text-center"><Calculator size={32} className="text-gray-300 mx-auto mb-3"/><p className="text-sm text-gray-400">Add cost items to calculate your job price</p></div>}
      </div>
    )}
    {activeTab === 'jobs'       && <Jobs />}
    {activeTab === 'expenses'   && <Expenses />}
    {activeTab === 'services'   && <Services />}
    {activeTab === 'financials' && <Reports />}
    {activeTab === 'billing'    && <Billing />}
    {activeTab === 'settings'   && <FundiSettings />}
    {activeTab === 'clients' && (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Clients</h2>
          <button onClick={()=>setShowClientForm(!showClientForm)} className="flex items-center gap-1.5 px-4 py-2 bg-[#0d7c6e] text-white text-sm font-semibold rounded-xl hover:bg-[#0a6b5e] transition"><Plus size={14}/>Add</button>
        </div>
        {showClientForm && (
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <Field label="Full Name"><input className={inp} value={clientForm.name} onChange={e=>setClientForm({...clientForm,name:e.target.value})} placeholder="Jane Muthoni"/></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Phone"><input className={inp} value={clientForm.phone} onChange={e=>setClientForm({...clientForm,phone:e.target.value})} placeholder="+254…"/></Field>
              <Field label="Email"><input type="email" className={inp} value={clientForm.email} onChange={e=>setClientForm({...clientForm,email:e.target.value})} placeholder="jane@…"/></Field>
            </div>
            <div className="flex gap-2">
              <button onClick={addClient} className="flex-1 py-2.5 bg-[#0d7c6e] text-white text-sm font-semibold rounded-lg transition">Save</button>
              <button onClick={()=>setShowClientForm(false)} className="flex-1 py-2.5 bg-gray-100 text-gray-700 text-sm font-semibold rounded-lg transition">Cancel</button>
            </div>
          </div>
        )}
        {clients.length===0&&!showClientForm&&<div className="bg-white rounded-xl border border-dashed border-gray-300 py-16 text-center"><Users size={32} className="text-gray-300 mx-auto mb-3"/><p className="text-sm text-gray-400">No clients yet</p></div>}
        <div className="space-y-2">
          {clients.map(c=>(
            <div key={c.id} className="bg-white rounded-xl border border-gray-200 px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-teal-100 flex items-center justify-center text-sm font-bold text-teal-700">{c.name.charAt(0).toUpperCase()}</div>
                <div><p className="text-sm font-semibold">{c.name}</p><p className="text-xs text-gray-400">{c.phone}{c.email&&` · ${c.email}`}</p></div>
              </div>
              <button onClick={()=>setClients(clients.filter(x=>x.id!==c.id))} className="text-red-400 hover:text-red-600"><Trash2 size={15}/></button>
            </div>
          ))}
        </div>
      </div>
    )}
    {/* jobs/expenses/reports/settings handled above */}
  </>);

  /* ── Render ── */
  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-56 bg-[#0e1a18] text-white shrink-0 fixed top-0 left-0 h-full z-40">
        <div className="px-4 py-5 border-b border-white/10">
          <LogoFull light />
          <p className="text-xs text-gray-400 mt-2 truncate">{business.business_name}</p>
        </div>
        <div className="px-3 py-3 border-b border-white/10">
          <div className="flex rounded-xl overflow-hidden border border-white/10">
            <button onClick={()=>{ setMode('workspace'); setActiveTab('overview'); }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold transition ${mode==='workspace'?'bg-[#0d7c6e] text-white':'text-gray-400 hover:text-white'}`}>
              <Wrench size={12}/> Work
            </button>
            <button onClick={()=>{ setMode('storefront'); setActiveTab('store-home'); }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold transition ${mode==='storefront'?'bg-[#c9a84c] text-white':'text-gray-400 hover:text-white'}`}>
              <Store size={12}/> Store
              {pendingOrders > 0 && <span className="ml-1 bg-red-500 text-white text-[9px] font-bold px-1 rounded-full">{pendingOrders}</span>}
            </button>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {currentNav.map(n=><SideBtn key={n.id} icon={n.icon} label={n.label} active={activeTab===n.id} onClick={()=>setActiveTab(n.id)} badge={n.badge||0}/>)}
        </nav>
        <div className="p-3 border-t border-white/10">
          <SideBtn icon={LogOut} label="Logout" active={false} onClick={logout} badge={0}/>
        </div>
      </aside>

      <div className="flex-1 md:ml-56 flex flex-col">
        {/* Mobile top bar */}
        <header className={`md:hidden text-white h-14 flex items-center px-4 sticky top-0 z-30 shadow gap-3 ${mode==='storefront'?'bg-[#c9a84c]':'bg-[#0d7c6e]'}`}>
          {/* ☰ Hamburger */}
          <button onClick={()=>setSidebarOpen(true)} className="p-1.5 hover:bg-white/10 rounded-lg shrink-0">
            <Menu size={22}/>
          </button>
          <p className="font-bold flex-1 truncate text-sm">{business.business_name}</p>
          <ModeToggle mode={mode} onChange={m=>{ setMode(m); setActiveTab(m==='workspace'?'overview':'store-home'); setSidebarOpen(false); }}/>
          <div className="relative shrink-0">
            {pendingOrders > 0 && mode==='storefront' && <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">{pendingOrders}</span>}
            <button onClick={logout} className="p-1.5 hover:bg-white/10 rounded-lg"><LogOut size={16}/></button>
          </div>
        </header>

        {/* Mobile slide-out sidebar drawer */}
        {sidebarOpen && (
          <>
            <div className="md:hidden fixed inset-0 bg-black/50 z-40" onClick={()=>setSidebarOpen(false)}/>
            <div className="md:hidden fixed left-0 top-0 h-full w-64 bg-[#0e1a18] text-white z-50 flex flex-col shadow-2xl">
              <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between">
                <LogoFull light/>
                <button onClick={()=>setSidebarOpen(false)} className="p-1.5 hover:bg-white/10 rounded-lg"><X size={18}/></button>
              </div>
              <div className="px-3 py-3 border-b border-white/10">
                <div className="flex rounded-xl overflow-hidden border border-white/10">
                  <button onClick={()=>{ setMode('workspace'); setActiveTab('overview'); setSidebarOpen(false); }}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold transition ${mode==='workspace'?'bg-[#0d7c6e] text-white':'text-gray-400 hover:text-white'}`}>
                    <Wrench size={12}/> Work
                  </button>
                  <button onClick={()=>{ setMode('storefront'); setActiveTab('store-home'); setSidebarOpen(false); }}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold transition ${mode==='storefront'?'bg-[#c9a84c] text-white':'text-gray-400 hover:text-white'}`}>
                    <Store size={12}/> Store
                    {pendingOrders > 0 && <span className="ml-1 bg-red-500 text-white text-[9px] font-bold px-1 rounded-full">{pendingOrders}</span>}
                  </button>
                </div>
              </div>
              <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {currentNav.map(n=>(
                  <SideBtn key={n.id} icon={n.icon} label={n.label} active={activeTab===n.id}
                    onClick={()=>{ setActiveTab(n.id); setSidebarOpen(false); }} badge={n.badge||0}/>
                ))}
              </nav>
              <div className="p-3 border-t border-white/10">
                <SideBtn icon={LogOut} label="Logout" active={false} onClick={logout} badge={0}/>
              </div>
            </div>
          </>
        )}

        <main className="flex-1 px-4 md:px-8 py-6 pb-24 md:pb-8 overflow-y-auto">
          <div className="mb-5">
            <h1 className="text-lg font-bold text-gray-900">{business.business_name}</h1>
            <p className="text-xs text-gray-400 capitalize">{business.category} · {business.location}</p>
          </div>
          {mode === 'workspace' ? <WorkspaceView/> : <StorefrontView/>}
        </main>

        {/* Mobile bottom nav — show 5 key workspace tabs */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around items-center px-2 py-1 z-30">
          {mode === 'workspace'
            ? workspaceNav.slice(0,5).map(n=><NavBtn key={n.id} icon={n.icon} label={n.label} active={activeTab===n.id} onClick={()=>setActiveTab(n.id)} badge={n.badge||0}/>)
            : storefrontNav.map(n=><NavBtn key={n.id} icon={n.icon} label={n.label} active={activeTab===n.id} onClick={()=>setActiveTab(n.id)} badge={n.badge||0}/>)
          }
        </nav>
      </div>
    </div>
  );
}
