import { useState, useEffect } from 'react';
import { User, Store, Bell, Key, CheckCircle2, AlertTriangle } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || window.location.origin + '/api';
const inp = 'w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#0d7c6e] bg-white';

const TRADES = ['carpenter','welder','tailor','salon','mechanic','caterer','photographer','coffin_maker','electrician','plumber'];

function Section({ icon: Icon, title, children }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
      <h3 className="font-bold text-gray-900 flex items-center gap-2"><Icon size={16} className="text-[#0d7c6e]"/>{title}</h3>
      {children}
    </div>
  );
}
function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

export default function Settings() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const [msg,     setMsg]     = useState('');
  const [form,    setForm]    = useState({});
  const token = localStorage.getItem('token');
  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  useEffect(()=>{
    fetch(`${API}/fundi/settings`, { headers:{ Authorization:`Bearer ${token}` } })
      .then(r=>r.json()).then(d=>{
        setData(d);
        setForm({
          full_name: d.user?.full_name||'',
          email: d.user?.email||'',
          phone: d.user?.phone||'',
          business_name: d.business?.business_name||'',
          category: d.business?.category||'carpenter',
          town: d.business?.town||'',
          county: d.business?.county||'',
          description: d.business?.description||'',
          notification_email: d.settings?.notification_email||'',
          whatsapp_number: d.settings?.whatsapp_number||'',
          store_description: d.settings?.store_description||'',
          store_banner_url: d.settings?.store_banner_url||'',
          new_password: '',
          confirm_password: '',
        });
      }).catch(console.error).finally(()=>setLoading(false));
  }, []);

  async function save() {
    if (form.new_password && form.new_password !== form.confirm_password) { setMsg('❌ Passwords do not match'); return; }
    setSaving(true); setMsg('');
    try {
      const res  = await fetch(`${API}/fundi/settings`, { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` }, body: JSON.stringify(form) });
      const data = await res.json();
      if (data.success) setMsg('✓ Settings saved');
      else setMsg('❌ ' + (data.error||'Failed'));
    } finally { setSaving(false); }
  }

  if (loading) return <div className="py-16 flex justify-center"><div className="w-8 h-8 border-4 border-[#0d7c6e] border-t-transparent rounded-full animate-spin"/></div>;

  return (
    <div className="space-y-4 pb-8">
      <h2 className="text-lg font-bold text-gray-900">Settings</h2>

      {msg && (
        <div className={`px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2 ${msg.startsWith('✓')?'bg-green-50 text-green-700 border border-green-200':'bg-red-50 text-red-600 border border-red-200'}`}>
          {msg.startsWith('✓')?<CheckCircle2 size={15}/>:<AlertTriangle size={15}/>}{msg}
        </div>
      )}

      <Section icon={User} title="Personal Info">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Full Name"><input className={inp} value={form.full_name} onChange={e=>set('full_name',e.target.value)}/></Field>
          <Field label="Phone"><input className={inp} value={form.phone} readOnly placeholder="Cannot change phone"/></Field>
          <Field label="Email"><input type="email" className={inp} value={form.email} onChange={e=>set('email',e.target.value)}/></Field>
        </div>
      </Section>

      <Section icon={Store} title="Business Info">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Business Name"><input className={inp} value={form.business_name} onChange={e=>set('business_name',e.target.value)}/></Field>
          <Field label="Trade">
            <select className={inp} value={form.category} onChange={e=>set('category',e.target.value)}>
              {TRADES.map(t=><option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
            </select>
          </Field>
          <Field label="Town"><input className={inp} value={form.town} onChange={e=>set('town',e.target.value)}/></Field>
          <Field label="County"><input className={inp} value={form.county} onChange={e=>set('county',e.target.value)}/></Field>
        </div>
        <Field label="Business Description (shown on storefront)">
          <textarea className={inp} rows={3} value={form.description} onChange={e=>set('description',e.target.value)} placeholder="Tell customers what you do…"/>
        </Field>
        <Field label="Store Banner Image URL">
          <input className={inp} value={form.store_banner_url} onChange={e=>set('store_banner_url',e.target.value)} placeholder="https://…/banner.jpg"/>
        </Field>
        <Field label="WhatsApp Number (for customer inquiries)">
          <input className={inp} value={form.whatsapp_number} onChange={e=>set('whatsapp_number',e.target.value)} placeholder="+254 7XX XXX XXX"/>
        </Field>
      </Section>

      <Section icon={Bell} title="Notifications">
        <Field label="Notification Email (get emailed on new orders)">
          <input type="email" className={inp} value={form.notification_email} onChange={e=>set('notification_email',e.target.value)} placeholder="your@email.com"/>
        </Field>
      </Section>

      <Section icon={Key} title="Change Password">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="New Password (leave blank to keep current)">
            <input type="password" className={inp} value={form.new_password} onChange={e=>set('new_password',e.target.value)} placeholder="Min 4 characters"/>
          </Field>
          <Field label="Confirm Password">
            <input type="password" className={inp} value={form.confirm_password} onChange={e=>set('confirm_password',e.target.value)} placeholder="Repeat password"/>
          </Field>
        </div>
      </Section>

      <button onClick={save} disabled={saving}
        className="w-full py-3.5 bg-[#0d7c6e] text-white font-bold rounded-2xl hover:bg-[#0a6b5e] transition disabled:opacity-50 text-sm">
        {saving ? 'Saving…' : 'Save All Settings'}
      </button>
    </div>
  );
}
