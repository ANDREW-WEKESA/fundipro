import { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2, X, CheckCheck, Tag } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || window.location.origin + '/api';
const inp = 'w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#0d7c6e] bg-white';

const CATEGORIES = ['Materials', 'Labour', 'Hardware', 'Transport', 'Services', 'General'];

// Pre-filled suggestions by trade
const SUGGESTIONS = {
  carpenter: [
    { name:'Timber (Hardwood)', unit:'per foot', price:300, category:'Materials' },
    { name:'Timber (Softwood)', unit:'per foot', price:150, category:'Materials' },
    { name:'Plywood (4×8 sheet)', unit:'per sheet', price:2500, category:'Materials' },
    { name:'Nails / Screws', unit:'per packet', price:200, category:'Materials' },
    { name:'Wood Glue', unit:'per bottle', price:350, category:'Materials' },
    { name:'Wood Varnish', unit:'per litre', price:800, category:'Materials' },
    { name:'Door Hinges', unit:'per pair', price:250, category:'Hardware' },
    { name:'Door Lock / Handle', unit:'per set', price:1200, category:'Hardware' },
    { name:'Labour - Furniture Making', unit:'per job', price:null, category:'Labour', price_varies:true },
    { name:'Labour - Cabinet Fitting', unit:'per job', price:null, category:'Labour', price_varies:true },
    { name:'Labour - Door Fitting', unit:'per door', price:null, category:'Labour', price_varies:true },
    { name:'Delivery', unit:'per trip', price:null, category:'Transport', price_varies:true },
  ],
  welder: [
    { name:'Steel Rod (12mm)', unit:'per kg', price:180, category:'Materials' },
    { name:'Welding Rods', unit:'per kg', price:350, category:'Materials' },
    { name:'Iron Sheet', unit:'per sheet', price:2800, category:'Materials' },
    { name:'Steel Pipe', unit:'per metre', price:450, category:'Materials' },
    { name:'Grinding Disc', unit:'each', price:150, category:'Materials' },
    { name:'Labour - Gate Making', unit:'per job', price:null, category:'Labour', price_varies:true },
    { name:'Labour - Grills / Window Bars', unit:'per sq.m', price:null, category:'Labour', price_varies:true },
    { name:'Labour - Welding Repair', unit:'per job', price:null, category:'Labour', price_varies:true },
    { name:'Delivery', unit:'per trip', price:null, category:'Transport', price_varies:true },
  ],
  tailor: [
    { name:'Fabric (Cotton)', unit:'per metre', price:350, category:'Materials' },
    { name:'Fabric (Linen)', unit:'per metre', price:600, category:'Materials' },
    { name:'Thread', unit:'per spool', price:80, category:'Materials' },
    { name:'Buttons / Zip', unit:'per set', price:100, category:'Materials' },
    { name:'Lining Material', unit:'per metre', price:200, category:'Materials' },
    { name:'Sewing - Dress', unit:'per piece', price:null, category:'Labour', price_varies:true },
    { name:'Sewing - Suit / Shirt', unit:'per piece', price:null, category:'Labour', price_varies:true },
    { name:'Alterations', unit:'per item', price:null, category:'Labour', price_varies:true },
    { name:'Uniform Sewing', unit:'per piece', price:null, category:'Labour', price_varies:true },
  ],
  salon: [
    { name:'Haircut (Men)', unit:'per session', price:200, category:'Services' },
    { name:'Haircut (Women)', unit:'per session', price:300, category:'Services' },
    { name:'Braiding', unit:'per session', price:null, category:'Services', price_varies:true },
    { name:'Hair Relaxer', unit:'per session', price:800, category:'Services' },
    { name:'Shaving', unit:'per session', price:150, category:'Services' },
    { name:'Hair Wash', unit:'per session', price:200, category:'Services' },
    { name:'Pedicure / Manicure', unit:'per session', price:500, category:'Services' },
  ],
  mechanic: [
    { name:'Engine Oil', unit:'per litre', price:600, category:'Materials' },
    { name:'Oil Filter', unit:'each', price:800, category:'Materials' },
    { name:'Brake Pads', unit:'per set', price:1500, category:'Materials' },
    { name:'Battery', unit:'each', price:8000, category:'Materials' },
    { name:'Labour - Service (minor)', unit:'per job', price:1500, category:'Labour' },
    { name:'Labour - Service (major)', unit:'per job', price:null, category:'Labour', price_varies:true },
    { name:'Labour - Suspension Repair', unit:'per job', price:null, category:'Labour', price_varies:true },
    { name:'Towing', unit:'per trip', price:null, category:'Transport', price_varies:true },
  ],
  default: [
    { name:'Labour - Basic Work', unit:'per job', price:null, category:'Labour', price_varies:true },
    { name:'Materials', unit:'varies', price:null, category:'Materials', price_varies:true },
    { name:'Transport', unit:'per trip', price:null, category:'Transport', price_varies:true },
    { name:'Consultation', unit:'per session', price:500, category:'Services' },
  ],
};

