import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import RiskMeter from '../components/RiskMeter';
import EmergencyAlert from '../components/EmergencyAlert';
import {
  Heart, Activity, AlertTriangle, MapPin, Utensils,
  Stethoscope, ArrowRight, ShieldCheck, CheckCircle
} from 'lucide-react';

export default function Results() {
  const [results, setResults] = useState(null);
  const [showEmergency, setShowEmergency] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const stored = sessionStorage.getItem('healthai_results');
    if (!stored) {
      navigate('/chat');
      return;
    }
    const data = JSON.parse(stored);
    setResults(data);
    if (data.emergency) {
      setShowEmergency(true);
    }
  }, [navigate]);

  if (!results) return null;

  const { risk, emergency, condition } = results;

  // Determine which conditions to display
  const conditionsToShow = condition === 'both'
    ? ['heart', 'diabetes']
    : [condition];

  // Find highest risk for action buttons
  const highestLevel = conditionsToShow.reduce((max, c) => {
    const level = risk[c]?.level;
    if (level === 'high') return 'high';
    if (level === 'moderate' && max !== 'high') return 'moderate';
    return max;
  }, 'low');

  const conditionConfig = {
    heart: {
      label: 'Heart Disease / Stroke',
      icon: <Heart size={24} color="var(--primary-red)" />,
      meterIcon: <Heart size={20} color="var(--primary-red)" />,
      color: 'var(--primary-red)'
    },
    diabetes: {
      label: 'Diabetes',
      icon: <Activity size={24} color="var(--primary-blue)" />,
      meterIcon: <Activity size={20} color="var(--primary-blue)" />,
      color: 'var(--primary-blue)'
    }
  };

  return (
    <div className="page" style={{ background: 'var(--gradient-hero)' }}>
      {showEmergency && <EmergencyAlert onDismiss={() => setShowEmergency(false)} />}

      <div className="container" style={{ padding: 'var(--space-8) var(--space-6) var(--space-20)' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-10)', animation: 'fadeInUp 0.5s ease' }}>
          <div style={{
            width: 64, height: 64, borderRadius: 'var(--radius-xl)',
            background: emergency ? 'rgba(229,62,62,0.15)' : 'rgba(56,161,105,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto var(--space-4)'
          }}>
            {emergency ? <AlertTriangle size={32} color="var(--primary-red)" /> : <ShieldCheck size={32} color="var(--success)" />}
          </div>
          <h1 style={{ fontSize: 'var(--font-4xl)', fontWeight: 800, marginBottom: 'var(--space-2)' }}>
            {condition === 'both' ? 'Dual Condition Assessment' : `${conditionConfig[condition]?.label} Assessment`}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-lg)' }}>
            {condition === 'both'
              ? 'Risk analysis for both Heart Disease and Diabetes based on your symptoms'
              : `Focused risk analysis based on your ${condition}-related symptoms`}
          </p>

          {/* Condition badge(s) */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--space-2)', marginTop: 'var(--space-4)' }}>
            {conditionsToShow.map(c => (
              <span key={c} style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: 'var(--space-1) var(--space-4)',
                borderRadius: 'var(--radius-full)',
                background: c === 'heart' ? 'rgba(229,62,62,0.1)' : 'rgba(49,130,206,0.1)',
                border: `1px solid ${c === 'heart' ? 'rgba(229,62,62,0.3)' : 'rgba(49,130,206,0.3)'}`,
                fontSize: 'var(--font-sm)', fontWeight: 600,
                color: c === 'heart' ? 'var(--primary-red-light)' : 'var(--primary-blue-light)'
              }}>
                {c === 'heart' ? <Heart size={14} /> : <Activity size={14} />}
                {conditionConfig[c].label}
              </span>
            ))}
          </div>
        </div>

        {/* Risk Meters */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: conditionsToShow.length > 1 ? 'repeat(auto-fit, minmax(280px, 1fr))' : '1fr',
          gap: 'var(--space-6)', marginBottom: 'var(--space-10)',
          maxWidth: conditionsToShow.length === 1 ? 400 : '100%',
          margin: conditionsToShow.length === 1 ? '0 auto var(--space-10)' : undefined
        }}>
          {conditionsToShow.map((c, i) => (
            <div key={c} className="card" style={{ animation: `fadeInUp 0.5s ease ${0.1 + i * 0.1}s both` }}>
              <RiskMeter
                label={conditionConfig[c].label + ' Risk'}
                score={risk[c].score}
                level={risk[c].level}
                icon={conditionConfig[c].meterIcon}
              />
            </div>
          ))}
        </div>

        {/* Emergency Banner */}
        {emergency && (
          <div style={{
            background: 'rgba(229,62,62,0.1)', border: '2px solid var(--primary-red)',
            borderRadius: 'var(--radius-xl)', padding: 'var(--space-6)',
            marginBottom: 'var(--space-8)', animation: 'fadeInUp 0.5s ease 0.3s both',
            textAlign: 'center'
          }}>
            <AlertTriangle size={28} color="var(--primary-red)" style={{ marginBottom: 'var(--space-2)' }} />
            <h3 style={{ color: 'var(--primary-red-light)', fontSize: 'var(--font-xl)', marginBottom: 'var(--space-2)' }}>
              ⚠ Emergency Indicators Detected
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-4)' }}>
              Your symptoms suggest a potentially serious condition. Please seek immediate medical attention.
            </p>
            <button className="btn btn-danger btn-lg" onClick={() => setShowEmergency(true)}>
              <AlertTriangle size={18} />
              View Emergency Options
            </button>
          </div>
        )}

        {/* Detailed Analysis — only for assessed conditions */}
        {conditionsToShow.map((type, i) => (
          <div key={type} className="card" style={{
            marginBottom: 'var(--space-6)',
            animation: `fadeInUp 0.5s ease ${0.3 + i * 0.1}s both`
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
              {conditionConfig[type].icon}
              <h2 style={{ fontSize: 'var(--font-2xl)', fontWeight: 700 }}>
                {conditionConfig[type].label} Assessment
              </h2>
              <span className={`badge badge-${risk[type].level === 'high' ? 'danger' : risk[type].level === 'moderate' ? 'warning' : 'success'}`}>
                {risk[type].level} risk
              </span>
            </div>

            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 'var(--space-6)' }}>
              {risk[type].details.summary}
            </p>

            <h3 style={{ fontSize: 'var(--font-lg)', fontWeight: 700, marginBottom: 'var(--space-3)' }}>
              <Stethoscope size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />
              Recommended Next Steps
            </h3>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {risk[type].details.steps.map((step, j) => (
                <li key={j} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)',
                  padding: 'var(--space-3) var(--space-4)',
                  background: 'var(--bg-glass)', borderRadius: 'var(--radius-lg)',
                  fontSize: 'var(--font-sm)', color: 'var(--text-secondary)', lineHeight: 1.6
                }}>
                  <CheckCircle size={16} color="var(--success)" style={{ flexShrink: 0, marginTop: 3 }} />
                  {step}
                </li>
              ))}
            </ul>
          </div>
        ))}

        {/* Action Buttons */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: 'var(--space-4)', marginTop: 'var(--space-8)',
          animation: 'fadeInUp 0.5s ease 0.5s both'
        }}>
          {(highestLevel === 'high' || highestLevel === 'moderate') && (
            <button className="btn btn-secondary btn-lg" onClick={() => navigate('/hospitals')} style={{ width: '100%' }}>
              <MapPin size={20} />
              Find Nearby Hospitals
              <ArrowRight size={18} />
            </button>
          )}
          <button className="btn btn-outline btn-lg" onClick={() => navigate('/diet')} style={{ width: '100%' }}>
            <Utensils size={20} />
            Get Diet & Lifestyle Plan
            <ArrowRight size={18} />
          </button>
          <button className="btn btn-outline btn-lg" onClick={() => navigate('/chat')} style={{ width: '100%' }}>
            <Stethoscope size={20} />
            New Analysis
          </button>
        </div>
      </div>
    </div>
  );
}
