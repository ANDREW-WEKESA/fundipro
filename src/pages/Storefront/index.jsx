import { useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Package, Banknote, CreditCard, Phone, Star, X, CheckCircle2, Clock, ShoppingCart, Filter } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || window.location.origin + '/api';

/* ── status display ─────────────────────────────────────────── */
const STATUS = {
  in_stock:    { label:'In Stock',     bg:'bg-green-500',  light:'bg-green-50  border-green-200',  text:'text-green-700'  },
  on_sale:     { label:'On Sale 🔥',   bg:'bg-blue-500',   light:'bg-blue-50   border-blue-200',   text:'text-blue-700'   },
  booked:      { label:'Booked',       bg:'bg-amber-500',  light:'bg-amber-50  border-amber-200',  text:'text-amber-700'  },
  out_of_stock:{ label:'Out of Stock', bg:'bg-gray-400',   light:'bg-gray-50   border-gray-200',   text:'text-gray-500'   },
  sold:        { label:'Sold Out',     bg:'bg-red-500',    light:'bg-red-50    border-red-200',     text:'text-red-600'    },
};

/* ── Order Modal ─────────────────────────────────────────────── */
function OrderModal({ product, slug, onClose, onSuccess }) {
  const [step,    setStep]    = useState(1); // 1=details 2=success
  const [payType, setPayType] = useState('cash');
  const [qty,     setQty]     = useState(1);
  const [form,    setForm]    = useState({ buyer_name:'', buyer_phone:'', buyer_email:'', note:'' });
  const [loading, setLoading] = useState(false);
  const [result,  setResult]  = useState(null);
  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  const hpTotal = product.hire_purchase_enabled
    ? Number(product.deposit_amount) + Number(product.installment_amount) * Number(product.installment_months)
    : 0;
  const total = payType === 'hire_purchase' ? hpTotal : Number(product.price) * qty;

  async function placeOrder() {
    if (!form.buyer_name || !form.buyer_phone) return;
    setLoading(true);
    try {
      const res  = await fetch(`${API}/storefront/${slug}/order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: product.id, quantity: qty, payment_type: payType, ...form }),
      });
      const data = await res.json();
      if (data.success) { setResult(data); setStep(2); }
    } finally { setLoading(false); }
  }

  const canOrder = product.status !== 'out_of_stock' && product.status !== 'sold';
  const inp = 'w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#0d7c6e]';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose}/>
      <div className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between rounded-t-3xl sm:rounded-t-2xl z-10">
          <h2 className="font-bold text-gray-900">{step===1?'Place Order':'Order Placed!'}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition"><X size={16}/></button>
        </div>

        <div className="px-5 py-5">
          {step === 1 && (<>
            {/* Product summary */}
            <div className="flex gap-3 mb-5 p-3 bg-gray-50 rounded-xl">
              {product.photo_url
                ? <img src={product.photo_url} alt={product.name} className="w-16 h-16 rounded-xl object-cover shrink-0"/>
                : <div className="w-16 h-16 rounded-xl bg-gray-200 flex items-center justify-center shrink-0"><Package size={24} className="text-gray-400"/></div>}
              <div>
                <p className="font-bold text-gray-900">{product.name}</p>
                {product.category && <p className="text-xs text-gray-400">{product.category}</p>}
                <p className="text-sm font-bold text-[#0d7c6e] mt-1">KES {Number(product.price).toLocaleString()}</p>
                {product.completion_days > 0 && <p className="text-xs text-amber-600 mt-0.5 flex items-center gap-1"><Clock size={11}/> {product.completion_days} days to complete</p>}
              </div>
            </div>

            {/* Payment type */}
            <div className="mb-4">
              <p className="text-xs font-semibold text-gray-600 mb-2">Payment Method</p>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={()=>setPayType('cash')}
                  className={`flex items-center gap-2 p-3 rounded-xl border-2 transition ${payType==='cash'?'border-[#0d7c6e] bg-teal-50':'border-gray-200 hover:border-gray-300'}`}>
                  <Banknote size={18} className={payType==='cash'?'text-[#0d7c6e]':'text-gray-400'}/>
                  <div className="text-left">
                    <p className={`text-xs font-bold ${payType==='cash'?'text-[#0d7c6e]':'text-gray-700'}`}>Cash</p>
                    <p className="text-xs text-gray-400">KES {Number(product.price).toLocaleString()}</p>
                  </div>
                </button>
                {product.hire_purchase_enabled && (
                  <button onClick={()=>setPayType('hire_purchase')}
                    className={`flex items-center gap-2 p-3 rounded-xl border-2 transition ${payType==='hire_purchase'?'border-[#c9a84c] bg-amber-50':'border-gray-200 hover:border-gray-300'}`}>
                    <CreditCard size={18} className={payType==='hire_purchase'?'text-[#c9a84c]':'text-gray-400'}/>
                    <div className="text-left">
                      <p className={`text-xs font-bold ${payType==='hire_purchase'?'text-[#c9a84c]':'text-gray-700'}`}>Hire Purchase</p>
                      <p className="text-xs text-gray-400">Dep KES {Number(product.deposit_amount).toLocaleString()}</p>
                    </div>
                  </button>
                )}
              </div>
              {payType === 'hire_purchase' && (
                <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs space-y-1 text-gray-600">
                  <div className="flex justify-between"><span>Deposit now</span><b className="text-gray-900">KES {Number(product.deposit_amount).toLocaleString()}</b></div>
                  <div className="flex justify-between"><span>Monthly × {product.installment_months}</span><b className="text-gray-900">KES {Number(product.installment_amount).toLocaleString()}</b></div>
                  <div className="flex justify-between border-t border-amber-200 pt-1 mt-1"><span className="font-semibold">Total HP</span><b className="text-amber-700">KES {hpTotal.toLocaleString()}</b></div>
                  {product.installment_note && <p className="text-amber-600 italic">{product.installment_note}</p>}
                </div>
              )}
            </div>

            {/* Quantity (only for cash + stock items) */}
            {payType === 'cash' && product.stock_quantity > 0 && (
              <div className="mb-4">
                <p className="text-xs font-semibold text-gray-600 mb-2">Quantity</p>
                <div className="flex items-center gap-3">
                  <button onClick={()=>setQty(Math.max(1,qty-1))} className="w-9 h-9 rounded-xl bg-gray-100 font-bold text-gray-700 hover:bg-gray-200 transition">−</button>
                  <span className="text-lg font-bold w-8 text-center">{qty}</span>
                  <button onClick={()=>setQty(Math.min(product.stock_quantity,qty+1))} className="w-9 h-9 rounded-xl bg-gray-100 font-bold text-gray-700 hover:bg-gray-200 transition">+</button>
                  <span className="text-xs text-gray-400 ml-1">{product.stock_quantity} available</span>
                </div>
              </div>
            )}

            {/* Buyer info */}
            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Your Name <span className="text-red-400">*</span></label>
                <input className={inp} value={form.buyer_name} onChange={e=>set('buyer_name',e.target.value)} placeholder="Jane Muthoni"/>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Phone Number <span className="text-red-400">*</span></label>
                <input className={inp} value={form.buyer_phone} onChange={e=>set('buyer_phone',e.target.value)} placeholder="+254 7XX XXX XXX"/>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Email (optional)</label>
                <input type="email" className={inp} value={form.buyer_email} onChange={e=>set('buyer_email',e.target.value)} placeholder="jane@example.com"/>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Note / Special Request</label>
                <textarea className={inp} rows={2} value={form.note} onChange={e=>set('note',e.target.value)} placeholder="Size, colour, delivery…"/>
              </div>
            </div>

            {/* Total & CTA */}
            <div className="bg-gray-50 rounded-xl px-4 py-3 flex justify-between items-center mb-4">
              <span className="text-sm text-gray-500">Total</span>
              <span className="text-lg font-bold text-[#0d7c6e]">KES {total.toLocaleString()}</span>
            </div>
            <button onClick={placeOrder} disabled={loading||!form.buyer_name||!form.buyer_phone||!canOrder}
              className="w-full py-3.5 bg-[#0d7c6e] text-white font-bold rounded-2xl hover:bg-[#0a6b5e] transition disabled:opacity-50 flex items-center justify-center gap-2">
              {loading ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>Placing…</> : <><ShoppingCart size={18}/> Place Order</>}
            </button>
            {!canOrder && <p className="text-center text-xs text-red-500 mt-2">This item is currently {product.status?.replace('_',' ')}</p>}
          </>)}

          {step === 2 && (
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 size={32} className="text-green-600"/>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Order Received!</h3>
              <p className="text-sm text-gray-500 mb-4">The fundi will contact you at <b>{form.buyer_phone}</b></p>
              {result?.expected_date && (
                <div className="bg-teal-50 border border-teal-200 rounded-xl px-4 py-3 mb-4 flex items-center gap-2 justify-center">
                  <Clock size={16} className="text-teal-600"/>
                  <p className="text-sm text-teal-700 font-medium">Expected in <b>{result.expected_date}</b></p>
                </div>
              )}
              <div className="bg-gray-50 rounded-xl px-4 py-3 text-sm text-left space-y-1 mb-5">
                <div className="flex justify-between"><span className="text-gray-500">Product</span><b>{product.name}</b></div>
                <div className="flex justify-between"><span className="text-gray-500">Payment</span><b className="capitalize">{payType.replace('_',' ')}</b></div>
                <div className="flex justify-between"><span className="text-gray-500">Total</span><b className="text-[#0d7c6e]">KES {total.toLocaleString()}</b></div>
                {payType==='hire_purchase'&&<div className="flex justify-between"><span className="text-gray-500">Deposit</span><b>KES {Number(product.deposit_amount).toLocaleString()}</b></div>}
              </div>
              <button onClick={()=>{ onSuccess(); onClose(); }} className="w-full py-3 bg-[#0d7c6e] text-white font-bold rounded-2xl hover:bg-[#0a6b5e] transition">Done</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Product Card (public) ──────────────────────────────────── */
function PublicProductCard({ product, slug, onOrdered }) {
  const [showModal, setShowModal] = useState(false);
  const [showHP,    setShowHP]    = useState(false);
  const st = STATUS[product.status] || STATUS.in_stock;
  const canOrder = product.status !== 'out_of_stock' && product.status !== 'sold';

  return (
    <>
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-lg transition flex flex-col group">
        {/* Photo */}
        <div className="relative overflow-hidden bg-gradient-to-br from-gray-100 to-gray-200" style={{paddingTop:'70%'}}>
          <div className="absolute inset-0 flex items-center justify-center">
            {product.photo_url
              ? <img src={product.photo_url} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-300"/>
              : <Package size={40} className="text-gray-300"/>}
          </div>
          {/* Status badge */}
          <span className={`absolute top-3 left-3 text-xs font-bold px-2.5 py-1 rounded-full text-white ${st.bg}`}>{st.label}</span>
          {/* HP badge */}
          {product.hire_purchase_enabled && <span className="absolute top-3 right-3 text-xs font-bold px-2 py-0.5 bg-[#c9a84c] text-white rounded-full">HP</span>}
          {/* Stock counter */}
          {product.stock_quantity > 0 && product.status !== 'sold' && (
            <span className="absolute bottom-3 right-3 text-xs font-semibold px-2 py-0.5 bg-black/50 text-white rounded-full">{product.stock_quantity} left</span>
          )}
        </div>

        <div className="p-4 flex flex-col flex-1">
          <p className="font-bold text-gray-900 leading-tight">{product.name}</p>
          {product.category && <p className="text-xs text-[#0d7c6e] font-medium mt-0.5">{product.category}</p>}
          {product.description && <p className="text-xs text-gray-500 mt-2 line-clamp-2 flex-1">{product.description}</p>}

          {/* Stats row */}
          {(product.active_orders > 0 || product.completed_orders > 0 || product.completion_days > 0) && (
            <div className="flex gap-2 mt-3 flex-wrap">
              {product.active_orders > 0 && <span className="text-xs bg-amber-50 text-amber-600 border border-amber-200 px-2 py-0.5 rounded-full">{product.active_orders} ordered</span>}
              {product.completed_orders > 0 && <span className="text-xs bg-green-50 text-green-600 border border-green-200 px-2 py-0.5 rounded-full">{product.completed_orders} sold</span>}
              {product.completion_days > 0 && <span className="text-xs bg-gray-50 text-gray-500 border border-gray-200 px-2 py-0.5 rounded-full flex items-center gap-1"><Clock size={9}/>{product.completion_days}d build</span>}
            </div>
          )}

          {/* Cash price */}
          <div className="flex items-baseline gap-1 mt-3">
            <span className="text-xl font-bold text-[#0d7c6e]">KES {Number(product.price).toLocaleString()}</span>
            {product.hire_purchase_enabled && <span className="text-xs text-gray-400 ml-1">or HP</span>}
          </div>

          {/* HP collapse */}
          {product.hire_purchase_enabled && (
            <button onClick={()=>setShowHP(!showHP)} className="mt-1 text-xs text-[#c9a84c] font-semibold flex items-center gap-1 hover:underline">
              <CreditCard size={11}/> Hire Purchase {showHP?'▲':'▼'}
            </button>
          )}
          {showHP && product.hire_purchase_enabled && (
            <div className="mt-2 bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs space-y-1 text-gray-600">
              <div className="flex justify-between"><span>Deposit</span><b>KES {Number(product.deposit_amount).toLocaleString()}</b></div>
              <div className="flex justify-between"><span>Monthly × {product.installment_months}</span><b>KES {Number(product.installment_amount).toLocaleString()}</b></div>
              <div className="flex justify-between border-t border-amber-200 pt-1 mt-1">
                <span className="font-semibold">Total HP</span>
                <b className="text-amber-700">KES {(Number(product.deposit_amount)+Number(product.installment_amount)*Number(product.installment_months)).toLocaleString()}</b>
              </div>
            </div>
          )}

          {/* Order button */}
          <button onClick={()=>canOrder && setShowModal(true)}
            className={`mt-4 w-full py-2.5 text-sm font-bold rounded-xl transition flex items-center justify-center gap-2
              ${canOrder ? 'bg-[#0d7c6e] text-white hover:bg-[#0a6b5e]' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}>
            {canOrder ? <><ShoppingCart size={15}/> Order Now</> : st.label}
          </button>
        </div>
      </div>

      {showModal && (
        <OrderModal product={product} slug={slug} onClose={()=>setShowModal(false)} onSuccess={onOrdered}/>
      )}
    </>
  );
}

/* ══════════════════════════════════════════════════════════════ */
export default function Storefront() {
  const { slug } = useParams();
  const [business, setBusiness] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [refresh,  setRefresh]  = useState(0);

  useEffect(() => {
    fetch(`${API}/storefront/${slug}`)
      .then(r=>r.json())
      .then(d=>{ setBusiness(d.business); setProducts(d.products||[]); })
      .catch(console.error)
      .finally(()=>setLoading(false));
  }, [slug, refresh]);

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-[#0d7c6e] border-t-transparent rounded-full animate-spin"/>
    </div>
  );
  if (!business) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <p className="text-gray-400">Store not found</p>
    </div>
  );

  const categories  = ['all', ...new Set(products.map(p=>p.category).filter(Boolean))];
  const statFilters = ['all','in_stock','on_sale','booked','out_of_stock','sold'];

  let shown = products;
  if (filter !== 'all')       shown = shown.filter(p=>p.category===filter);
  if (statusFilter !== 'all') shown = shown.filter(p=>(p.status||'in_stock')===statusFilter);

  const hpCount = products.filter(p=>p.hire_purchase_enabled).length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-[#0d7c6e] text-white">
        <div className="max-w-5xl mx-auto px-4 py-8">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-3xl font-bold shrink-0">
              {(business.business_name||'F').charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold truncate">{business.business_name}</h1>
              <p className="text-teal-100 capitalize text-sm mt-1">{business.category} · {business.location}</p>
              <p className="text-teal-200 text-xs mt-0.5">by {business.owner_name}</p>
              <div className="flex gap-0.5 mt-2">{[1,2,3,4,5].map(s=><Star key={s} size={12} className="fill-amber-300 text-amber-300"/>)}</div>
            </div>
          </div>
          <div className="flex gap-3 mt-5 flex-wrap">
            <div className="bg-white/10 rounded-xl px-4 py-2 text-center min-w-[72px]"><p className="font-bold text-white">{products.length}</p><p className="text-teal-200 text-xs">Products</p></div>
            <div className="bg-white/10 rounded-xl px-4 py-2 text-center min-w-[72px]"><p className="font-bold text-white">{products.filter(p=>p.status==='in_stock'||p.status==='on_sale').length}</p><p className="text-teal-200 text-xs">Available</p></div>
            {hpCount > 0 && <div className="bg-[#c9a84c]/80 rounded-xl px-4 py-2 text-center min-w-[72px]"><p className="font-bold text-white">{hpCount}</p><p className="text-amber-100 text-xs">HP Available</p></div>}
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Filters */}
        <div className="space-y-3 mb-6">
          {/* Category */}
          {categories.length > 1 && (
            <div className="flex gap-2 flex-wrap">
              {categories.map(c=>(
                <button key={c} onClick={()=>setFilter(c)}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium transition capitalize
                    ${filter===c?'bg-[#0d7c6e] text-white':'bg-white border border-gray-200 text-gray-600 hover:border-[#0d7c6e] hover:text-[#0d7c6e]'}`}>
                  {c==='all'?'All Categories':c}
                </button>
              ))}
            </div>
          )}
          {/* Status */}
          <div className="flex gap-2 flex-wrap">
            {statFilters.filter(f=>f==='all'||products.some(p=>(p.status||'in_stock')===f)).map(f=>(
              <button key={f} onClick={()=>setStatusFilter(f)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition capitalize
                  ${statusFilter===f?'bg-gray-800 text-white':'bg-white border border-gray-200 text-gray-500 hover:border-gray-400'}`}>
                {f==='all'?'All Status':f.replace('_',' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {shown.length === 0 ? (
          <div className="py-24 text-center">
            <Package size={40} className="text-gray-300 mx-auto mb-4"/>
            <p className="text-gray-400">No products match your filter</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            {shown.map(p=><PublicProductCard key={p.id} product={p} slug={slug} onOrdered={()=>setRefresh(r=>r+1)}/>)}
          </div>
        )}
      </div>

      <footer className="border-t border-gray-200 mt-16 py-6 text-center">
        <p className="text-xs text-gray-400">Powered by <span className="font-bold text-[#0d7c6e]">FundiPro</span></p>
      </footer>
    </div>
  );
}
