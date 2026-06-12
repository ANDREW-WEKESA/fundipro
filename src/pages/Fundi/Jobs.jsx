import { useState, useEffect } from 'react';
import { Plus, Trash2, CheckCircle2, Clock, AlertCircle, RefreshCw, X, FileText } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || window.location.origin + '/api';
const inp = 'w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#0d7c6e] bg-white';

const STATUS = {
  pending:    { label:'Pending',     bg:'bg-amber-100', text:'text-amber-700',  icon: AlertCircle  },
  in_progress:{ label:'In Progress', bg:'bg-blue-100',  text:'text-blue-700',   icon: RefreshCw    },
  completed:  { label:'Completed',   bg:'bg-green-100', text:'text-green-700',  icon: CheckCircle2 },
  cancelled:  { label:'Cancelled',   bg:'bg-red-100',   text:'text-red-500',    icon: X            },
};

function StatusBadge({ status }) {
  const s = STATUS[status] || STATUS.pending;
  const Icon = s.icon;
  return <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${s.bg} ${s.text}`}><Icon size={11}/>{s.label}</span>;
}

function Field({ label, children, required }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1.5">{label}{required && <span className="text-red-400 ml-0.5">*</span>}</label>
      {children}
    </div>
  );
}

export default function Jobs() {
  const [jobs,      setJobs]      = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [showForm,  setShowForm]  = useState(false);
  const [selected,  setSelected]  = useState(null);
  const [filter,    setFilter]    = useState('all');
  const [saving,    setSaving]    = useState(false);
  const [form, setForm] = useState({ title:'', description:'', quote_amount:'', start_date:'', end_date:'', status:'pending', amount_paid:'', payment_method:'cash', notes:'', invoice_number:'' });
  const token = localStorage.getItem('token');
  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  function load() {
    setLoading(true);
    fetch(`${API}/fundi/jobs`, { headers:{ Authorization:`Bearer ${token}` } })
      .then(r=>r.json()).then(d=>setJobs(d.jobs||[])).catch(console.error).finally(()=>setLoading(false));
  }
  useEffect(()=>{ load(); }, []);

  async function save() {
    if (!form.title) return;
    setSaving(true);
    try {
      if (selected) {
        await fetch(`${API}/fundi/jobs/${selected.id}`, { method:'PATCH', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` }, body: JSON.stringify({...form, title: selected.title}) });
      } else {
        await fetch(`${API}/fundi/jobs`, { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` }, body: JSON.stringify(form) });
      }
      load(); setShowForm(false); setSelected(null);
      setForm({ title:'', description:'', quote_amount:'', start_date:'', end_date:'', status:'pending', amount_paid:'', payment_method:'cash', notes:'', invoice_number:'' });
    } finally { setSaving(false); }
  }

  async function del(id) {
    if (!confirm('Delete this job?')) return;
    await fetch(`${API}/fundi/jobs/${id}`, { method:'DELETE', headers:{ Authorization:`Bearer ${token}` } });
    load();
  }

  function openEdit(job) {
    setSelected(job);
    setForm({ title:job.title||'', description:job.description||'', quote_amount:job.quote_amount||'', start_date:job.start_date?.split('T')[0]||'', end_date:job.end_date?.split('T')[0]||'', status:job.status||'pending', amount_paid:job.amount_paid||'', payment_method:job.payment_method||'cash', notes:job.notes||'', invoice_number:job.invoice_number||'' });
    setShowForm(true);
  }

  const filtered = filter==='all' ? jobs : jobs.filter(j=>j.status===filter);
  const totals = { pending: jobs.filter(j=>j.status==='pending').length, in_progress: jobs.filter(j=>j.status==='in_progress').length, completed: jobs.filter(j=>j.status==='completed').length };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">Jobs</h2>
        <button onClick={()=>{ setSelected(null); setShowForm(true); }}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#0d7c6e] text-white text-sm font-semibold rounded-xl hover:bg-[#0a6b5e] transition">
          <Plus size={14}/> New Job
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-center"><p className="text-xl font-bold text-amber-700">{totals.pending}</p><p className="text-xs text-amber-500">Pending</p></div>
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-center"><p className="text-xl font-bold text-blue-600">{totals.in_progress}</p><p className="text-xs text-blue-400">In Progress</p></div>
        <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-center"><p className="text-xl font-bold text-green-600">{totals.completed}</p><p className="text-xs text-green-400">Completed</p></div>
      </div>

      {/* Filter */}
      <div className="flex gap-1 flex-wrap">
        {['all','pending','in_progress','completed','cancelled'].map(f=>(
          <button key={f} onClick={()=>setFilter(f)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-full transition capitalize ${filter===f?'bg-[#0d7c6e] text-white':'bg-white border border-gray-200 text-gray-500 hover:border-[#0d7c6e]'}`}>
            {f==='all'?'All':f.replace('_',' ')}
          </button>
        ))}
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
          <div className="flex items-center justify-between"><h3 className="font-bold text-gray-900">{selected?'Edit Job':'New Job'}</h3><button onClick={()=>{ setShowForm(false); setSelected(null); }} className="text-gray-400 hover:text-gray-600"><X size={18}/></button></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Job Title" required><input className={inp} value={form.title} onChange={e=>set('title',e.target.value)} placeholder="e.g. Kitchen cabinet repair"/></Field>
            <Field label="Quote Amount (KES)"><input type="number" className={inp} value={form.quote_amount} onChange={e=>set('quote_amount',e.target.value)} placeholder="0"/></Field>
            <Field label="Start Date"><input type="date" className={inp} value={form.start_date} onChange={e=>set('start_date',e.target.value)}/></Field>
            <Field label="End Date"><input type="date" className={inp} value={form.end_date} onChange={e=>set('end_date',e.target.value)}/></Field>
          </div>
          <Field label="Description"><textarea className={inp} rows={2} value={form.description} onChange={e=>set('description',e.target.value)} placeholder="What needs to be done…"/></Field>
          {selected && (<>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <Field label="Status">
                <select className={inp} value={form.status} onChange={e=>set('status',e.target.value)}>
                  {Object.entries(STATUS).map(([v,{label}])=><option key={v} value={v}>{label}</option>)}
                </select>
              </Field>
              <Field label="Amount Paid (KES)"><input type="number" className={inp} value={form.amount_paid} onChange={e=>set('amount_paid',e.target.value)}/></Field>
              <Field label="Payment">
                <select className={inp} value={form.payment_method} onChange={e=>set('payment_method',e.target.value)}>
                  <option value="cash">Cash</option><option value="mpesa">M-Pesa</option><option value="bank">Bank</option>
                </select>
              </Field>
            </div>
            <Field label="Invoice Number"><input className={inp} value={form.invoice_number} onChange={e=>set('invoice_number',e.target.value)} placeholder="INV-001"/></Field>
            <Field label="Notes"><textarea className={inp} rows={2} value={form.notes} onChange={e=>set('notes',e.target.value)} placeholder="Additional notes…"/></Field>
          </>)}
          <div className="flex gap-2">
            <button onClick={save} disabled={saving||!form.title} className="flex-1 py-3 bg-[#0d7c6e] text-white text-sm font-semibold rounded-xl hover:bg-[#0a6b5e] transition disabled:opacity-50">{saving?'Saving…':selected?'Save Changes':'Create Job'}</button>
            <button onClick={()=>{ setShowForm(false); setSelected(null); }} className="px-5 py-3 bg-gray-100 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-200 transition">Cancel</button>
          </div>
        </div>
      )}

      {/* Jobs list */}
      {loading ? <div className="py-12 flex justify-center"><div className="w-8 h-8 border-4 border-[#0d7c6e] border-t-transparent rounded-full animate-spin"/></div>
        : filtered.length===0 ? (
          <div className="bg-white rounded-xl border border-dashed border-gray-300 py-16 text-center">
            <FileText size={32} className="text-gray-300 mx-auto mb-3"/>
            <p className="text-sm text-gray-400">No jobs yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(job=>(
              <div key={job.id} className="bg-white rounded-2xl border border-gray-200 p-4 hover:shadow-sm transition">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-900 truncate">{job.title}</p>
                    {job.client_name && <p className="text-xs text-gray-400">{job.client_name}</p>}
                    {job.description && <p className="text-xs text-gray-500 mt-1 line-clamp-1">{job.description}</p>}
                    <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
                      <span>Quote: <b className="text-gray-700">KES {Number(job.quote_amount||0).toLocaleString()}</b></span>
                      {job.amount_paid>0 && <span>Paid: <b className="text-green-600">KES {Number(job.amount_paid).toLocaleString()}</b></span>}
                      {job.start_date && <span>📅 {job.start_date?.split('T')[0]}</span>}
                      {job.invoice_number && <span className="flex items-center gap-1"><FileText size={10}/>{job.invoice_number}</span>}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <StatusBadge status={job.status}/>
                    <div className="flex gap-1">
                      <button onClick={()=>openEdit(job)} className="px-3 py-1.5 text-xs bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition">Edit</button>
                      <button onClick={()=>del(job.id)} className="px-2 py-1.5 text-xs bg-red-50 text-red-500 rounded-lg hover:bg-red-100 transition"><Trash2 size={12}/></button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
    </div>
  );
}
