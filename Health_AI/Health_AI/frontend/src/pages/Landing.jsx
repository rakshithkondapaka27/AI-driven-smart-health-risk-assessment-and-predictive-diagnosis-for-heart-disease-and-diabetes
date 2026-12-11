import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Heart, Activity, Shield, Mic, MapPin, Utensils,
  ArrowRight, Zap, Brain, Stethoscope, AlertTriangle
} from 'lucide-react';

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { enterGuest } = useAuth();

  const handleGuest = () => {
    enterGuest();
    navigate('/chat');
  };

  const features = [
    { icon: <Brain size={28} />, title: 'AI Symptom Analysis', desc: 'Advanced AI analyzes your symptoms and asks intelligent follow-up questions', color: 'var(--primary-blue)' },
    { icon: <Activity size={28} />, title: 'Risk Prediction', desc: 'Get instant Diabetes and Heart Stroke risk assessment with visual meters', color: 'var(--primary-red)' },
    { icon: <Mic size={28} />, title: 'Voice Assistant', desc: 'Speak your symptoms naturally — perfect for elderly users', color: 'var(--success)' },
    { icon: <AlertTriangle size={28} />, title: 'Emergency Detection', desc: 'Automatic emergency alerts with ambulance and hospital finder', color: 'var(--warning)' },
    { icon: <MapPin size={28} />, title: 'Hospital Finder', desc: 'Find nearby hospitals and specialist doctors with map navigation', color: 'var(--primary-blue-light)' },
    { icon: <Utensils size={28} />, title: 'Diet Planning', desc: 'Personalized diet plans and lifestyle recommendations for better health', color: 'var(--success-light)' },
  ];

  return (
    <div className="page" style={{ background: 'var(--gradient-hero)' }}>
      {/* Hero Section */}
      <section style={{
        minHeight: 'calc(100vh - 80px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        textAlign: 'center', padding: 'var(--space-8) var(--space-4)',
        position: 'relative', overflow: 'hidden'
      }}>
        {/* Floating orbs */}
        <div style={{
          position: 'absolute', width: 400, height: 400, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(229,62,62,0.12) 0%, transparent 70%)',
          top: '10%', left: '10%', animation: 'float 6s ease-in-out infinite', pointerEvents: 'none'
        }} />
        <div style={{
          position: 'absolute', width: 300, height: 300, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(49,130,206,0.12) 0%, transparent 70%)',
          bottom: '15%', right: '15%', animation: 'float 8s ease-in-out infinite', animationDelay: '2s', pointerEvents: 'none'
        }} />

        <div className="container" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ animation: 'fadeInUp 0.8s ease' }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 'var(--space-3)',
              padding: 'var(--space-2) var(--space-5)',
              background: 'var(--bg-glass)', border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-full)', marginBottom: 'var(--space-8)',
              fontSize: 'var(--font-sm)', color: 'var(--text-secondary)'
            }}>
              <Zap size={14} color="var(--warning)" />
              AI-Powered Health Assessment
            </div>

            <h1 style={{
              fontSize: 'clamp(2.5rem, 6vw, var(--font-6xl))',
              fontWeight: 900, lineHeight: 1.1,
              marginBottom: 'var(--space-6)',
              letterSpacing: '-0.03em'
            }}>
              Your Health,{' '}
              <span style={{
                background: 'var(--gradient-accent)',
                backgroundSize: '200% 200%',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                animation: 'gradientShift 4s ease infinite'
              }}>Predicted</span>
              <br />
              by{' '}
              <span style={{
                background: 'linear-gradient(135deg, var(--primary-blue-light), var(--primary-blue))',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}>Artificial Intelligence</span>
            </h1>

            <p style={{
              fontSize: 'var(--font-lg)', color: 'var(--text-secondary)',
              maxWidth: 600, margin: '0 auto var(--space-10)',
              lineHeight: 1.7
            }}>
              Enter your symptoms and let our AI analyze your risk for
              <strong style={{ color: 'var(--primary-red-light)' }}> Diabetes</strong> and
              <strong style={{ color: 'var(--primary-blue-light)' }}> Heart Stroke</strong>.
              Get instant predictions, emergency alerts, and personalized health recommendations.
            </p>

            <div style={{ display: 'flex', gap: 'var(--space-4)', justifyContent: 'center', flexWrap: 'wrap' }}>
              {isAuthenticated ? (
                <Link to="/chat" className="btn btn-primary btn-lg">
                  <Stethoscope size={20} />
                  Start Health Analysis
                  <ArrowRight size={18} />
                </Link>
              ) : (
                <>
                  <Link to="/auth" className="btn btn-primary btn-lg">
                    <Shield size={20} />
                    Sign In / Sign Up
                    <ArrowRight size={18} />
                  </Link>
                  <button className="btn btn-outline btn-lg" onClick={handleGuest}>
                    <Zap size={20} />
                    Use Without Sign In
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Stats */}
          <div style={{
            display: 'flex', gap: 'var(--space-8)', justifyContent: 'center',
            marginTop: 'var(--space-16)', flexWrap: 'wrap',
            animation: 'fadeInUp 0.8s ease 0.3s both'
          }}>
            {[
              { icon: <Heart size={20} />, label: 'Heart Analysis', val: 'Advanced' },
              { icon: <Activity size={20} />, label: 'Risk Detection', val: 'Real-time' },
              { icon: <Shield size={20} />, label: 'Data Privacy', val: 'Local Only' },
            ].map((s, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: 'var(--space-3)',
                padding: 'var(--space-3) var(--space-5)',
                background: 'var(--bg-glass)', border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-xl)'
              }}>
                <div style={{ color: 'var(--primary-blue-light)' }}>{s.icon}</div>
                <div>
                  <div style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)' }}>{s.label}</div>
                  <div style={{ fontWeight: 700, fontSize: 'var(--font-sm)' }}>{s.val}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section style={{ padding: 'var(--space-20) 0' }}>
        <div className="container">
          <h2 style={{
            textAlign: 'center', fontSize: 'var(--font-4xl)', fontWeight: 800,
            marginBottom: 'var(--space-4)', letterSpacing: '-0.02em'
          }}>
            Comprehensive Health Intelligence
          </h2>
          <p style={{
            textAlign: 'center', color: 'var(--text-secondary)',
            maxWidth: 500, margin: '0 auto var(--space-12)',
            fontSize: 'var(--font-lg)'
          }}>
            Everything you need for proactive health monitoring
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 'var(--space-6)'
          }}>
            {features.map((f, i) => (
              <div key={i} className="card animate-in" style={{
                background: 'var(--gradient-card)',
                cursor: 'default'
              }}>
                <div style={{
                  width: 56, height: 56, borderRadius: 'var(--radius-lg)',
                  background: `${f.color}15`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: 'var(--space-4)', color: f.color
                }}>
                  {f.icon}
                </div>
                <h3 style={{ fontSize: 'var(--font-xl)', fontWeight: 700, marginBottom: 'var(--space-2)' }}>
                  {f.title}
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-sm)', lineHeight: 1.6 }}>
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: 'var(--space-16) 0 var(--space-20)', textAlign: 'center' }}>
        <div className="container">
          <div style={{
            background: 'var(--gradient-card)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-2xl)',
            padding: 'var(--space-12) var(--space-8)',
            position: 'relative', overflow: 'hidden'
          }}>
            <div style={{
              position: 'absolute', top: -50, right: -50, width: 200, height: 200,
              borderRadius: '50%', background: 'radial-gradient(circle, rgba(229,62,62,0.08) 0%, transparent 70%)',
              pointerEvents: 'none'
            }} />
            <Heart size={40} color="var(--primary-red)" style={{ marginBottom: 'var(--space-4)', animation: 'heartbeat 2s ease infinite' }} />
            <h2 style={{ fontSize: 'var(--font-3xl)', fontWeight: 800, marginBottom: 'var(--space-4)' }}>
              Ready to Check Your Health?
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-8)', maxWidth: 500, margin: '0 auto var(--space-8)' }}>
              Take the first step towards understanding your health risks
            </p>
            {isAuthenticated ? (
              <Link to="/chat" className="btn btn-primary btn-lg">
                <Stethoscope size={20} /> Start Analysis Now
              </Link>
            ) : (
              <Link to="/auth" className="btn btn-primary btn-lg">
                <Shield size={20} /> Get Started Free <ArrowRight size={18} />
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
