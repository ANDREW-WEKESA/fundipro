import { useParams, Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import {
  ShoppingCart, X, Plus, Minus, Trash2, ArrowLeft, Star,
  Package, Banknote, CreditCard, Clock, CheckCircle2,
  Phone, MapPin, ChevronRight, Search, SlidersHorizontal,
  Heart, Share2, Truck, Shield, RefreshCw, Info,
  Instagram, Facebook, Twitter, Mail,
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || window.location.origin + '/api';

const STATUS = {
  in_stock:     { label:'In Stock',     color:'bg-emerald-500' },
  on_sale:      { label:'On Sale',      color:'bg-rose-500'    },
  booked:       { label:'Booked',       color:'bg-amber-500'   },
  out_of_stock: { label:'Out of Stock', color:'bg-gray-400'    },
  sold:         { label:'Sold Out',     color:'bg-gray-700'    },
};

/* ── cart hook ── */
function useCart() {
  const [items, setItems] = useState([]);
  const add    = (p, qty=1) => setItems(c => {
    const ex = c.find(i=>i.id===p.id);
    return ex ? c.map(i=>i.id===p.id?{...i,qty:i.qty+qty}:i) : [...c,{...p,qty}];
  });
  const remove = id => setItems(c=>c.filter(i=>i.id!==id));
  const update = (id,qty) => qty<1 ? remove(id) : setItems(c=>c.map(i=>i.id===id?{...i,qty}:i));
  const clear  = () => setItems([]);
  const total  = items.reduce((s,i)=>s+Number(i.price||0)*i.qty,0);
  const count  = items.reduce((s,i)=>s+i.qty,0);
  return {items,add,remove,update,clear,total,count};
}

/* ══ PRODUCT DETAIL MODAL ═══════════════════════════════════ */
function ProductModal({product, slug, cart, onClose, onAdd}) {
  const [tab,     setTab]     = useState('details');
  const [payType, setPayType] = useState('cash');
  const [qty,     setQty]     = useState(1);
  const [form,    setForm]    = useState({buyer_name:'',buyer_phone:'',buyer_email:'',note:''});
  const [loading, setLoading] = useState(false);
  const [done,    setDone]    = useState(null);
  const [liked,   setLiked]   = useState(false);
  const set = (k,v)=>setForm(f=>({...f,[k]:v}));

  const st     = STATUS[product.status]||STATUS.in_stock;
  const canBuy = !['out_of_stock','sold'].includes(product.status);
  const hpTotal= product.hire_purchase_enabled
    ? Number(product.deposit_amount)+Number(product.installment_amount)*Number(product.installment_months) : 0;
  const lineTotal = payType==='hire_purchase' ? hpTotal : Number(product.price)*qty;

  async function order() {
    if (!form.buyer_name||!form.buyer_phone) return;
    setLoading(true);
    try {
      const res = await fetch(`${API}/storefront/${slug}/order`,{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({product_id:product.id,quantity:qty,payment_type:payType,...form}),
      });
      const d = await res.json();
      if (d.success) setDone(d);
    } finally { setLoading(false); }
  }

  const F = 'w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0d7c6e]/30 focus:border-[#0d7c6e] transition bg-white';

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={onClose}/>
      <div className="relative bg-white w-full md:max-w-3xl md:rounded-3xl rounded-t-3xl shadow-2xl max-h-[95vh] flex flex-col overflow-hidden">

        {done ? (
          /* Success */
          <div className="p-10 text-center flex flex-col items-center">
            <div className="w-24 h-24 rounded-full bg-emerald-100 flex items-center justify-center mb-6">
              <CheckCircle2 size={48} className="text-emerald-500"/>
            </div>
            <h2 className="text-2xl font-black text-gray-900 mb-2">Order Confirmed!</h2>
            <p className="text-gray-500 mb-2">Thank you, we'll contact you at</p>
            <p className="text-lg font-bold text-[#0d7c6e] mb-6">{form.buyer_phone}</p>
            {done.expected_date && (
              <div className="bg-teal-50 border border-teal-200 rounded-2xl px-6 py-4 mb-6 flex items-center gap-3">
                <Clock size={20} className="text-teal-600 shrink-0"/>
                <p className="text-teal-700 font-semibold">Ready in approximately <b>{done.expected_date}</b></p>
              </div>
            )}
            <div className="w-full bg-gray-50 rounded-2xl p-5 text-sm space-y-2 mb-6 text-left">
              <div className="flex justify-between"><span className="text-gray-500">Item</span><b>{product.name}</b></div>
              <div className="flex justify-between"><span className="text-gray-500">Payment</span><b className="capitalize">{payType.replace('_',' ')}</b></div>
              <div className="flex justify-between pt-2 border-t"><span className="font-semibold">Total</span><b className="text-[#0d7c6e] text-base">KES {lineTotal.toLocaleString()}</b></div>
            </div>
            <button onClick={onClose} className="w-full py-4 bg-[#0d7c6e] text-white font-black rounded-2xl hover:bg-[#0a6b5e] transition text-base">Continue Shopping</button>
          </div>
        ) : (
          <>
            {/* Top bar */}
            <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
              <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100 transition text-gray-500"><X size={20}/></button>
              <h2 className="font-black text-gray-900 flex-1 truncate text-lg">{product.name}</h2>
              <button onClick={()=>setLiked(l=>!l)} className={`p-2 rounded-xl transition ${liked?'text-rose-500 bg-rose-50':'text-gray-400 hover:bg-gray-100'}`}>
                <Heart size={20} fill={liked?'currentColor':'none'}/>
              </button>
            </div>

            <div className="overflow-y-auto flex-1">
              {/* Image */}
              <div className="relative bg-gray-100 overflow-hidden" style={{paddingTop:'55%'}}>
                <div className="absolute inset-0 flex items-center justify-center">
                  {product.photo_url
                    ? <img src={product.photo_url} alt={product.name} className="w-full h-full object-cover"/>
                    : <div className="text-center"><Package size={60} className="text-gray-200 mx-auto"/><p className="text-gray-300 text-sm mt-2">No photo</p></div>}
                </div>
                <span className={`absolute top-4 left-4 px-3 py-1.5 text-xs font-black text-white rounded-full ${st.color} shadow-lg`}>{st.label}</span>
                {product.hire_purchase_enabled && <span className="absolute top-4 right-4 px-3 py-1.5 text-xs font-black text-white rounded-full bg-[#c9a84c] shadow-lg">HP Available</span>}
              </div>

              {/* Tabs */}
              <div className="flex border-b border-gray-100 px-5 bg-white sticky top-0 z-10">
                {['details','buy'].map(t=>(
                  <button key={t} onClick={()=>setTab(t)}
                    className={`flex-1 py-3.5 text-sm font-black uppercase tracking-wide border-b-2 transition
                      ${tab===t?'border-[#0d7c6e] text-[#0d7c6e]':'border-transparent text-gray-400 hover:text-gray-600'}`}>
                    {t==='buy'?'🛒 Buy Now':'📋 Details'}
                  </button>
                ))}
              </div>

              <div className="px-5 py-6">
                {/* DETAILS TAB */}
                {tab==='details' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-2xl font-black text-gray-900">{product.name}</h3>
                      {product.category && <span className="mt-1 inline-block bg-teal-50 text-teal-700 text-xs font-bold px-3 py-1 rounded-full">{product.category}</span>}
                    </div>

                    {/* Pricing */}
                    <div className="rounded-2xl overflow-hidden border border-gray-200">
                      <div className="bg-[#0d7c6e] px-5 py-4 flex items-center justify-between">
                        <div className="flex items-center gap-2"><Banknote size={18} className="text-teal-200"/><span className="text-teal-100 text-sm font-semibold">Cash Price</span></div>
                        <span className="text-white text-2xl font-black">KES {Number(product.price).toLocaleString()}</span>
                      </div>
                      {product.hire_purchase_enabled && (
                        <div className="bg-amber-50 px-5 py-4">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2"><CreditCard size={16} className="text-amber-600"/><span className="text-amber-700 text-sm font-bold">Hire Purchase</span></div>
                            <span className="text-amber-700 font-black">KES {hpTotal.toLocaleString()} total</span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="bg-white rounded-xl p-2.5 border border-amber-200">
                              <p className="text-base font-black text-amber-700">KES {Number(product.deposit_amount).toLocaleString()}</p>
                              <p className="text-[10px] text-gray-400 mt-0.5">Deposit</p>
                            </div>
                            <div className="bg-white rounded-xl p-2.5 border border-amber-200">
                              <p className="text-base font-black text-amber-700">KES {Number(product.installment_amount).toLocaleString()}</p>
                              <p className="text-[10px] text-gray-400 mt-0.5">Per Month</p>
                            </div>
                            <div className="bg-white rounded-xl p-2.5 border border-amber-200">
                              <p className="text-base font-black text-amber-700">{product.installment_months}</p>
                              <p className="text-[10px] text-gray-400 mt-0.5">Months</p>
                            </div>
                          </div>
                          {product.installment_note && <p className="text-xs text-amber-600 italic mt-2">{product.installment_note}</p>}
                        </div>
                      )}
                    </div>

                    {product.description && (
                      <div>
                        <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Description</p>
                        <p className="text-gray-600 leading-relaxed">{product.description}</p>
                      </div>
                    )}

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-gray-50 rounded-2xl p-4 text-center border border-gray-100">
                        <p className="text-2xl font-black text-gray-900">{product.stock_quantity||0}</p>
                        <p className="text-xs text-gray-400 mt-1 font-semibold">IN STOCK</p>
                      </div>
                      <div className="bg-amber-50 rounded-2xl p-4 text-center border border-amber-100">
                        <p className="text-2xl font-black text-amber-600">{product.active_orders||0}</p>
                        <p className="text-xs text-amber-400 mt-1 font-semibold">ORDERED</p>
                      </div>
                      <div className="bg-emerald-50 rounded-2xl p-4 text-center border border-emerald-100">
                        <p className="text-2xl font-black text-emerald-600">{product.completed_orders||0}</p>
                        <p className="text-xs text-emerald-400 mt-1 font-semibold">SOLD</p>
                      </div>
                    </div>

                    {product.completion_days > 0 && (
                      <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4">
                        <Truck size={20} className="text-amber-500 shrink-0"/>
                        <div>
                          <p className="font-bold text-amber-800 text-sm">Build Time</p>
                          <p className="text-amber-600 text-sm">Ready in approximately <b>{product.completion_days} days</b></p>
                        </div>
                      </div>
                    )}

                    {canBuy && (
                      <div className="grid grid-cols-2 gap-3 pt-2">
                        <button onClick={()=>{onAdd(product,1);onClose();}}
                          className="py-4 border-2 border-[#0d7c6e] text-[#0d7c6e] font-black rounded-2xl hover:bg-teal-50 transition flex items-center justify-center gap-2">
                          <ShoppingCart size={18}/> Add to Cart
                        </button>
                        <button onClick={()=>setTab('buy')}
                          className="py-4 bg-[#0d7c6e] text-white font-black rounded-2xl hover:bg-[#0a6b5e] transition">
                          Buy Now →
                        </button>
                      </div>
                    )}
                    {!canBuy && (
                      <div className="py-4 bg-gray-100 text-gray-400 font-black rounded-2xl text-center">{st.label}</div>
                    )}
                  </div>
                )}

                {/* BUY TAB */}
                {tab==='buy' && (
                  <div className="space-y-6">
                    {/* Payment method */}
                    <div>
                      <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-3">Payment Method</p>
                      <div className={`grid gap-3 ${product.hire_purchase_enabled?'grid-cols-2':'grid-cols-1'}`}>
                        <button onClick={()=>setPayType('cash')}
                          className={`p-4 rounded-2xl border-2 transition text-left ${payType==='cash'?'border-[#0d7c6e] bg-teal-50 shadow-sm':'border-gray-200 hover:border-gray-300'}`}>
                          <Banknote size={22} className={payType==='cash'?'text-[#0d7c6e]':'text-gray-300'} />
                          <p className={`font-black mt-2 ${payType==='cash'?'text-[#0d7c6e]':'text-gray-700'}`}>Cash</p>
                          <p className="text-xs text-gray-400 mt-0.5">Full payment</p>
                          <p className="text-xl font-black text-gray-900 mt-1">KES {Number(product.price).toLocaleString()}</p>
                        </button>
                        {product.hire_purchase_enabled && (
                          <button onClick={()=>setPayType('hire_purchase')}
                            className={`p-4 rounded-2xl border-2 transition text-left ${payType==='hire_purchase'?'border-[#c9a84c] bg-amber-50 shadow-sm':'border-gray-200 hover:border-gray-300'}`}>
                            <CreditCard size={22} className={payType==='hire_purchase'?'text-[#c9a84c]':'text-gray-300'}/>
                            <p className={`font-black mt-2 ${payType==='hire_purchase'?'text-[#c9a84c]':'text-gray-700'}`}>Hire Purchase</p>
                            <p className="text-xs text-gray-400 mt-0.5">Installments</p>
                            <p className="text-xl font-black text-gray-900 mt-1">KES {Number(product.deposit_amount).toLocaleString()} <span className="text-sm font-normal text-gray-400">deposit</span></p>
                          </button>
                        )}
                      </div>
                      {payType==='hire_purchase' && (
                        <div className="mt-3 bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm space-y-2">
                          <div className="flex justify-between"><span className="text-gray-500">Deposit (now)</span><b>KES {Number(product.deposit_amount).toLocaleString()}</b></div>
                          <div className="flex justify-between"><span className="text-gray-500">Monthly × {product.installment_months}</span><b>KES {Number(product.installment_amount).toLocaleString()}</b></div>
                          <div className="flex justify-between border-t pt-2"><span className="font-bold text-gray-700">Total HP</span><b className="text-amber-700">KES {hpTotal.toLocaleString()}</b></div>
                        </div>
                      )}
                    </div>

                    {/* Quantity */}
                    {payType==='cash' && (product.stock_quantity||0) > 0 && (
                      <div>
                        <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-3">Quantity</p>
                        <div className="flex items-center gap-4 bg-gray-50 rounded-2xl p-4 w-fit">
                          <button onClick={()=>setQty(q=>Math.max(1,q-1))} className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-50 shadow-sm transition"><Minus size={16}/></button>
                          <span className="text-2xl font-black w-12 text-center">{qty}</span>
                          <button onClick={()=>setQty(q=>Math.min(product.stock_quantity,q+1))} className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-50 shadow-sm transition"><Plus size={16}/></button>
                        </div>
                      </div>
                    )}

                    {/* Form */}
                    <div className="space-y-3">
                      <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Your Contact Details</p>
                      <input className={F} value={form.buyer_name} onChange={e=>set('buyer_name',e.target.value)} placeholder="Full Name *"/>
                      <input className={F} value={form.buyer_phone} onChange={e=>set('buyer_phone',e.target.value)} placeholder="Phone Number * e.g. +254 7XX XXX XXX"/>
                      <input type="email" className={F} value={form.buyer_email} onChange={e=>set('buyer_email',e.target.value)} placeholder="Email (optional)"/>
                      <textarea className={F} rows={2} value={form.note} onChange={e=>set('note',e.target.value)} placeholder="Special request, size, colour, delivery address…"/>
                    </div>

                    {/* Total + CTA */}
                    <div className="bg-gradient-to-r from-[#0d7c6e] to-[#0a6b5e] rounded-2xl p-5 flex items-center justify-between">
                      <div>
                        <p className="text-teal-200 text-xs font-semibold uppercase tracking-wide">Order Total</p>
                        <p className="text-white text-3xl font-black">KES {lineTotal.toLocaleString()}</p>
                        {payType==='hire_purchase' && <p className="text-teal-200 text-xs mt-0.5">Deposit KES {Number(product.deposit_amount).toLocaleString()} first</p>}
                      </div>
                      <div className="text-right">
                        <p className="text-teal-200 text-xs">{qty} × {product.name.slice(0,20)}</p>
                      </div>
                    </div>
                    <button onClick={order} disabled={loading||!form.buyer_name||!form.buyer_phone||!canBuy}
                      className="w-full py-4 bg-[#0d7c6e] text-white font-black rounded-2xl hover:bg-[#0a6b5e] active:scale-[0.99] transition disabled:opacity-50 text-base flex items-center justify-center gap-2">
                      {loading ? <><div className="w-5 h-5 border-2 border-white/60 border-t-white rounded-full animate-spin"/> Placing Order…</> : <><ShoppingCart size={20}/> Place Order</>}
                    </button>
                    <p className="text-center text-xs text-gray-400 flex items-center justify-center gap-1.5"><Shield size={12}/> Your details are safe with us</p>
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

/* ══ CART DRAWER ═════════════════════════════════════════════ */
function CartDrawer({cart,update,remove,total,count,slug,onClose,onDone}) {
  const [step,    setStep]    = useState('cart');
  const [form,    setForm]    = useState({buyer_name:'',buyer_phone:'',buyer_email:'',note:''});
  const [loading, setLoading] = useState(false);
  const set = (k,v)=>setForm(f=>({...f,[k]:v}));
  const F = 'w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0d7c6e]/30 focus:border-[#0d7c6e] transition';

  async function checkout() {
    if (!form.buyer_name||!form.buyer_phone) return;
    setLoading(true);
    try {
      for (const item of cart) {
        await fetch(`${API}/storefront/${slug}/order`,{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({product_id:item.id,quantity:item.qty,payment_type:'cash',...form}),
        });
      }
      setStep('success');
    } finally { setLoading(false); }
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40" onClick={onClose}/>
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-50 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="bg-[#0d7c6e] text-white px-6 py-5 flex items-center gap-4">
          <ShoppingCart size={22}/>
          <div className="flex-1">
            <h2 className="font-black text-lg">Shopping Cart</h2>
            <p className="text-teal-200 text-xs">{count} item{count!==1?'s':''} · KES {total.toLocaleString()}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition"><X size={20}/></button>
        </div>

        {step==='success' ? (
          <div className="flex-1 flex items-center justify-center p-10 text-center">
            <div>
              <div className="w-24 h-24 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-6"><CheckCircle2 size={48} className="text-emerald-500"/></div>
              <h3 className="text-2xl font-black text-gray-900 mb-2">Orders Placed!</h3>
              <p className="text-gray-500 mb-1">We'll contact you at</p>
              <p className="text-lg font-bold text-[#0d7c6e] mb-8">{form.buyer_phone}</p>
              <button onClick={()=>{onDone();onClose();}} className="w-full py-4 bg-[#0d7c6e] text-white font-black rounded-2xl hover:bg-[#0a6b5e] transition">Continue Shopping</button>
            </div>
          </div>
        ) : step==='checkout' ? (
          <>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <button onClick={()=>setStep('cart')} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 font-semibold"><ArrowLeft size={16}/> Back to cart</button>
              <h3 className="font-black text-gray-900 text-lg">Your Details</h3>
              {/* Order summary */}
              <div className="bg-gray-50 rounded-2xl p-4 space-y-2 text-sm">
                {cart.map(i=>(
                  <div key={i.id} className="flex justify-between"><span className="text-gray-600 truncate flex-1 mr-2">{i.name} ×{i.qty}</span><b>KES {(Number(i.price)*i.qty).toLocaleString()}</b></div>
                ))}
                <div className="border-t pt-2 flex justify-between font-black"><span>Total</span><span className="text-[#0d7c6e]">KES {total.toLocaleString()}</span></div>
              </div>
              <input className={F} value={form.buyer_name} onChange={e=>set('buyer_name',e.target.value)} placeholder="Full Name *"/>
              <input className={F} value={form.buyer_phone} onChange={e=>set('buyer_phone',e.target.value)} placeholder="Phone Number * +254…"/>
              <input type="email" className={F} value={form.buyer_email} onChange={e=>set('buyer_email',e.target.value)} placeholder="Email (optional)"/>
              <textarea className={F} rows={2} value={form.note} onChange={e=>set('note',e.target.value)} placeholder="Delivery address or special note…"/>
            </div>
            <div className="p-6 border-t border-gray-100">
              <button onClick={checkout} disabled={loading||!form.buyer_name||!form.buyer_phone}
                className="w-full py-4 bg-[#0d7c6e] text-white font-black rounded-2xl hover:bg-[#0a6b5e] transition disabled:opacity-50 flex items-center justify-center gap-2 text-base">
                {loading ? <><div className="w-5 h-5 border-2 border-white/60 border-t-white rounded-full animate-spin"/> Placing…</> : <>✓ Confirm · KES {total.toLocaleString()}</>}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto">
              {cart.length===0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center py-20 px-8">
                  <div className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center mb-5"><ShoppingCart size={40} className="text-gray-300"/></div>
                  <p className="font-black text-gray-500 text-lg">Cart is empty</p>
                  <p className="text-gray-400 text-sm mt-1">Browse and add products</p>
                  <button onClick={onClose} className="mt-6 px-6 py-3 bg-[#0d7c6e] text-white font-bold rounded-xl hover:bg-[#0a6b5e] transition text-sm">Browse Products</button>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {cart.map(item=>(
                    <div key={item.id} className="px-6 py-5 flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl overflow-hidden bg-gray-100 shrink-0 flex items-center justify-center border border-gray-200">
                        {item.photo_url ? <img src={item.photo_url} alt={item.name} className="w-full h-full object-cover"/> : <Package size={22} className="text-gray-300"/>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-gray-900 text-sm truncate">{item.name}</p>
                        <p className="text-[#0d7c6e] font-black text-sm">KES {Number(item.price).toLocaleString()}</p>
                        <p className="text-xs text-gray-400">Subtotal: KES {(Number(item.price)*item.qty).toLocaleString()}</p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <button onClick={()=>remove(item.id)} className="text-gray-300 hover:text-red-400 transition"><Trash2 size={15}/></button>
                        <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-2 py-1">
                          <button onClick={()=>update(item.id,item.qty-1)} className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-gray-200 transition"><Minus size={12}/></button>
                          <span className="text-sm font-black w-5 text-center">{item.qty}</span>
                          <button onClick={()=>update(item.id,item.qty+1)} className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-gray-200 transition"><Plus size={12}/></button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {cart.length>0 && (
              <div className="p-6 border-t border-gray-100 space-y-4 bg-gray-50">
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 font-semibold">{count} item{count!==1?'s':''}</span>
                  <span className="text-2xl font-black text-gray-900">KES {total.toLocaleString()}</span>
                </div>
                <button onClick={()=>setStep('checkout')}
                  className="w-full py-4 bg-[#0d7c6e] text-white font-black rounded-2xl hover:bg-[#0a6b5e] transition flex items-center justify-center gap-2 text-base shadow-lg shadow-teal-200">
                  <ShoppingCart size={20}/> Checkout · KES {total.toLocaleString()}
                </button>
                <p className="text-center text-xs text-gray-400">Secure checkout · No account needed</p>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

/* ══ PRODUCT CARD ════════════════════════════════════════════ */
function ProductCard({product, onOpen, onAdd}) {
  const [liked, setLiked] = useState(false);
  const st     = STATUS[product.status]||STATUS.in_stock;
  const canBuy = !['out_of_stock','sold'].includes(product.status);

  return (
    <div className="bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group flex flex-col">
      {/* Image */}
      <div className="relative cursor-pointer overflow-hidden bg-gray-50" style={{paddingTop:'75%'}} onClick={()=>onOpen(product)}>
        <div className="absolute inset-0 flex items-center justify-center">
          {product.photo_url
            ? <img src={product.photo_url} alt={product.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"/>
            : <div className="text-center opacity-30"><Package size={48} className="mx-auto text-gray-400"/><p className="text-xs text-gray-400 mt-2">No photo</p></div>}
        </div>
        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"/>
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <span className="bg-white/90 backdrop-blur-sm text-gray-800 text-xs font-black px-4 py-2 rounded-full shadow-lg">View Details</span>
        </div>
        {/* Badges */}
        <span className={`absolute top-3 left-3 px-2.5 py-1 text-[10px] font-black text-white rounded-full ${st.color} shadow`}>{st.label}</span>
        {product.hire_purchase_enabled && <span className="absolute bottom-3 left-3 px-2.5 py-1 text-[10px] font-black text-white rounded-full bg-[#c9a84c] shadow">HP</span>}
        {product.stock_quantity>0 && <span className="absolute bottom-3 right-3 px-2 py-0.5 text-[10px] font-bold bg-black/50 text-white rounded-full">{product.stock_quantity} left</span>}
        {/* Like */}
        <button onClick={e=>{e.stopPropagation();setLiked(l=>!l)}}
          className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center transition shadow ${liked?'bg-rose-500 text-white':'bg-white/90 text-gray-400 hover:text-rose-500'}`}>
          <Heart size={14} fill={liked?'currentColor':'none'}/>
        </button>
      </div>

      {/* Info */}
      <div className="p-4 flex flex-col flex-1">
        <button onClick={()=>onOpen(product)} className="text-left">
          <p className="font-black text-gray-900 text-sm leading-snug hover:text-[#0d7c6e] transition line-clamp-2">{product.name}</p>
          {product.category && <p className="text-xs text-[#0d7c6e] font-semibold mt-1">{product.category}</p>}
        </button>
        {product.description && <p className="text-xs text-gray-400 mt-2 line-clamp-2 flex-1">{product.description}</p>}

        {/* Activity */}
        {(product.active_orders>0||product.completed_orders>0) && (
          <div className="flex gap-1.5 mt-2 flex-wrap">
            {product.active_orders>0 && <span className="text-[10px] bg-amber-50 text-amber-600 border border-amber-100 px-2 py-0.5 rounded-full font-semibold">{product.active_orders} ordered</span>}
            {product.completed_orders>0 && <span className="text-[10px] bg-emerald-50 text-emerald-600 border border-emerald-100 px-2 py-0.5 rounded-full font-semibold">{product.completed_orders} sold</span>}
          </div>
        )}

        <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
          <div>
            <p className="text-lg font-black text-[#0d7c6e]">KES {Number(product.price).toLocaleString()}</p>
            {product.hire_purchase_enabled && <p className="text-[10px] text-amber-500 font-semibold">From KES {Number(product.deposit_amount).toLocaleString()} deposit</p>}
          </div>
          <button
            onClick={()=>canBuy && onAdd(product,1)}
            className={`p-2.5 rounded-xl transition flex items-center justify-center
              ${canBuy?'bg-[#0d7c6e] text-white hover:bg-[#0a6b5e] shadow-sm hover:shadow-md':'bg-gray-100 text-gray-300 cursor-not-allowed'}`}>
            <ShoppingCart size={16}/>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ══ MAIN STOREFRONT ═════════════════════════════════════════ */
export default function Storefront() {
  const {slug} = useParams();
  const [business,     setBusiness]     = useState(null);
  const [products,     setProducts]     = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [catFilter,    setCatFilter]    = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search,       setSearch]       = useState('');
  const [openProduct,  setOpenProduct]  = useState(null);
  const [cartOpen,     setCartOpen]     = useState(false);
  const [refresh,      setRefresh]      = useState(0);
  const {items,add,remove,update,clear,total,count} = useCart();

  useEffect(()=>{
    setLoading(true);
    fetch(`${API}/storefront/${slug}`)
      .then(r=>r.json())
      .then(d=>{ setBusiness(d.business); setProducts(d.products||[]); })
      .catch(console.error)
      .finally(()=>setLoading(false));
  },[slug,refresh]);

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4">
      <div className="w-14 h-14 border-4 border-[#0d7c6e] border-t-transparent rounded-full animate-spin"/>
      <p className="text-gray-400 font-semibold">Loading store…</p>
    </div>
  );
  if (!business) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center p-10"><Package size={56} className="text-gray-200 mx-auto mb-4"/><p className="text-gray-400 font-semibold text-lg">Store not found</p><a href="/" className="mt-4 inline-block text-[#0d7c6e] hover:underline text-sm">← Back to FundiPro</a></div>
    </div>
  );

  const cats     = ['all',...new Set(products.map(p=>p.category).filter(Boolean))];
  const statuses = ['all','in_stock','on_sale','booked','out_of_stock','sold'];
  let shown = products;
  if (catFilter!=='all')    shown = shown.filter(p=>p.category===catFilter);
  if (statusFilter!=='all') shown = shown.filter(p=>(p.status||'in_stock')===statusFilter);
  if (search.trim())        shown = shown.filter(p=>p.name.toLowerCase().includes(search.toLowerCase())||p.description?.toLowerCase().includes(search.toLowerCase()));

  const available = products.filter(p=>p.status==='in_stock'||p.status==='on_sale').length;
  const hpCount   = products.filter(p=>p.hire_purchase_enabled).length;
  const featured  = products.filter(p=>p.status==='on_sale'||p.status==='in_stock').slice(0,3);

  return (
    <div className="min-h-screen bg-gray-50 font-sans">

      {/* ── STICKY NAVBAR ── */}
      <nav className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-xl bg-[#0d7c6e] flex items-center justify-center text-white font-black text-sm shrink-0 shadow-sm">
              {(business.business_name||'F').charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="font-black text-gray-900 text-sm truncate leading-none">{business.business_name}</p>
              <p className="text-xs text-gray-400 capitalize truncate">{business.category} · {business.location}</p>
            </div>
          </div>

          {/* Search — hidden on very small screens */}
          <div className="hidden sm:flex flex-1 max-w-sm relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
            <input value={search} onChange={e=>setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0d7c6e]/20 focus:bg-white border border-transparent focus:border-[#0d7c6e]/30 transition"
              placeholder="Search products…"/>
          </div>

          {/* Cart */}
          <button onClick={()=>setCartOpen(true)}
            className="relative flex items-center gap-2 px-4 py-2.5 bg-[#0d7c6e] text-white rounded-xl hover:bg-[#0a6b5e] transition font-bold text-sm shadow-sm hover:shadow-md">
            <ShoppingCart size={17}/>
            <span className="hidden md:inline">Cart</span>
            {count>0 && <span className="absolute -top-2 -right-2 w-5 h-5 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center shadow">{count}</span>}
          </button>
        </div>

        {/* Mobile search */}
        <div className="sm:hidden px-4 pb-3">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
            <input value={search} onChange={e=>setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0d7c6e]/20"
              placeholder="Search products…"/>
          </div>
        </div>
      </nav>

      {/* ── HERO BANNER ── */}
      <header className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0d7c6e] via-[#0a6b5e] to-[#084d47]"/>
        <div className="absolute inset-0 opacity-10" style={{backgroundImage:'repeating-linear-gradient(45deg, white 0, white 1px, transparent 0, transparent 50%)', backgroundSize:'20px 20px'}}/>
        <div className="relative max-w-7xl mx-auto px-4 md:px-8 py-12 md:py-20">
          <div className="flex items-center gap-6 md:gap-8">
            <div className="w-20 h-20 md:w-28 md:h-28 rounded-3xl bg-white/10 border-2 border-white/20 flex items-center justify-center text-4xl md:text-5xl font-black text-white shrink-0 shadow-xl">
              {(business.business_name||'F').charAt(0)}
            </div>
            <div>
              <p className="text-teal-300 text-xs font-black uppercase tracking-widest mb-1">Official Store</p>
              <h1 className="text-3xl md:text-5xl font-black text-white leading-tight">{business.business_name}</h1>
              <p className="text-teal-200 capitalize mt-2 text-sm md:text-base">{business.category} · {business.location}</p>
              <div className="flex gap-1 mt-3">{[1,2,3,4,5].map(s=><Star key={s} size={14} className="fill-amber-400 text-amber-400"/>)}</div>
            </div>
          </div>

          {/* Stats row */}
          <div className="flex gap-4 mt-8 flex-wrap">
            {[
              { n:products.length, l:'Products' },
              { n:available,       l:'Available' },
              ...(hpCount>0 ? [{ n:hpCount, l:'HP Options' }] : []),
            ].map(s=>(
              <div key={s.l} className="bg-white/10 border border-white/20 backdrop-blur-sm rounded-2xl px-5 py-3 text-center">
                <p className="text-2xl font-black text-white">{s.n}</p>
                <p className="text-teal-200 text-xs mt-0.5 font-semibold">{s.l}</p>
              </div>
            ))}
          </div>

          {/* Trust badges */}
          <div className="flex gap-4 mt-6 flex-wrap">
            {[{i:Shield,t:'Secure Orders'},{i:Truck,t:'Custom Delivery'},{i:RefreshCw,t:'Quality Guarantee'}].map(({i:Icon,t})=>(
              <div key={t} className="flex items-center gap-2 bg-white/10 rounded-xl px-3 py-2">
                <Icon size={13} className="text-teal-300"/>
                <span className="text-teal-100 text-xs font-semibold">{t}</span>
              </div>
            ))}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">

        {/* ── FEATURED SECTION ── */}
        {featured.length > 0 && !search && catFilter==='all' && statusFilter==='all' && (
          <div className="mb-10">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl font-black text-gray-900">Featured Products</h2>
                <p className="text-sm text-gray-400 mt-0.5">Handpicked for you</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {featured.map(p=>(
                <div key={p.id} onClick={()=>setOpenProduct(p)}
                  className="relative cursor-pointer rounded-3xl overflow-hidden group h-48 md:h-56 shadow-md hover:shadow-xl transition-shadow">
                  <div className="absolute inset-0">
                    {p.photo_url ? <img src={p.photo_url} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"/>
                      : <div className="w-full h-full bg-gradient-to-br from-[#0d7c6e] to-[#084d47] flex items-center justify-center"><Package size={48} className="text-white/30"/></div>}
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"/>
                  <div className="absolute bottom-0 left-0 right-0 p-5">
                    <p className="text-white font-black text-lg leading-tight">{p.name}</p>
                    <p className="text-white/80 text-sm font-semibold mt-1">KES {Number(p.price).toLocaleString()}</p>
                  </div>
                  {p.status==='on_sale' && <span className="absolute top-4 left-4 bg-rose-500 text-white text-xs font-black px-3 py-1 rounded-full shadow">ON SALE</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── FILTERS ── */}
        <div className="bg-white rounded-2xl border border-gray-200 p-4 mb-6 space-y-3 shadow-sm">
          {cats.length>1 && (
            <div className="flex gap-2 flex-wrap">
              {cats.map(c=>(
                <button key={c} onClick={()=>setCatFilter(c)}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wide transition
                    ${catFilter===c?'bg-[#0d7c6e] text-white shadow-sm':'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                  {c==='all'?'All Categories':c}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-2 flex-wrap">
            {statuses.filter(f=>f==='all'||products.some(p=>(p.status||'in_stock')===f)).map(f=>(
              <button key={f} onClick={()=>setStatusFilter(f)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition capitalize
                  ${statusFilter===f?'bg-gray-900 text-white':'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                {f==='all'?'All Status':f.replace('_',' ')}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>{shown.length} product{shown.length!==1?'s':''} found</span>
            {(search||catFilter!=='all'||statusFilter!=='all') && (
              <button onClick={()=>{setSearch('');setCatFilter('all');setStatusFilter('all');}} className="text-[#0d7c6e] font-bold hover:underline">Clear filters</button>
            )}
          </div>
        </div>

        {/* ── PRODUCTS GRID ── */}
        {shown.length===0 ? (
          <div className="py-24 text-center bg-white rounded-3xl border border-gray-200">
            <Package size={56} className="text-gray-200 mx-auto mb-4"/>
            <p className="text-gray-500 font-black text-lg">No products found</p>
            <p className="text-gray-400 text-sm mt-1">Try changing your filters</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
            {shown.map(p=>(
              <ProductCard key={p.id} product={p}
                onOpen={setOpenProduct}
                onAdd={(p,q)=>{ add(p,q); setCartOpen(true); }}/>
            ))}
          </div>
        )}
      </div>

      {/* ── FOOTER ── */}
      <footer className="bg-[#0e1a18] text-white mt-20">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <div>
              <h3 className="font-black text-xl mb-1">{business.business_name}</h3>
              <p className="text-gray-400 text-sm capitalize mb-4">{business.category} · {business.location}</p>
              {business.description && <p className="text-gray-400 text-sm leading-relaxed">{business.description}</p>}
            </div>
            <div>
              <h4 className="font-black text-sm uppercase tracking-widest text-gray-400 mb-4">Quick Links</h4>
              <ul className="space-y-2 text-sm text-gray-300">
                <li><button onClick={()=>setCatFilter('all')} className="hover:text-white transition">All Products</button></li>
                <li><button onClick={()=>setStatusFilter('on_sale')} className="hover:text-white transition">On Sale</button></li>
                <li><button onClick={()=>setStatusFilter('in_stock')} className="hover:text-white transition">In Stock</button></li>
                {hpCount>0 && <li><span className="text-amber-400 font-semibold">{hpCount} products with Hire Purchase</span></li>}
              </ul>
            </div>
            <div>
              <h4 className="font-black text-sm uppercase tracking-widest text-gray-400 mb-4">Powered By</h4>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-[#0d7c6e] flex items-center justify-center text-white font-black text-xs">F</div>
                <span className="font-black text-[#0d7c6e]">FundiPro</span>
              </div>
              <p className="text-gray-400 text-xs leading-relaxed">Business platform for African tradespeople</p>
              <a href="mailto:andrewwekesa675@gmail.com" className="flex items-center gap-2 mt-3 text-gray-400 hover:text-white transition text-xs">
                <Mail size={13}/> andrewwekesa675@gmail.com
              </a>
              <div className="mt-4 pt-4 border-t border-white/10">
                <p className="text-gray-500 text-xs">© 2026 FundiPro. All rights reserved.</p>
                <a href="/register" className="text-[#0d7c6e] hover:text-teal-400 transition text-xs font-bold mt-1 inline-block">Want your own store? Join FundiPro →</a>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Modals */}
      {openProduct && <ProductModal product={openProduct} slug={slug} cart={items} onClose={()=>setOpenProduct(null)} onAdd={(p,q)=>{ add(p,q); setOpenProduct(null); setCartOpen(true); }}/>}
      {cartOpen && <CartDrawer cart={items} update={update} remove={remove} total={total} count={count} slug={slug} onClose={()=>setCartOpen(false)} onDone={()=>{ clear(); setRefresh(r=>r+1); }}/>}
    </div>
  );
}