function Field({ label, children, required }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1.5">{label}{required && <span className="text-red-400 ml-0.5">*</span>}</label>
      {children}
    </div>
  );
}

export default function Services() {
  const [services,  setServices]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [showForm,  setShowForm]  = useState(false);
  const [editing,   setEditing]   = useState(null);
  const [saving,    setSaving]    = useState(false);
  const [catFilter, setCatFilter] = useState('All');
  const [form, setForm] = useState({ name:'', description:'', unit:'', price:'', price_varies:false, category:'General' });
  const token = localStorage.getItem('token');
  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  function load() {
    setLoading(true);
    fetch(`${API}/fundi/services`, { headers:{ Authorization:`Bearer ${token}` } })
      .then(r=>r.json()).then(d=>setServices(d.services||[])).catch(console.error).finally(()=>setLoading(false));
  }
  useEffect(()=>{ load(); }, []);

  async function save() {
    if (!form.name) return;
    setSaving(true);
    try {
      const url    = editing ? `${API}/fundi/services/${editing.id}` : `${API}/fundi/services`;
      const method = editing ? 'PUT' : 'POST';
      await fetch(url, { method, headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` }, body: JSON.stringify(form) });
      load(); closeForm();
    } finally { setSaving(false); }
  }

  async function del(id) {
    if (!confirm('Remove this service?')) return;
    await fetch(`${API}/fundi/services/${id}`, { method:'DELETE', headers:{ Authorization:`Bearer ${token}` } });
    setServices(services.filter(s=>s.id!==id));
  }

  async function addSuggestion(s) {
    await fetch(`${API}/fundi/services`, { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` }, body: JSON.stringify(s) });
    load();
  }

  function openEdit(svc) {
    setEditing(svc);
    setForm({ name:svc.name, description:svc.description||'', unit:svc.unit||'', price:svc.price||'', price_varies:!!svc.price_varies, category:svc.category||'General' });
    setShowForm(true);
  }

  function closeForm() { setShowForm(false); setEditing(null); setForm({ name:'', description:'', unit:'', price:'', price_varies:false, category:'General' }); }

  // Group services by category
  const cats = ['All', ...new Set(services.map(s=>s.category||'General'))];
  const shown = catFilter==='All' ? services : services.filter(s=>(s.category||'General')===catFilter);

  const grouped = cats.filter(c=>c!=='All').reduce((acc,cat)=>{
    const items = services.filter(s=>(s.category||'General')===cat);
    if (items.length) acc[cat] = items;
    return acc;
  }, {});

  // Get trade-specific suggestions not yet added
  const userData = JSON.parse(localStorage.getItem('user')||'{}');

  return (
    <div className="space-y-5 pb-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Services & Price List</h2>
          <p className="text-xs text-gray-400 mt-0.5">Your rates shown on your storefront</p>
        </div>
        <button onClick={()=>{ setEditing(null); setShowForm(true); }}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#0d7c6e] text-white text-sm font-semibold rounded-xl hover:bg-[#0a6b5e] transition">
          <Plus size={14}/> Add Service
        </button>
      </div>

      {/* Add / Edit form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-gray-900">{editing ? 'Edit Service' : 'New Service / Item'}</h3>
            <button onClick={closeForm} className="text-gray-400 hover:text-gray-600"><X size={18}/></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Name" required>
              <input className={inp} value={form.name} onChange={e=>set('name',e.target.value)} placeholder="e.g. Timber (Hardwood)"/>
            </Field>
            <Field label="Category">
              <select className={inp} value={form.category} onChange={e=>set('category',e.target.value)}>
                {CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Unit (e.g. per foot, per job)">
              <input className={inp} value={form.unit} onChange={e=>set('unit',e.target.value)} placeholder="per foot"/>
            </Field>
            <Field label="Description (optional)">
              <input className={inp} value={form.description} onChange={e=>set('description',e.target.value)} placeholder="Details about this item"/>
            </Field>
          </div>

          {/* Price toggle */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
            <label className="flex items-center gap-3 cursor-pointer select-none">
              <div onClick={()=>set('price_varies',!form.price_varies)}
                className={`w-10 h-6 rounded-full flex items-center px-0.5 transition ${form.price_varies?'bg-amber-400':'bg-gray-300'}`}>
                <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${form.price_varies?'translate-x-4':'translate-x-0'}`}/>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-800">Price varies per job</p>
                <p className="text-xs text-gray-400">Shows "Contact for price" on storefront</p>
              </div>
            </label>
            {!form.price_varies && (
              <Field label="Price (KES)">
                <input type="number" className={inp} value={form.price} onChange={e=>set('price',e.target.value)} placeholder="0"/>
              </Field>
            )}
          </div>

          <div className="flex gap-2">
            <button onClick={save} disabled={saving||!form.name}
              className="flex-1 py-3 bg-[#0d7c6e] text-white text-sm font-semibold rounded-xl hover:bg-[#0a6b5e] transition disabled:opacity-50">
              {saving?'Saving…':editing?'Save Changes':'Add to List'}
            </button>
            <button onClick={closeForm} className="px-5 py-3 bg-gray-100 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-200 transition">Cancel</button>
          </div>
        </div>
      )}

      {/* Category filter */}
      {cats.length > 2 && (
        <div className="flex gap-1.5 flex-wrap">
          {cats.map(c=>(
            <button key={c} onClick={()=>setCatFilter(c)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-full transition ${catFilter===c?'bg-[#0d7c6e] text-white':'bg-white border border-gray-200 text-gray-500 hover:border-[#0d7c6e]'}`}>
              {c}
            </button>
          ))}
        </div>
      )}

      {/* Services table */}
      {loading ? (
        <div className="py-12 flex justify-center"><div className="w-8 h-8 border-4 border-[#0d7c6e] border-t-transparent rounded-full animate-spin"/></div>
      ) : services.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-300 py-14 text-center">
          <Tag size={32} className="text-gray-300 mx-auto mb-3"/>
          <p className="text-sm text-gray-500 font-medium">No services listed yet</p>
          <p className="text-xs text-gray-400 mt-1">Add what you offer and your rates</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          {/* Desktop table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-xs text-gray-400 uppercase tracking-wide border-b border-gray-100">
                  <th className="text-left px-5 py-3">Service / Item</th>
                  <th className="text-left px-5 py-3">Category</th>
                  <th className="text-left px-5 py-3">Unit</th>
                  <th className="text-right px-5 py-3">Price (KES)</th>
                  <th className="px-5 py-3"/>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {shown.map(svc=>(
                  <tr key={svc.id} className="hover:bg-gray-50 transition">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-gray-900">{svc.name}</p>
                      {svc.description && <p className="text-xs text-gray-400 mt-0.5">{svc.description}</p>}
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full font-medium">{svc.category||'General'}</span>
                    </td>
                    <td className="px-5 py-3 text-gray-500 text-xs">{svc.unit||'—'}</td>
                    <td className="px-5 py-3 text-right">
                      {svc.price_varies
                        ? <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-1 rounded-full">Varies</span>
                        : <span className="font-bold text-[#0d7c6e]">KES {Number(svc.price||0).toLocaleString()}</span>
                      }
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        <button onClick={()=>openEdit(svc)} className="p-1.5 text-gray-400 hover:text-[#0d7c6e] transition"><Edit2 size={14}/></button>
                        <button onClick={()=>del(svc.id)} className="p-1.5 text-gray-400 hover:text-red-500 transition"><Trash2 size={14}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="sm:hidden divide-y divide-gray-100">
            {shown.map(svc=>(
              <div key={svc.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 text-sm truncate">{svc.name}</p>
                  <p className="text-xs text-gray-400">{svc.category} · {svc.unit||'—'}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {svc.price_varies
                    ? <span className="text-xs font-semibold text-amber-600">Varies</span>
                    : <span className="font-bold text-[#0d7c6e] text-sm">KES {Number(svc.price||0).toLocaleString()}</span>
                  }
                  <button onClick={()=>openEdit(svc)} className="p-1.5 text-gray-400 hover:text-[#0d7c6e]"><Edit2 size={13}/></button>
                  <button onClick={()=>del(svc.id)} className="p-1.5 text-gray-400 hover:text-red-500"><Trash2 size={13}/></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Summary */}
      {services.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-teal-700">{services.length}</p>
            <p className="text-xs text-teal-500 mt-1">Total Items</p>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-amber-700">{services.filter(s=>s.price_varies).length}</p>
            <p className="text-xs text-amber-500 mt-1">Price Varies</p>
          </div>
        </div>
      )}
    </div>
  );
}
