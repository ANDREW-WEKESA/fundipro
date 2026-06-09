import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API = import.meta.env.VITE_API_URL || window.location.origin + '/api';

export default function Login() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: identifier, password })
      });
      
      const data = await res.json();
      
      if (data.success) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        nav(data.user.role === 'admin' ? '/admin' : '/dashboard');
      } else {
        setError(data.error || 'Login failed');
      }
    } catch (err) {
      setError('Network error — is backend running?');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Teal Header */}
      <div className="bg-teal-600 text-white text-center py-12">
        <h1 className="text-4xl font-bold">FundiPro</h1>
      </div>

      {/* Login Card */}
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-card shadow-lg p-8 md:p-12">
          <div className="text-center mb-8">
            <h2 className="text-page-title font-bold text-dark mb-2">Welcome Back</h2>
            <p className="text-label text-muted">Sign in to your account</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-rust bg-opacity-10 border-l-4 border-rust rounded">
              <p className="text-rust text-sm font-medium">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email/Phone Input */}
            <div>
              <label className="block text-label font-medium text-dark mb-2">
                Email or Phone
              </label>
              <input
                type="text"
                value={identifier}
                onChange={e => setIdentifier(e.target.value)}
                placeholder="email@example.com or +254..."
                className="w-full px-4 py-3 border border-gray-300 rounded-button focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 text-body"
                required
              />
            </div>

            {/* Password Input */}
            <div>
              <label className="block text-label font-medium text-dark mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 border border-gray-300 rounded-button focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 text-body"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted hover:text-dark"
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-teal-600 text-white font-bold rounded-button hover:bg-teal-700 transition disabled:opacity-50 disabled:cursor-not-allowed mt-6"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Links */}
          <div className="mt-6 text-center">
            <a href="#" className="text-label text-teal-600 hover:underline">
              Forgot password?
            </a>
          </div>

          <div className="mt-6 text-center border-t pt-6">
            <p className="text-label text-muted mb-2">
              Don't have an account?
            </p>
            <a href="/register" className="text-teal-600 font-bold hover:underline">
              Register as a Fundi
            </a>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-gray-50 text-center py-4 border-t">
        <p className="text-label text-muted">© 2026 FundiPro. All rights reserved.</p>
      </div>
    </div>
  );
}
