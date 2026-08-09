import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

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
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: identifier, password }),
      });
      const text = await res.text();
      let data;
      try { data = JSON.parse(text); } catch { setError('Server error — please try again'); setLoading(false); return; }
      if (data.success) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        nav(data.user.role === 'admin' ? '/admin' : '/dashboard');
      } else {
        setError(data.error || 'Invalid credentials');
      }
    } catch {
      setError('Cannot reach server — check your internet');
    } finally { setLoading(false); }
  }

  return (
    <div style={{ minHeight:'100vh', background:'#f5f7fa', display:'flex', flexDirection:'column', fontFamily:"'Inter','Helvetica Neue',Arial,sans-serif" }}>

      {/* Teal header */}
      <div style={{ background:'#0d7c6e', color:'white', textAlign:'center', padding:'48px 16px 40px' }}>
        <h1 style={{ fontSize:'36px', fontWeight:'800', letterSpacing:'-0.5px', margin:0 }}>
          Fundi<span style={{ color:'#c9a84c' }}>Pro</span>
        </h1>
        <p style={{ marginTop:'8px', fontSize:'14px', color:'rgba(255,255,255,0.75)', fontWeight:'400' }}>
          Your Business. Your Storefront. Your Growth.
        </p>
      </div>

      {/* Card */}
      <div style={{ flex:1, display:'flex', alignItems:'flex-start', justifyContent:'center', padding:'40px 16px' }}>
        <div style={{ width:'100%', maxWidth:'420px', background:'white', borderRadius:'16px', boxShadow:'0 2px 16px rgba(0,0,0,0.08)', padding:'36px 32px' }}>

          <h2 style={{ fontSize:'22px', fontWeight:'700', color:'#0e0e0e', margin:'0 0 4px' }}>Welcome Back</h2>
          <p style={{ fontSize:'14px', color:'#9ca3af', margin:'0 0 28px' }}>Sign in to your FundiPro account</p>

          {error && (
            <div style={{ background:'#fef2f2', border:'1px solid #fca5a5', borderLeft:'4px solid #ef4444', borderRadius:'8px', padding:'12px 16px', marginBottom:'20px', fontSize:'14px', color:'#dc2626', fontWeight:'500' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'16px' }}>
            <div>
              <label style={{ display:'block', fontSize:'12px', fontWeight:'600', color:'#374151', marginBottom:'6px' }}>
                Email or Phone
              </label>
              <input
                type="text"
                value={identifier}
                onChange={e => setIdentifier(e.target.value)}
                placeholder="email@example.com or +254…"
                required
                style={{ width:'100%', padding:'12px 14px', border:'1.5px solid #d1d5db', borderRadius:'10px', fontSize:'14px', outline:'none', boxSizing:'border-box', fontFamily:'inherit', transition:'border-color 0.2s' }}
                onFocus={e => e.target.style.borderColor='#0d7c6e'}
                onBlur={e  => e.target.style.borderColor='#d1d5db'}
              />
            </div>

            <div>
              <label style={{ display:'block', fontSize:'12px', fontWeight:'600', color:'#374151', marginBottom:'6px' }}>
                Password
              </label>
              <div style={{ position:'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  style={{ width:'100%', padding:'12px 44px 12px 14px', border:'1.5px solid #d1d5db', borderRadius:'10px', fontSize:'14px', outline:'none', boxSizing:'border-box', fontFamily:'inherit', transition:'border-color 0.2s' }}
                  onFocus={e => e.target.style.borderColor='#0d7c6e'}
                  onBlur={e  => e.target.style.borderColor='#d1d5db'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  style={{ position:'absolute', right:'12px', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', fontSize:'18px', color:'#9ca3af', lineHeight:1, padding:0 }}
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{ width:'100%', padding:'13px', background: loading ? '#6b8f8a' : '#0d7c6e', color:'white', border:'none', borderRadius:'10px', fontSize:'15px', fontWeight:'700', cursor: loading ? 'not-allowed' : 'pointer', fontFamily:'inherit', transition:'background 0.2s', marginTop:'4px' }}
            >
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <div style={{ marginTop:'28px', paddingTop:'24px', borderTop:'1px solid #f3f4f6', textAlign:'center' }}>
            <p style={{ fontSize:'13px', color:'#9ca3af', marginBottom:'14px' }}>Don't have an account?</p>
            <div style={{ display:'flex', gap:'10px' }}>
              <Link to="/register"
                style={{ flex:1, padding:'11px', border:'2px solid #0d7c6e', color:'#0d7c6e', borderRadius:'10px', fontSize:'13px', fontWeight:'600', textDecoration:'none', textAlign:'center', display:'block' }}>
                Register Myself
              </Link>
              <Link to="/request-account"
                style={{ flex:1, padding:'11px', border:'2px solid #c9a84c', color:'#c9a84c', borderRadius:'10px', fontSize:'13px', fontWeight:'600', textDecoration:'none', textAlign:'center', display:'block' }}>
                Request Account
              </Link>
            </div>
          </div>
        </div>
      </div>

      <footer style={{ borderTop:'1px solid #e5e7eb', padding:'20px 16px', textAlign:'center' }}>
        <p style={{ fontSize:'12px', color:'#9ca3af', margin:'0 0 4px' }}>© 2026 FundiPro. All rights reserved.</p>
        <p style={{ fontSize:'12px', color:'#9ca3af', margin:0 }}>
          Built by Andrew Wekesa ·{' '}
          <a href="mailto:andrewwekesa675@gmail.com" style={{ color:'#0d7c6e', textDecoration:'none' }}>
            andrewwekesa675@gmail.com
          </a>
        </p>
      </footer>
    </div>
  );
}
