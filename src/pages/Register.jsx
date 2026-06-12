import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogoFull } from '../components/Logo';

const API = import.meta.env.VITE_API_URL || window.location.origin + '/api';

const TRADES = [
  ['carpenter',    'Carpenter'],
  ['welder',       'Welder'],
  ['tailor',       'Tailor'],
  ['salon',        'Salon / Barber'],
  ['mechanic',     'Mechanic'],
  ['caterer',      'Caterer'],
  ['photographer', 'Photographer'],
  ['coffin_maker', 'Coffin Maker'],
  ['electrician',  'Electrician'],
  ['plumber',      'Plumber'],
];

const inp = 'w-full px-4 py-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-[#0d7c6e] focus:ring-1 focus:ring-[#0d7c6e]';

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

export default function Register() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    full_name: '', phone: '', email: '', password: '',
    business_name: '', category: 'carpenter', town: 'Kisii', county: 'Kisii',
  });
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res  = await fetch(`${API}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, location: form.town }),
      });
      const data = await res.json();
      if (data.success) nav('/login');
      else setError(data.error || 'Registration failed');
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Teal header */}
      <div className="bg-[#0d7c6e] text-white py-8 flex flex-col items-center gap-2">
        <LogoFull light />
        <p className="text-teal-100 text-sm mt-1">Create your workshop account</p>
      </div>

      {/* Step indicator */}
      <div className="flex justify-center gap-2 py-5 bg-white border-b border-gray-100">
        {[1, 2].map(s => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition
              ${step >= s ? 'bg-[#0d7c6e] text-white' : 'bg-gray-200 text-gray-400'}`}>
              {s}
            </div>
            {s === 1 && <span className={`text-xs font-medium ${step >= 1 ? 'text-[#0d7c6e]' : 'text-gray-400'}`}>Personal</span>}
            {s === 2 && <span className={`text-xs font-medium ${step >= 2 ? 'text-[#0d7c6e]' : 'text-gray-400'}`}>Business</span>}
            {s < 2 && <div className={`w-10 h-0.5 ${step > s ? 'bg-[#0d7c6e]' : 'bg-gray-200'}`} />}
          </div>
        ))}
      </div>

      {/* Card */}
      <div className="flex-1 flex items-start justify-center px-4 py-8">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-gray-100 p-8">

          {error && (
            <div className="mb-5 px-4 py-3 bg-red-50 border-l-4 border-red-400 rounded text-sm text-red-600 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={submit} className="space-y-4">
            {/* Step 1 — Personal info */}
            {step === 1 && (
              <>
                <h2 className="text-lg font-bold text-gray-900 mb-1">Your Details</h2>
                <Field label="Full Name">
                  <input className={inp} value={form.full_name} onChange={e => set('full_name', e.target.value)} placeholder="John Kariuki" required />
                </Field>
                <Field label="Phone Number">
                  <input className={inp} value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+254 7XX XXX XXX" required />
                </Field>
                <Field label="Email (optional)">
                  <input type="email" className={inp} value={form.email} onChange={e => set('email', e.target.value)} placeholder="john@example.com" />
                </Field>
                <Field label="Password">
                  <input type="password" className={inp} value={form.password} onChange={e => set('password', e.target.value)} placeholder="At least 6 characters" required />
                </Field>
                <button
                  type="button"
                  onClick={() => {
                    if (!form.full_name || !form.phone || !form.password) { setError('Fill in all required fields'); return; }
                    setError(''); setStep(2);
                  }}
                  className="w-full py-3 bg-[#0d7c6e] text-white font-semibold rounded-lg hover:bg-[#0a6b5e] transition mt-2"
                >
                  Next →
                </button>
              </>
            )}

            {/* Step 2 — Business info */}
            {step === 2 && (
              <>
                <h2 className="text-lg font-bold text-gray-900 mb-1">Your Business</h2>
                <Field label="Business Name">
                  <input className={inp} value={form.business_name} onChange={e => set('business_name', e.target.value)} placeholder="Kariuki Carpentry" required />
                </Field>
                <Field label="Trade / Category">
                  <select className={inp + ' bg-white'} value={form.category} onChange={e => set('category', e.target.value)}>
                    {TRADES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Town">
                    <input className={inp} value={form.town} onChange={e => set('town', e.target.value)} placeholder="Kisii" />
                  </Field>
                  <Field label="County">
                    <input className={inp} value={form.county} onChange={e => set('county', e.target.value)} placeholder="Kisii" />
                  </Field>
                </div>
                <div className="flex gap-3 mt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="flex-1 py-3 bg-gray-100 text-gray-700 font-semibold rounded-lg hover:bg-gray-200 transition"
                  >
                    ← Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-3 bg-[#0d7c6e] text-white font-semibold rounded-lg hover:bg-[#0a6b5e] transition disabled:opacity-50"
                  >
                    {loading ? 'Creating…' : 'Create Account'}
                  </button>
                </div>
              </>
            )}
          </form>

          <div className="mt-6 text-center border-t pt-5">
            <p className="text-sm text-gray-400">
              Already have an account?{' '}
              <Link to="/login" className="text-[#0d7c6e] font-semibold hover:underline">Sign In</Link>
            </p>
          </div>
        </div>
      </div>

      <footer className="bg-gray-50 text-center py-5 border-t space-y-1">
        <p className="text-xs text-gray-500">© 2026 FundiPro. All rights reserved.</p>
        <p className="text-xs text-gray-400">Built by Andrew Wekesa · <a href="mailto:andrewwekesa675@gmail.com" className="text-[#0d7c6e] hover:underline">andrewwekesa675@gmail.com</a></p>
      </footer>
    </div>
  );
}
