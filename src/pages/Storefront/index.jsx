import { useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import {
  ShoppingCart, X, Plus, Minus, Trash2, ArrowLeft,
  Package, Banknote, CreditCard, Clock, CheckCircle2,
  Heart, Share2, Star, Search,
  MessageCircle, Link2, Check, ExternalLink,
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || window.location.origin + '/api';

const STATUS = {
  in_stock:     { label: 'In Stock',     color: 'bg-emerald-500' },
  on_sale:      { label: 'On Sale',      color: 'bg-rose-500'    },
  booked:       { label: 'Booked',       color: 'bg-amber-500'   },
  out_of_stock: { label: 'Out of Stock', color: 'bg-gray-400'    },
  sold:         { label: 'Sold Out',     color: 'bg-gray-600'    },
};

/* ── cart ──────────────────────────────────────────────────── */
function useCart() {
  const [items, setItems] = useState([]);
  const add    = (p, qty=1) => setItems(c => {
    const ex = c.find(i=>i.id===p.id);
    return ex ? c.map(i=>i.id===p.id?{...i,qty:i.qty+qty}:i) : [...c,{...p,qty}];
  });
  const remove = id  => setItems(c=>c.filter(i=>i.id!==id));
  const update = (id,qty) => qty<1 ? remove(id) : setItems(c=>c.map(i=>i.id===id?{...i,qty}:i));
  const clear  = ()  => setItems([]);
  const total  = items.reduce((s,i)=>s+Number(i.price||0)*i.qty, 0);
  const count  = items.reduce((s,i)=>s+i.qty, 0);
  return { items, add, remove, update, clear, total, count };
}

/* ── share modal ───────────────────────────────────────────── */
function ShareModal({ url, name, onClose }) {
  const [copied, setCopied] = useState(false);
  const text = `Check out ${name} on FundiPro! ${url}`;

  function copy() {
    navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(()=>setCopied(false), 2500); });
  }

  const shares = [
    {
      label: 'WhatsApp', color: 'bg-green-500',
      icon: <MessageCircle size={18}/>,
      href: `https://wa.me/?text=${encodeURIComponent(text)}`,
    },
    {
      label: 'Facebook', color: 'bg-blue-600',
      icon: <ExternalLink size={18}/>,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    },
    {
      label: 'Twitter/X', color: 'bg-gray-900',
      icon: <ExternalLink size={18}/>,
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`,
    },
  ];

  return (
    <>
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" onClick={onClose}/>
      <div className="fixed inset-x-4 bottom-4 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-96 bg-white rounded-3xl shadow-2xl z-50 p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-black text-gray-900 text-lg">Share this Store</h3>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-gray-100"><X size={18}/></button>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-5">
          {shares.map(s => (
            <a key={s.label} href={s.href} target="_blank" rel="noreferrer"
              className={`${s.color} text-white rounded-2xl p-4 flex flex-col items-center gap-2 hover:opacity-90 transition`}>
              {s.icon}
              <span className="text-xs font-bold">{s.label}</span>
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3">
          <span className="text-xs text-gray-500 truncate flex-1 font-mono">{url}</span>
          <button onClick={copy} className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition
            ${copied ? 'bg-green-100 text-green-700' : 'bg-[#0d7c6e] text-white hover:bg-[#0a6b5e]'}`}>
            {copied ? <><Check size={13}/> Copied!</> : <><Link2 size={13}/> Copy</>}
          </button>
        </div>
      </div>
    </>
  );
}

