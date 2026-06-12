import { useState, useEffect } from 'react';
import { Plus, Trash2, Receipt, X } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || window.location.origin + '/api';
const inp = 'w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#0d7c6e] bg-white';

const TYPES = ['rent','salary','materials','transport','utilities','equipment','marketing','food','other'];

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [filter,   setFilter]   = useState('all');
  const [form, setForm] = useState({ expense_type:'materials', description:'', amount:'' });
  const token = localStorage.getItem('token');
  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  function load() {
    setLoading(true);
    fetch(`${API}/fundi/expenses`, { headers:{ Authorization:`Bearer ${token}` } })
      .then(r=>r.json()).then(d=>setExpenses(d.expenses||[])).catch(console.error).finally(()=>setLoading(false));
  }
  useEffect(()=>{ load(); }, []);

  async function save() {
    if (!form.amount || !form.expense_type) return;
    setSaving(true);
    try {
      await fetch(`${API}/fundi/expenses`, { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` }, body: JSON.stringify(form) });
      load(); setShowForm(false); setForm({ expense_type:'materials', description:'', amount:'' });
    } finally { setSaving(false); }
  }

  async function del(id) {
    if (!confirm('Delete this expense?')) return;
    await fetch(`${API}/fundi/expenses/${id}`, { method:'DELETE', headers:{ Authorization:`Bearer ${token}` } });
    load();
  }

  const shown    = filter==='all' ? expenses : expenses.filter(e=>e.expense_type===filter);
  const total    = expenses.reduce((s,e)=>s+Number(e.amount),0);
  const thisMonth = expenses.filter(e=>e.expense_date?.startsWith(new Date().toISOString().slice(0,7))).reduce((s,e)=>s+Number(e.amount),0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">Expenses</h2>
        <button onClick={()=>setShowForm(true)} className="flex items-center gap-1.5 px-4 py-2 bg-[#0d7c6e] text-white text-sm font-semibold rounded-xl hover:bg-[#0a6b5e] transition">
          <Plus size={14}/> Add Expense
        </button>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-red-50 border border-red-200 rounded-xl p-4"><p className="text-xs text-red-400 font-semibold uppercase">This Month</p><p className="text-2xl font-bold text-red-600 mt-1">KES {thisMonth.toLocaleString()}</p></div>
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4"><p className="text-xs text-gray-400 font-semibold uppercase">All Time</p><p className="text-2xl font-bold text-gray-700 mt-1">KES {total.toLocaleString()}</p></div>
      </div>

      {/* Filter */}
      <div className="flex gap-1 flex-wrap">
        {['all',...TYPES].map(t=>(
          <button key={t} onClick={()=>setFilter(t)}
            className={`px-3 py-1 text-xs font-semibold rounded-full transition capitalize ${filter===t?'bg-[#0d7c6e] text-white':'bg-white border border-gray-200 text-gray-500 hover:border-[#0d7c6e]'}`}>
            {t}
          </button>
        ))}
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
          <div className="flex items-center justify-between"><h3 className="font-bold text-gray-900">Record Expense</h3><button onClick={()=>setShowForm(false)} className="text-gray-400 hover:text-gray-600"><X size={18}/></button></div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Type <span className="text-red-400">*</span></label>
              <select className={inp} value={form.expense_type} onChange={e=>set('expense_type',e.target.value)}>
                {TYPES.map(t=><option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Amount (KES) <span className="text-red-400">*</span></label>
              <input type="number" className={inp} value={form.amount} onChange={e=>set('amount',e.target.value)} placeholder="0"/>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Description</label>
            <input className={inp} value={form.description} onChange={e=>set('description',e.target.value)} placeholder="What was this for?"/>
          </div>
          <div className="flex gap-2">
            <button onClick={save} disabled={saving||!form.amount} className="flex-1 py-3 bg-[#0d7c6e] text-white text-sm font-semibold rounded-xl hover:bg-[#0a6b5e] transition disabled:opacity-50">{saving?'Saving…':'Record'}</button>
            <button onClick={()=>setShowForm(false)} className="px-5 py-3 bg-gray-100 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-200 transition">Cancel</button>
          </div>
        </div>
      )}

      {/* List */}
      {loading ? <div className="py-12 flex justify-center"><div className="w-8 h-8 border-4 border-[#0d7c6e] border-t-transparent rounded-full animate-spin"/></div>
        : shown.length===0 ? (
          <div className="bg-white rounded-xl border border-dashed border-gray-300 py-16 text-center">
            <Receipt size={32} className="text-gray-300 mx-auto mb-3"/>
            <p className="text-sm text-gray-400">No expenses recorded</p>
          </div>
        ) : (
          <div className="space-y-2">
            {shown.map(exp=>(
              <div key={exp.id} className="bg-white rounded-2xl border border-gray-200 px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center shrink-0"><Receipt size={16} className="text-red-400"/></div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900 capitalize">{exp.expense_type}</p>
                    <p className="text-xs text-gray-400">{exp.description||'—'} · {exp.expense_date?.split('T')[0]||'—'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <p className="font-bold text-red-600">KES {Number(exp.amount).toLocaleString()}</p>
                  <button onClick={()=>del(exp.id)} className="p-1.5 text-red-400 hover:text-red-600 transition"><Trash2 size={14}/></button>
                </div>
              </div>
            ))}
          </div>
        )}
    </div>
  );
}
