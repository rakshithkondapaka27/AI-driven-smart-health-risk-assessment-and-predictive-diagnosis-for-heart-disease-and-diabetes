import { useState } from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';

export default function DisclaimerModal({ onAccept }) {
  const [checked, setChecked] = useState(false);

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ textAlign: 'center' }}>
        <div style={{
          width: 64, height: 64, borderRadius: 'var(--radius-xl)',
          background: 'rgba(229, 62, 62, 0.1)', display: 'flex',
          alignItems: 'center', justifyContent: 'center', margin: '0 auto var(--space-6)'
        }}>
          <AlertTriangle size={32} color="var(--primary-red)" />
        </div>

        <h2 style={{ fontSize: 'var(--font-2xl)', marginBottom: 'var(--space-4)', fontWeight: 700 }}>
          Medical Disclaimer
        </h2>

        <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 'var(--space-6)', fontSize: 'var(--font-sm)' }}>
          This system provides <strong style={{ color: 'var(--primary-red-light)' }}>AI-based predictions</strong> and is{' '}
          <strong style={{ color: 'var(--warning)' }}>not 100% accurate</strong>. It is{' '}
          <strong>not a replacement</strong> for professional medical advice, diagnosis, or treatment.
          Always seek the advice of a qualified healthcare provider with any questions regarding a medical condition.
        </p>

        <label style={{
          display: 'flex', alignItems: 'center', gap: 'var(--space-3)',
          padding: 'var(--space-4)', background: 'var(--bg-glass)',
          borderRadius: 'var(--radius-lg)', cursor: 'pointer',
          border: '1px solid var(--border-color)', marginBottom: 'var(--space-6)',
          fontSize: 'var(--font-sm)'
        }}>
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            style={{ width: 18, height: 18, accentColor: 'var(--primary-blue)' }}
          />
          <span>I understand and accept this disclaimer</span>
        </label>

        <button
          className="btn btn-secondary btn-lg"
          disabled={!checked}
          onClick={onAccept}
          style={{ width: '100%', opacity: checked ? 1 : 0.5 }}
        >
          <ShieldCheck size={18} />
          Proceed to Health Analysis
        </button>
      </div>
    </div>
  );
}