/* ── product detail modal ──────────────────────────────────── */
function ProductModal({ product, slug, onClose, onAdd }) {
  const [tab,     setTab]     = useState('details');
  const [payType, setPayType] = useState('cash');
  const [qty,     setQty]     = useState(1);
  const [form,    setForm]    = useState({ buyer_name:'', buyer_phone:'', buyer_email:'', note:'' });
  const [loading, setLoading] = useState(false);
  const [done,    setDone]    = useState(null);
  const [liked,   setLiked]   = useState(false);
  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  const st      = STATUS[product.status] || STATUS.in_stock;
  const canBuy  = !['out_of_stock','sold'].includes(product.status);
  const hpTotal = product.hire_purchase_enabled
    ? Number(product.deposit_amount) + Number(product.installment_amount)*Number(product.installment_months) : 0;
  const lineTotal = payType==='hire_purchase' ? hpTotal : Number(product.price)*qty;

  async function order() {
    if (!form.buyer_name || !form.buyer_phone) return;
    setLoading(true);
    try {
      const res  = await fetch(`${API}/storefront/${slug}/order`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id:product.id, quantity:qty, payment_type:payType, ...form }),
      });
      const d = await res.json();
      if (d.success) setDone(d);
    } finally { setLoading(false); }
  }

  const F = 'w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0d7c6e]/30 focus:border-[#0d7c6e] transition';

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={onClose}/>
      <div className="relative bg-white w-full md:max-w-lg md:rounded-3xl rounded-t-3xl shadow-2xl max-h-[94vh] flex flex-col overflow-hidden">

        {done ? (
          <div className="p-8 text-center flex flex-col items-center">
            <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mb-5">
              <CheckCircle2 size={40} className="text-emerald-500"/>
            </div>
            <h2 className="text-2xl font-black text-gray-900 mb-2">Order Confirmed!</h2>
            <p className="text-gray-500 mb-1">The fundi will contact you at</p>
            <p className="text-lg font-bold text-[#0d7c6e] mb-6">{form.buyer_phone}</p>
            {done.expected_date && (
              <div className="bg-teal-50 border border-teal-200 rounded-2xl px-5 py-3 mb-5 flex items-center gap-3">
                <Clock size={18} className="text-teal-600 shrink-0"/>
                <p className="text-teal-700 font-semibold text-sm">Ready in approximately <b>{done.expected_date}</b></p>
              </div>
            )}
            <div className="w-full bg-gray-50 rounded-2xl p-4 text-sm space-y-2 mb-6 text-left">
              <div className="flex justify-between"><span className="text-gray-500">Item</span><b className="text-gray-900">{product.name}</b></div>
              <div className="flex justify-between"><span className="text-gray-500">Payment</span><b className="capitalize">{payType.replace('_',' ')}</b></div>
              <div className="flex justify-between border-t pt-2"><span className="font-semibold">Total</span><b className="text-[#0d7c6e]">KES {lineTotal.toLocaleString()}</b></div>
            </div>
            <button onClick={onClose} className="w-full py-4 bg-[#0d7c6e] text-white font-black rounded-2xl text-base">Done</button>
          </div>
        ) : (
          <>
            {/* Top bar */}
            <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
              <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100 text-gray-500"><X size={20}/></button>
              <h2 className="font-black text-gray-900 flex-1 truncate">{product.name}</h2>
              <button onClick={()=>setLiked(l=>!l)} className={`p-2 rounded-xl transition ${liked?'text-rose-500 bg-rose-50':'text-gray-300 hover:bg-gray-100'}`}>
                <Heart size={20} fill={liked?'currentColor':'none'}/>
              </button>
            </div>

            <div className="overflow-y-auto flex-1">
              {/* Image */}
              <div className="relative bg-gray-100 overflow-hidden" style={{paddingTop:'60%'}}>
                <div className="absolute inset-0 flex items-center justify-center">
                  {product.photo_url
                    ? <img src={product.photo_url} alt={product.name} className="w-full h-full object-cover"/>
                    : <div className="text-center"><Package size={56} className="text-gray-200 mx-auto"/></div>}
                </div>
                <span className={`absolute top-4 left-4 px-3 py-1.5 text-xs font-black text-white rounded-full ${st.color} shadow`}>{st.label}</span>
                {product.hire_purchase_enabled && <span className="absolute top-4 right-4 px-3 py-1.5 text-xs font-black text-white rounded-full bg-[#c9a84c] shadow">HP Available</span>}
              </div>

              {/* Tabs */}
              <div className="flex border-b border-gray-100 px-5 bg-white sticky top-0 z-10">
                {['details','buy'].map(t=>(
                  <button key={t} onClick={()=>setTab(t)}
                    className={`flex-1 py-3.5 text-sm font-black uppercase tracking-wide border-b-2 transition
                      ${tab===t?'border-[#0d7c6e] text-[#0d7c6e]':'border-transparent text-gray-300 hover:text-gray-500'}`}>
                    {t==='buy'?'🛒 Buy Now':'📋 Details'}
                  </button>
                ))}
              </div>

              <div className="px-5 py-5">
                {/* DETAILS */}
                {tab==='details' && (
                  <div className="space-y-5">
                    <div>
                      <h3 className="text-xl font-black text-gray-900">{product.name}</h3>
                      {product.category && <span className="mt-1 inline-block bg-teal-50 text-teal-700 text-xs font-bold px-3 py-1 rounded-full">{product.category}</span>}
                    </div>

                    {/* Pricing */}
                    <div className="rounded-2xl overflow-hidden border border-gray-200">
                      <div className="bg-[#0d7c6e] px-5 py-4 flex items-center justify-between">
                        <div className="flex items-center gap-2"><Banknote size={16} className="text-teal-200"/><span className="text-teal-100 text-sm font-semibold">Cash Price</span></div>
                        <span className="text-white text-2xl font-black">KES {Number(product.price).toLocaleString()}</span>
                      </div>
                      {product.hire_purchase_enabled && (
                        <div className="bg-amber-50 px-5 py-4">
                          <div className="flex items-center gap-2 mb-3"><CreditCard size={15} className="text-amber-600"/><span className="text-amber-700 text-sm font-bold">Hire Purchase Option</span></div>
                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="bg-white rounded-xl p-3 border border-amber-100">
                              <p className="font-black text-amber-700">KES {Number(product.deposit_amount).toLocaleString()}</p>
                              <p className="text-[10px] text-gray-400 mt-0.5">Deposit</p>
                            </div>
                            <div className="bg-white rounded-xl p-3 border border-amber-100">
                              <p className="font-black text-amber-700">KES {Number(product.installment_amount).toLocaleString()}</p>
                              <p className="text-[10px] text-gray-400 mt-0.5">Per Month</p>
                            </div>
                            <div className="bg-white rounded-xl p-3 border border-amber-100">
                              <p className="font-black text-amber-700">{product.installment_months} mo</p>
                              <p className="text-[10px] text-gray-400 mt-0.5">Duration</p>
                            </div>
                          </div>
                          {product.installment_note && <p className="text-xs text-amber-600 italic mt-2">{product.installment_note}</p>}
                        </div>
                      )}
                    </div>

                    {product.description && (
                      <div>
                        <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Description</p>
                        <p className="text-gray-600 leading-relaxed text-sm">{product.description}</p>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-gray-50 rounded-2xl p-4 text-center border border-gray-100">
                        <p className="text-2xl font-black text-gray-800">{product.stock_quantity||0}</p>
                        <p className="text-[10px] text-gray-400 mt-1 font-bold uppercase">In Stock</p>
                      </div>
                      <div className="bg-amber-50 rounded-2xl p-4 text-center border border-amber-100">
                        <p className="text-2xl font-black text-amber-600">{product.active_orders||0}</p>
                        <p className="text-[10px] text-amber-400 mt-1 font-bold uppercase">Ordered</p>
                      </div>
                      <div className="bg-emerald-50 rounded-2xl p-4 text-center border border-emerald-100">
                        <p className="text-2xl font-black text-emerald-600">{product.completed_orders||0}</p>
                        <p className="text-[10px] text-emerald-400 mt-1 font-bold uppercase">Sold</p>
                      </div>
                    </div>

                    {product.completion_days > 0 && (
                      <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3">
                        <Clock size={18} className="text-amber-500 shrink-0"/>
                        <p className="text-amber-700 text-sm font-semibold">Built in approximately <b>{product.completion_days} days</b></p>
                      </div>
                    )}

                    {canBuy && (
                      <div className="grid grid-cols-2 gap-3 pt-2">
                        <button onClick={()=>{ onAdd(product,1); onClose(); }}
                          className="py-4 border-2 border-[#0d7c6e] text-[#0d7c6e] font-black rounded-2xl hover:bg-teal-50 transition flex items-center justify-center gap-2 text-sm">
                          <ShoppingCart size={17}/> Add to Cart
                        </button>
                        <button onClick={()=>setTab('buy')}
                          className="py-4 bg-[#0d7c6e] text-white font-black rounded-2xl hover:bg-[#0a6b5e] transition text-sm">
                          Buy Now →
                        </button>
                      </div>
                    )}
                    {!canBuy && <div className="py-4 bg-gray-100 text-gray-400 font-black rounded-2xl text-center text-sm">{st.label}</div>}
                  </div>
                )}

                {/* BUY */}
                {tab==='buy' && (
                  <div className="space-y-5">
                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Payment Method</p>
                    <div className={`grid gap-3 ${product.hire_purchase_enabled?'grid-cols-2':'grid-cols-1'}`}>
                      <button onClick={()=>setPayType('cash')}
                        className={`p-4 rounded-2xl border-2 transition text-left ${payType==='cash'?'border-[#0d7c6e] bg-teal-50':'border-gray-200'}`}>
                        <Banknote size={20} className={payType==='cash'?'text-[#0d7c6e]':'text-gray-300'}/>
                        <p className={`font-black mt-2 text-sm ${payType==='cash'?'text-[#0d7c6e]':'text-gray-600'}`}>Cash</p>
                        <p className="text-lg font-black text-gray-900 mt-1">KES {Number(product.price).toLocaleString()}</p>
                      </button>
                      {product.hire_purchase_enabled && (
                        <button onClick={()=>setPayType('hire_purchase')}
                          className={`p-4 rounded-2xl border-2 transition text-left ${payType==='hire_purchase'?'border-[#c9a84c] bg-amber-50':'border-gray-200'}`}>
                          <CreditCard size={20} className={payType==='hire_purchase'?'text-[#c9a84c]':'text-gray-300'}/>
                          <p className={`font-black mt-2 text-sm ${payType==='hire_purchase'?'text-[#c9a84c]':'text-gray-600'}`}>Hire Purchase</p>
                          <p className="text-base font-black text-gray-900 mt-1">KES {Number(product.deposit_amount).toLocaleString()} <span className="text-xs text-gray-400 font-normal">dep.</span></p>
                        </button>
                      )}
                    </div>
                    {payType==='hire_purchase' && (
                      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm space-y-2">
                        <div className="flex justify-between"><span className="text-gray-500">Deposit</span><b>KES {Number(product.deposit_amount).toLocaleString()}</b></div>
                        <div className="flex justify-between"><span className="text-gray-500">Monthly × {product.installment_months}</span><b>KES {Number(product.installment_amount).toLocaleString()}</b></div>
                        <div className="flex justify-between border-t pt-2"><span className="font-bold">Total HP</span><b className="text-amber-700">KES {hpTotal.toLocaleString()}</b></div>
                      </div>
                    )}

                    {payType==='cash' && (product.stock_quantity||0)>0 && (
                      <div>
                        <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-3">Quantity</p>
                        <div className="flex items-center gap-4 bg-gray-50 rounded-2xl p-3 w-fit">
                          <button onClick={()=>setQty(q=>Math.max(1,q-1))} className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-50"><Minus size={15}/></button>
                          <span className="text-2xl font-black w-10 text-center">{qty}</span>
                          <button onClick={()=>setQty(q=>Math.min(product.stock_quantity,q+1))} className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-50"><Plus size={15}/></button>
                        </div>
                      </div>
                    )}

                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Your Details</p>
                    <input className={F} value={form.buyer_name} onChange={e=>set('buyer_name',e.target.value)} placeholder="Full Name *"/>
                    <input className={F} value={form.buyer_phone} onChange={e=>set('buyer_phone',e.target.value)} placeholder="Phone Number * e.g. +254 7XX XXX XXX"/>
                    <input type="email" className={F} value={form.buyer_email} onChange={e=>set('buyer_email',e.target.value)} placeholder="Email (optional)"/>
                    <textarea className={F} rows={2} value={form.note} onChange={e=>set('note',e.target.value)} placeholder="Size, colour, delivery address…"/>

                    <div className="bg-[#0d7c6e] rounded-2xl p-4 flex justify-between items-center">
                      <div><p className="text-teal-200 text-xs font-semibold">Total</p><p className="text-white text-2xl font-black">KES {lineTotal.toLocaleString()}</p></div>
                    </div>
                    <button onClick={order} disabled={loading||!form.buyer_name||!form.buyer_phone||!canBuy}
                      className="w-full py-4 bg-[#0d7c6e] text-white font-black rounded-2xl hover:bg-[#0a6b5e] disabled:opacity-50 flex items-center justify-center gap-2">
                      {loading ? <><div className="w-5 h-5 border-2 border-white/50 border-t-white rounded-full animate-spin"/>Placing…</> : <><ShoppingCart size={20}/> Place Order</>}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ── cart drawer ───────────────────────────────────────────── */
function CartDrawer({ cart, update, remove, total, count, slug, onClose, onDone }) {
  const [step,    setStep]  = useState('cart');
  const [form,    setForm]  = useState({ buyer_name:'', buyer_phone:'', buyer_email:'', note:'' });
  const [loading, setLoad]  = useState(false);
  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  const F = 'w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0d7c6e]/30 focus:border-[#0d7c6e] transition';

  async function checkout() {
    if (!form.buyer_name||!form.buyer_phone) return;
    setLoad(true);
    try {
      for (const item of cart) {
        await fetch(`${API}/storefront/${slug}/order`, {
          method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({ product_id:item.id, quantity:item.qty, payment_type:'cash', ...form }),
        });
      }
      setStep('success');
    } finally { setLoad(false); }
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40" onClick={onClose}/>
      <div className="fixed right-0 top-0 h-full w-full max-w-sm bg-white z-50 flex flex-col shadow-2xl">
        <div className="bg-[#0d7c6e] text-white px-6 py-5 flex items-center gap-3">
          <ShoppingCart size={20}/>
          <div className="flex-1"><h2 className="font-black text-lg">Cart</h2><p className="text-teal-200 text-xs">{count} item{count!==1?'s':''}</p></div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl"><X size={20}/></button>
        </div>

        {step==='success' ? (
          <div className="flex-1 flex items-center justify-center p-8 text-center">
            <div>
              <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-5"><CheckCircle2 size={40} className="text-emerald-500"/></div>
              <h3 className="text-xl font-black text-gray-900 mb-2">Orders Placed!</h3>
              <p className="text-gray-500 text-sm mb-1">We'll contact you at</p>
              <p className="font-bold text-[#0d7c6e] mb-8">{form.buyer_phone}</p>
              <button onClick={()=>{onDone();onClose();}} className="w-full py-4 bg-[#0d7c6e] text-white font-black rounded-2xl">Continue Shopping</button>
            </div>
          </div>
        ) : step==='checkout' ? (
          <>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              <button onClick={()=>setStep('cart')} className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-700 font-semibold mb-2"><ArrowLeft size={15}/> Back</button>
              <div className="bg-gray-50 rounded-2xl p-4 text-sm space-y-1.5 mb-2">
                {cart.map(i=>(
                  <div key={i.id} className="flex justify-between">
                    <span className="text-gray-600 truncate flex-1 mr-2">{i.name} ×{i.qty}</span>
                    <b>KES {(Number(i.price)*i.qty).toLocaleString()}</b>
                  </div>
                ))}
                <div className="border-t pt-2 flex justify-between font-black"><span>Total</span><span className="text-[#0d7c6e]">KES {total.toLocaleString()}</span></div>
              </div>
              <input className={F} value={form.buyer_name} onChange={e=>set('buyer_name',e.target.value)} placeholder="Full Name *"/>
              <input className={F} value={form.buyer_phone} onChange={e=>set('buyer_phone',e.target.value)} placeholder="Phone Number * +254…"/>
              <input type="email" className={F} value={form.buyer_email} onChange={e=>set('buyer_email',e.target.value)} placeholder="Email (optional)"/>
              <textarea className={F} rows={2} value={form.note} onChange={e=>set('note',e.target.value)} placeholder="Delivery address or note…"/>
            </div>
            <div className="p-5 border-t bg-gray-50">
              <button onClick={checkout} disabled={loading||!form.buyer_name||!form.buyer_phone}
                className="w-full py-4 bg-[#0d7c6e] text-white font-black rounded-2xl disabled:opacity-50 flex items-center justify-center gap-2">
                {loading ? <><div className="w-5 h-5 border-2 border-white/50 border-t-white rounded-full animate-spin"/>Placing…</> : <>✓ Confirm · KES {total.toLocaleString()}</>}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto">
              {cart.length===0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-10">
                  <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mb-4"><ShoppingCart size={36} className="text-gray-300"/></div>
                  <p className="font-black text-gray-400">Cart is empty</p>
                  <p className="text-sm text-gray-300 mt-1">Browse and add products</p>
                  <button onClick={onClose} className="mt-5 px-5 py-2.5 bg-[#0d7c6e] text-white font-bold rounded-xl text-sm">Browse Products</button>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {cart.map(item=>(
                    <div key={item.id} className="px-5 py-4 flex items-center gap-3">
                      <div className="w-14 h-14 rounded-2xl overflow-hidden bg-gray-100 shrink-0 flex items-center justify-center border border-gray-200">
                        {item.photo_url ? <img src={item.photo_url} alt={item.name} className="w-full h-full object-cover"/> : <Package size={20} className="text-gray-300"/>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm text-gray-900 truncate">{item.name}</p>
                        <p className="text-[#0d7c6e] font-black text-sm">KES {Number(item.price).toLocaleString()}</p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <button onClick={()=>remove(item.id)} className="text-gray-200 hover:text-red-400"><Trash2 size={14}/></button>
                        <div className="flex items-center gap-1.5 bg-gray-50 rounded-xl px-2 py-1">
                          <button onClick={()=>update(item.id,item.qty-1)} className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-gray-200"><Minus size={11}/></button>
                          <span className="text-sm font-black w-5 text-center">{item.qty}</span>
                          <button onClick={()=>update(item.id,item.qty+1)} className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-gray-200"><Plus size={11}/></button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {cart.length>0 && (
              <div className="p-5 border-t bg-gray-50 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 font-semibold text-sm">{count} item{count!==1?'s':''}</span>
                  <span className="text-xl font-black text-gray-900">KES {total.toLocaleString()}</span>
                </div>
                <button onClick={()=>setStep('checkout')} className="w-full py-4 bg-[#0d7c6e] text-white font-black rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-teal-100">
                  <ShoppingCart size={19}/> Checkout · KES {total.toLocaleString()}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

/* ── product card ──────────────────────────────────────────── */
function ProductCard({ product, onOpen, onAdd }) {
  const [liked, setLiked] = useState(false);
  const st     = STATUS[product.status] || STATUS.in_stock;
  const canBuy = !['out_of_stock','sold'].includes(product.status);

  return (
    <div className="bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group flex flex-col">
      <div className="relative cursor-pointer overflow-hidden bg-gray-50" style={{paddingTop:'80%'}} onClick={()=>onOpen(product)}>
        <div className="absolute inset-0 flex items-center justify-center">
          {product.photo_url
            ? <img src={product.photo_url} alt={product.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"/>
            : <div className="text-center opacity-40"><Package size={40} className="text-gray-400 mx-auto"/></div>}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"/>
        <span className={`absolute top-3 left-3 px-2.5 py-1 text-[10px] font-black text-white rounded-full ${st.color} shadow`}>{st.label}</span>
        {product.hire_purchase_enabled && <span className="absolute bottom-3 left-3 px-2 py-0.5 text-[10px] font-black text-white rounded-full bg-[#c9a84c] shadow">HP</span>}
        {(product.stock_quantity||0)>0 && product.status!=='sold' && <span className="absolute bottom-3 right-3 px-2 py-0.5 text-[10px] font-bold bg-black/50 text-white rounded-full">{product.stock_quantity} left</span>}
        <button onClick={e=>{e.stopPropagation();setLiked(l=>!l)}}
          className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center shadow transition ${liked?'bg-rose-500 text-white':'bg-white/90 text-gray-400 hover:text-rose-500'}`}>
          <Heart size={14} fill={liked?'currentColor':'none'}/>
        </button>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <button onClick={()=>onOpen(product)} className="text-left">
          <p className="font-black text-gray-900 text-sm leading-tight hover:text-[#0d7c6e] transition line-clamp-2">{product.name}</p>
          {product.category && <p className="text-xs text-[#0d7c6e] font-semibold mt-0.5">{product.category}</p>}
        </button>
        {product.description && <p className="text-xs text-gray-400 mt-1.5 line-clamp-2 flex-1">{product.description}</p>}

        <div className="mt-3 pt-3 border-t border-gray-100 flex items-end justify-between gap-2">
          <div>
            <p className="text-base font-black text-[#0d7c6e]">KES {Number(product.price).toLocaleString()}</p>
            {product.hire_purchase_enabled && <p className="text-[10px] text-amber-500 font-semibold mt-0.5">From KES {Number(product.deposit_amount).toLocaleString()} dep.</p>}
          </div>
          <button onClick={()=>canBuy && onAdd(product,1)}
            className={`p-2.5 rounded-xl transition ${canBuy?'bg-[#0d7c6e] text-white hover:bg-[#0a6b5e] shadow-sm':'bg-gray-100 text-gray-300 cursor-not-allowed'}`}>
            <ShoppingCart size={16}/>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ══ MAIN ════════════════════════════════════════════════════ */
export default function Storefront() {
  const { slug } = useParams();
  const [business,    setBusiness]   = useState(null);
  const [products,    setProducts]   = useState([]);
  const [loading,     setLoading]    = useState(true);
  const [catFilter,   setCatFilter]  = useState('all');
  const [search,      setSearch]     = useState('');
  const [openProduct, setOpenProduct]= useState(null);
  const [cartOpen,    setCartOpen]   = useState(false);
  const [shareOpen,   setShareOpen]  = useState(false);
  const [refresh,     setRefresh]    = useState(0);
  const { items, add, remove, update, clear, total, count } = useCart();

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/storefront/${slug}`)
      .then(r=>r.json())
      .then(d=>{ setBusiness(d.business); setProducts(d.products||[]); })
      .catch(console.error)
      .finally(()=>setLoading(false));
  }, [slug, refresh]);

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4">
      <div className="w-12 h-12 border-4 border-[#0d7c6e] border-t-transparent rounded-full animate-spin"/>
      <p className="text-gray-400 font-semibold text-sm">Loading store…</p>
    </div>
  );
  if (!business) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center p-10">
        <Package size={56} className="text-gray-200 mx-auto mb-4"/>
        <p className="text-gray-400 font-semibold text-lg">Store not found</p>
      </div>
    </div>
  );

  const storeUrl = window.location.href;
  const cats     = ['all', ...new Set(products.map(p=>p.category).filter(Boolean))];
  let shown      = products;
  if (catFilter !== 'all') shown = shown.filter(p=>p.category===catFilter);
  if (search.trim())       shown = shown.filter(p=>p.name.toLowerCase().includes(search.toLowerCase())||p.description?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">

      {/* ── Sticky top bar ── */}
      <nav className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center gap-3">
          {/* Business avatar + name */}
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0d7c6e] flex items-center justify-center text-white font-black text-sm shrink-0 shadow-sm">
              {(business.business_name||'F').charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="font-black text-gray-900 text-sm truncate leading-none">{business.business_name}</p>
              <p className="text-xs text-gray-400 capitalize truncate">{business.category}</p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Share */}
            <button onClick={()=>setShareOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 text-gray-600 rounded-xl hover:bg-gray-200 transition text-sm font-semibold">
              <Share2 size={15}/><span className="hidden sm:inline">Share</span>
            </button>
            {/* Cart */}
            <button onClick={()=>setCartOpen(true)}
              className="relative flex items-center gap-1.5 px-3 py-2 bg-[#0d7c6e] text-white rounded-xl hover:bg-[#0a6b5e] transition text-sm font-bold shadow-sm">
              <ShoppingCart size={16}/><span className="hidden sm:inline">Cart</span>
              {count>0 && <span className="absolute -top-2 -right-2 w-5 h-5 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center shadow">{count}</span>}
            </button>
          </div>
        </div>
      </nav>

      {/* ── Store header ── */}
      <header className="bg-gradient-to-br from-[#0d7c6e] to-[#084d47] text-white">
        <div className="max-w-5xl mx-auto px-4 py-8 md:py-12">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-3xl bg-white/15 border-2 border-white/20 flex items-center justify-center text-3xl md:text-4xl font-black shrink-0">
              {(business.business_name||'F').charAt(0)}
            </div>
            <div>
              <p className="text-teal-300 text-xs font-black uppercase tracking-widest mb-1">Official Store</p>
              <h1 className="text-2xl md:text-3xl font-black">{business.business_name}</h1>
              <p className="text-teal-200 text-sm mt-1 capitalize">{business.category}{business.location ? ` · ${business.location}` : ''}</p>
              <div className="flex gap-0.5 mt-2">{[1,2,3,4,5].map(s=><Star key={s} size={13} className="fill-amber-400 text-amber-400"/>)}</div>
            </div>
          </div>
          <div className="flex gap-3 mt-6 flex-wrap">
            <div className="bg-white/10 border border-white/15 rounded-2xl px-4 py-2.5 text-center">
              <p className="text-xl font-black">{products.length}</p>
              <p className="text-teal-200 text-xs mt-0.5">Products</p>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-2xl px-4 py-2.5 text-center">
              <p className="text-xl font-black">{products.filter(p=>p.status==='in_stock'||p.status==='on_sale').length}</p>
              <p className="text-teal-200 text-xs mt-0.5">Available</p>
            </div>
            {/* Share button in hero */}
            <button onClick={()=>setShareOpen(true)}
              className="bg-white/10 border border-white/20 rounded-2xl px-4 py-2.5 flex items-center gap-2 hover:bg-white/20 transition">
              <Share2 size={15} className="text-teal-200"/>
              <span className="text-white text-sm font-bold">Share Store</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── Products ── */}
      <div className="flex-1 max-w-5xl mx-auto w-full px-4 py-6">
        {/* Search + filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"/>
            <input value={search} onChange={e=>setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0d7c6e]/20 focus:border-[#0d7c6e]"
              placeholder={`Search ${business.business_name}…`}/>
          </div>
          {cats.length > 1 && (
            <div className="flex gap-2 flex-wrap">
              {cats.map(c=>(
                <button key={c} onClick={()=>setCatFilter(c)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wide transition whitespace-nowrap
                    ${catFilter===c?'bg-[#0d7c6e] text-white shadow-sm':'bg-white border border-gray-200 text-gray-500 hover:border-[#0d7c6e] hover:text-[#0d7c6e]'}`}>
                  {c==='all'?'All':c}
                </button>
              ))}
            </div>
          )}
        </div>

        <p className="text-xs text-gray-400 mb-4">{shown.length} product{shown.length!==1?'s':''}</p>

        {shown.length===0 ? (
          <div className="py-24 text-center bg-white rounded-3xl border border-gray-200">
            <Package size={48} className="text-gray-200 mx-auto mb-4"/>
            <p className="text-gray-400 font-black text-lg">No products found</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {shown.map(p=>(
              <ProductCard key={p.id} product={p}
                onOpen={setOpenProduct}
                onAdd={(p,q)=>{ add(p,q); setCartOpen(true); }}/>
            ))}
          </div>
        )}
      </div>

      {/* ── Footer ── */}
      <footer className="border-t border-gray-200 bg-white mt-8 py-6 px-4">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-400">
          <p>© 2026 <span className="font-bold text-[#0d7c6e]">FundiPro</span>. All rights reserved.</p>
          <div className="flex items-center gap-3">
            <a href="mailto:andrewwekesa675@gmail.com" className="hover:text-[#0d7c6e] transition">andrewwekesa675@gmail.com</a>
            <span>·</span>
            <a href="https://fundipro.andrewwekesa675.workers.dev" className="hover:text-[#0d7c6e] transition font-semibold">fundipro.andrewwekesa675.workers.dev</a>
          </div>
        </div>
      </footer>

      {/* Modals */}
      {shareOpen   && <ShareModal url={storeUrl} name={business.business_name} onClose={()=>setShareOpen(false)}/>}
      {openProduct && <ProductModal product={openProduct} slug={slug} onClose={()=>setOpenProduct(null)} onAdd={(p,q)=>{ add(p,q); setOpenProduct(null); setCartOpen(true); }}/>}
      {cartOpen    && <CartDrawer cart={items} update={update} remove={remove} total={total} count={count} slug={slug} onClose={()=>setCartOpen(false)} onDone={()=>{ clear(); setRefresh(r=>r+1); }}/>}
    </div>
  );
}
