import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogoFull } from '../components/Logo';

const API = import.meta.env.VITE_API_URL || window.location.origin + '/api';

export default function Login() {
  const [identifier,   setIdentifier]   = useState('');
  const [password,     setPassword]     = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error,        setError]        = useState('');
  const [loading,      setLoading]      = useState(false);
  const nav = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const res  = await fetch(`${API}/auth/login`, {
        method:'POST',
        headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ email: identifier, password })
      });
      const text = await res.text();
      let data;
      try { data = JSON.parse(text); } catch { setError('Server error — please try again'); setLoading(false); return; }
      if (data.success) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        nav(data.user.role === 'admin' ? '/admin' : '/dashboard');
      } else {
        setError(data.error || 'Invalid email/phone or password');
      }
    } catch (err) {
      setError('Cannot reach server — check your internet connection');
    } finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-[#0d7c6e] text-white py-10 flex flex-col items-center gap-3">
        <LogoFull light />
        <p className="text-teal-100 text-sm">Your Business. Your Storefront. Your Growth.</p>
      </div>

      {/* Card */}
      <div className="flex-1 flex items-start justify-center px-4 py-10">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          <h2 className="text-xl font-bold text-gray-900 mb-1">Welcome Back</h2>
          <p className="text-sm text-gray-400 mb-6">Sign in to your FundiPro account</p>

          {error && <div className="mb-5 px-4 py-3 bg-red-50 border-l-4 border-red-400 rounded-lg text-sm text-red-600 font-medium">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Email or Phone</label>
              <input type="text" value={identifier} onChange={e=>setIdentifier(e.target.value)} placeholder="email@example.com or +254…"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#0d7c6e]" required/>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Password</label>
              <div className="relative">
                <input type={showPassword?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#0d7c6e]" required/>
                <button type="button" onClick={()=>setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">
                  {showPassword?'👁️':'👁️‍🗨️'}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-3.5 bg-[#0d7c6e] text-white font-bold rounded-xl hover:bg-[#0a6b5e] transition disabled:opacity-50 text-sm">
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 space-y-3 text-center border-t pt-5">
            <p className="text-sm text-gray-400">Don't have an account?</p>
            <div className="flex gap-2">
              <Link to="/register" className="flex-1 py-2.5 border-2 border-[#0d7c6e] text-[#0d7c6e] text-sm font-semibold rounded-xl hover:bg-teal-50 transition text-center">
                Register Myself
              </Link>
              <Link to="/request-account" className="flex-1 py-2.5 border-2 border-[#c9a84c] text-[#c9a84c] text-sm font-semibold rounded-xl hover:bg-amber-50 transition text-center">
                Request Account
              </Link>
            </div>
          </div>
        </div>
      </div>

      <footer className="border-t border-gray-200 py-5 text-center space-y-1">
        <p className="text-xs text-gray-500">© 2026 FundiPro. All rights reserved.</p>
        <p className="text-xs text-gray-400">Built by Andrew Wekesa · <a href="mailto:andrewwekesa675@gmail.com" className="text-[#0d7c6e] hover:underline">andrewwekesa675@gmail.com</a></p>
      </footer>
    </div>
  );
}
