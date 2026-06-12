import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Send } from 'lucide-react';
import { LogoFull } from '../components/Logo';

const API = import.meta.env.VITE_API_URL || window.location.origin + '/api';
const inp = 'w-full px-4 py-3 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#0d7c6e]';
const TRADES = ['Carpenter','Welder','Tailor','Salon / Barber','Mechanic','Caterer','Photographer','Coffin Maker','Electrician','Plumber','Other'];

export default function RequestAccount() {
  const [form, setForm]    = useState({ full_name:'', phone:'', email:'', trade:'Carpenter', town:'', message:'' });
  const [sent, setSent]    = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]  = useState('');
  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  async function submit(e) {
    e.preventDefault(); setError('');
    if (!form.full_name || !form.phone) { setError('Name and phone are required'); return; }
    setLoading(true);
    try {
      const res  = await fetch(`${API}/request-account`, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(form) });
      const data = await res.json();
      if (data.success) setSent(true);
      else setError(data.error || 'Failed to send request');
    } catch { setError('Network error — please try again'); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-[#0d7c6e] text-white px-4 py-5">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <LogoFull className="[&_span]:text-white [&_span:last-child]:text-[#c9a84c]"/>
          <Link to="/login" className="text-sm text-teal-100 hover:text-white font-medium">Sign In</Link>
        </div>
      </header>

      <main className="flex-1 flex items-start justify-center px-4 py-10">
        <div className="w-full max-w-lg">
          {sent ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center shadow-sm">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 size={32} className="text-green-600"/>
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Request Sent!</h2>
              <p className="text-sm text-gray-500 mb-6">Andrew will review your request and set up your account. You'll be contacted on <b>{form.phone}</b>.</p>
              <Link to="/login" className="inline-block px-6 py-3 bg-[#0d7c6e] text-white font-semibold rounded-xl hover:bg-[#0a6b5e] transition text-sm">Back to Login</Link>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-xl font-bold text-gray-900 mb-1">Request an Account</h2>
              <p className="text-sm text-gray-400 mb-6">Fill this form and Andrew will create your FundiPro account and contact you.</p>

              {error && <div className="mb-4 px-4 py-3 bg-red-50 border-l-4 border-red-400 rounded-lg text-sm text-red-600">{error}</div>}

              <form onSubmit={submit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Full Name <span className="text-red-400">*</span></label>
                    <input className={inp} value={form.full_name} onChange={e=>set('full_name',e.target.value)} placeholder="John Kariuki"/>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Phone Number <span className="text-red-400">*</span></label>
                    <input className={inp} value={form.phone} onChange={e=>set('phone',e.target.value)} placeholder="+254 7XX XXX XXX"/>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Email (optional)</label>
                    <input type="email" className={inp} value={form.email} onChange={e=>set('email',e.target.value)} placeholder="john@example.com"/>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Your Trade</label>
                    <select className={inp+' bg-white'} value={form.trade} onChange={e=>set('trade',e.target.value)}>
                      {TRADES.map(t=><option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Town / Location</label>
                    <input className={inp} value={form.town} onChange={e=>set('town',e.target.value)} placeholder="e.g. Kisii, Nairobi, Mombasa"/>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Message (optional)</label>
                  <textarea className={inp} rows={3} value={form.message} onChange={e=>set('message',e.target.value)} placeholder="Tell us about your business…"/>
                </div>
                <button type="submit" disabled={loading}
                  className="w-full py-3.5 bg-[#0d7c6e] text-white font-bold rounded-xl hover:bg-[#0a6b5e] transition disabled:opacity-50 flex items-center justify-center gap-2 text-sm">
                  {loading ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>Sending…</> : <><Send size={16}/>Send Request</>}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t text-center space-y-1">
                <p className="text-xs text-gray-400">Already have an account? <Link to="/login" className="text-[#0d7c6e] font-semibold hover:underline">Sign In</Link></p>
                <p className="text-xs text-gray-400">Want to self-register? <Link to="/register" className="text-[#0d7c6e] font-semibold hover:underline">Register here</Link></p>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="border-t border-gray-200 py-5 px-4">
        <div className="max-w-lg mx-auto text-center space-y-1">
          <p className="text-xs text-gray-500">© 2026 FundiPro. All rights reserved.</p>
          <p className="text-xs text-gray-400">Built by Andrew Wekesa · <a href="mailto:andrewwekesa675@gmail.com" className="text-[#0d7c6e] hover:underline">andrewwekesa675@gmail.com</a></p>
        </div>
      </footer>
    </div>
  );
}
