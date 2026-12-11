import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Phone, MapPin, X, Siren } from 'lucide-react';

export default function EmergencyAlert({ onDismiss }) {
  const [showCallOption, setShowCallOption] = useState(false);
  const navigate = useNavigate();

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 2000,
      background: 'rgba(139, 0, 0, 0.95)',
      backdropFilter: 'blur(10px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      animation: 'fadeIn 0.3s ease',
      padding: 'var(--space-4)'
    }}>
      {/* Pulsing background */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(circle, rgba(229,62,62,0.3) 0%, transparent 70%)',
        animation: 'pulse-glow 2s ease infinite'
      }} />

      <div style={{
        position: 'relative', textAlign: 'center',
        maxWidth: 500, width: '100%',
        animation: 'slideUp 0.4s ease'
      }}>
        <button onClick={onDismiss} style={{
          position: 'absolute', top: -40, right: 0,
          background: 'rgba(255,255,255,0.1)',
          border: '1px solid rgba(255,255,255,0.2)',
          borderRadius: 'var(--radius-full)',
          width: 36, height: 36, display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          color: 'white'
        }}>
          <X size={18} />
        </button>

        <div style={{
          width: 80, height: 80, borderRadius: 'var(--radius-full)',
          background: 'rgba(229,62,62,0.3)', display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          margin: '0 auto var(--space-6)',
          animation: 'pulse-danger 1.5s infinite',
          border: '3px solid var(--primary-red)'
        }}>
          <AlertTriangle size={40} color="white" />
        </div>

        <div style={{
          background: 'var(--primary-red)', color: 'white',
          padding: 'var(--space-2) var(--space-6)',
          borderRadius: 'var(--radius-full)',
          display: 'inline-block', fontWeight: 800,
          fontSize: 'var(--font-sm)', letterSpacing: '0.1em',
          marginBottom: 'var(--space-4)',
          textTransform: 'uppercase'
        }}>
          🚨 RED ALERT 🚨
        </div>

        <h2 style={{
          fontSize: 'var(--font-3xl)', fontWeight: 800,
          color: 'white', marginBottom: 'var(--space-4)'
        }}>
          Emergency Detected
        </h2>

        <p style={{
          color: 'rgba(255,255,255,0.85)', fontSize: 'var(--font-lg)',
          lineHeight: 1.7, marginBottom: 'var(--space-8)'
        }}>
          Your symptoms may indicate a <strong>serious medical condition</strong>.
          Please seek immediate medical attention.
        </p>

        {!showCallOption ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <button
              className="btn btn-lg"
              onClick={() => setShowCallOption(true)}
              style={{
                background: 'white', color: 'var(--primary-red)',
                fontWeight: 800, width: '100%',
                boxShadow: '0 0 30px rgba(255,255,255,0.2)'
              }}
            >
              <Siren size={20} />
              Would you like us to call an ambulance?
            </button>
            <button
              className="btn btn-outline btn-lg"
              onClick={() => { onDismiss(); navigate('/hospitals'); }}
              style={{ width: '100%', color: 'white', borderColor: 'rgba(255,255,255,0.3)' }}
            >
              <MapPin size={20} />
              Find Nearest Hospital
            </button>
          </div>
        ) : (
          <div style={{
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.2)',
            borderRadius: 'var(--radius-xl)',
            padding: 'var(--space-6)'
          }}>
            <p style={{ color: 'white', marginBottom: 'var(--space-4)', fontWeight: 600 }}>
              Contact emergency services immediately:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <a href="tel:911" className="btn btn-lg" style={{
                background: 'white', color: 'var(--primary-red)',
                fontWeight: 800, width: '100%', textDecoration: 'none'
              }}>
                <Phone size={20} />
                Call 911 (Emergency)
              </a>
              <a href="tel:112" className="btn btn-lg" style={{
                background: 'rgba(255,255,255,0.15)', color: 'white',
                fontWeight: 700, width: '100%', textDecoration: 'none',
                border: '1px solid rgba(255,255,255,0.3)'
              }}>
                <Phone size={20} />
                Call 112 (International)
              </a>
              <button
                className="btn btn-outline btn-lg"
                onClick={() => { onDismiss(); navigate('/hospitals'); }}
                style={{ width: '100%', color: 'white', borderColor: 'rgba(255,255,255,0.3)' }}
              >
                <MapPin size={20} />
                Find Nearest Hospital & Navigate
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
