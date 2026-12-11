import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Heart, Activity, LogOut, LayoutDashboard, Stethoscope } from 'lucide-react';

export default function Layout({ children }) {
  const { user, isGuest, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => location.pathname === path ? 'active' : '';

  return (
    <>
      <nav className="navbar">
        <div className="navbar-inner">
          <Link to="/" className="navbar-logo">
            <div className="logo-icon">
              <Heart size={20} color="white" />
            </div>
            <span className="logo-text">HealthAI</span>
          </Link>

          <div className="navbar-links">
            {isAuthenticated && (
              <>
                <Link to="/chat" className={isActive('/chat')}>
                  <Stethoscope size={16} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                  Analyze
                </Link>
                {user && (
                  <Link to="/dashboard" className={isActive('/dashboard')}>
                    <LayoutDashboard size={16} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                    Dashboard
                  </Link>
                )}
                <button onClick={handleLogout} className="btn-outline btn-sm" style={{ marginLeft: 8 }}>
                  <LogOut size={14} />
                  {isGuest ? 'Exit' : 'Logout'}
                </button>
              </>
            )}
            {!isAuthenticated && (
              <Link to="/auth" className="btn btn-primary btn-sm">Get Started</Link>
            )}
          </div>
        </div>
      </nav>

      <main>{children}</main>

      {location.pathname !== '/chat' && location.pathname !== '/results' && (
        <footer className="footer">
          <div className="container">
            <p style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Heart size={16} color="var(--primary-red)" />
              <span>HealthAI — AI-Powered Health Prediction</span>
              <Activity size={16} color="var(--primary-blue)" />
            </p>
            <div className="disclaimer">
              ⚠️ This AI tool provides health predictions based on symptoms entered by the user. It is not a medical diagnosis. Always consult a qualified healthcare professional for medical advice.
            </div>
          </div>
        </footer>
      )}
    </>
  );
}
