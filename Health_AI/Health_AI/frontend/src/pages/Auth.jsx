import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Heart, Mail, Lock, User, ArrowRight, Eye, EyeOff } from 'lucide-react';

export default function Auth() {
  const [mode, setMode] = useState('login'); // 'login' or 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'signup') {
      if (!name.trim()) { setError('Please enter your name'); return; }
      if (!email.trim()) { setError('Please enter your email'); return; }
      if (password.length < 4) { setError('Password must be at least 4 characters'); return; }
      const res = signup(name, email, password);
      if (res.error) { setError(res.error); return; }
    } else {
      if (!email.trim()) { setError('Please enter your email'); return; }
      if (!password) { setError('Please enter your password'); return; }
      const res = login(email, password);
      if (res.error) { setError(res.error); return; }
    }
    navigate('/chat');
  };

  return (
    <div className="page" style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: 'var(--gradient-hero)',
      padding: 'var(--space-4)'
    }}>
      <div style={{
        width: '100%', maxWidth: 440,
        animation: 'fadeInUp 0.5s ease'
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-8)' }}>
          <div style={{
            width: 56, height: 56, borderRadius: 'var(--radius-xl)',
            background: 'var(--gradient-accent)',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            marginBottom: 'var(--space-4)', boxShadow: 'var(--shadow-glow-red)'
          }}>
            <Heart size={28} color="white" />
          </div>
          <h1 style={{ fontSize: 'var(--font-3xl)', fontWeight: 800 }}>
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--space-2)' }}>
            {mode === 'login' ? 'Sign in to continue your health journey' : 'Start your health analysis today'}
          </p>
        </div>

        {/* Tab Toggle */}
        <div style={{
          display: 'flex', background: 'var(--bg-glass)',
          borderRadius: 'var(--radius-lg)', padding: 4,
          marginBottom: 'var(--space-6)',
          border: '1px solid var(--border-color)'
        }}>
          {['login', 'signup'].map(m => (
            <button key={m} onClick={() => { setMode(m); setError(''); }} style={{
              flex: 1, padding: 'var(--space-3)',
              borderRadius: 'var(--radius-md)',
              background: mode === m ? 'var(--gradient-blue)' : 'transparent',
              color: mode === m ? 'white' : 'var(--text-secondary)',
              fontWeight: 600, fontSize: 'var(--font-sm)',
              transition: 'all var(--transition-base)'
            }}>
              {m === 'login' ? 'Sign In' : 'Sign Up'}
            </button>
          ))}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-2xl)',
          padding: 'var(--space-8)',
          backdropFilter: 'blur(20px)'
        }}>
          {error && (
            <div style={{
              padding: 'var(--space-3) var(--space-4)',
              background: 'rgba(229, 62, 62, 0.1)',
              border: '1px solid rgba(229, 62, 62, 0.3)',
              borderRadius: 'var(--radius-lg)',
              color: 'var(--primary-red-light)',
              fontSize: 'var(--font-sm)',
              marginBottom: 'var(--space-4)'
            }}>
              {error}
            </div>
          )}

          {mode === 'signup' && (
            <div className="input-group" style={{ marginBottom: 'var(--space-4)' }}>
              <label>Full Name</label>
              <div style={{ position: 'relative' }}>
                <User size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input className="input-field" style={{ paddingLeft: 44, width: '100%' }}
                  type="text" placeholder="Your full name" value={name}
                  onChange={e => setName(e.target.value)} />
              </div>
            </div>
          )}

          <div className="input-group" style={{ marginBottom: 'var(--space-4)' }}>
            <label>Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input className="input-field" style={{ paddingLeft: 44, width: '100%' }}
                type="email" placeholder="you@example.com" value={email}
                onChange={e => setEmail(e.target.value)} />
            </div>
          </div>

          <div className="input-group" style={{ marginBottom: 'var(--space-6)' }}>
            <label>Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input className="input-field" style={{ paddingLeft: 44, paddingRight: 44, width: '100%' }}
                type={showPassword ? 'text' : 'password'} placeholder="••••••••" value={password}
                onChange={e => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} style={{
                position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                background: 'none', color: 'var(--text-muted)', padding: 4
              }}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
            {mode === 'login' ? 'Sign In' : 'Create Account'}
            <ArrowRight size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
