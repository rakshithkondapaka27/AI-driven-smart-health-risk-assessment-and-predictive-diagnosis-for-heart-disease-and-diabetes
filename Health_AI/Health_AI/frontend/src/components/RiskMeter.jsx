export default function RiskMeter({ label, score, level, icon }) {
  const getColor = () => {
    if (level === 'high') return 'var(--primary-red)';
    if (level === 'moderate') return 'var(--warning)';
    return 'var(--success)';
  };

  const color = getColor();
  const radius = 70;
  const circumference = Math.PI * radius; // half circle
  const offset = circumference - (score / 100) * circumference;

  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ position: 'relative', width: 180, height: 110, margin: '0 auto' }}>
        <svg width="180" height="110" viewBox="0 0 180 110">
          {/* Background arc */}
          <path
            d="M 15 95 A 70 70 0 0 1 165 95"
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Active arc */}
          <path
            d="M 15 95 A 70 70 0 0 1 165 95"
            fill="none"
            stroke={color}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{
              transition: 'stroke-dashoffset 1.5s ease-out',
              filter: `drop-shadow(0 0 8px ${color})`
            }}
          />
        </svg>

        {/* Center score */}
        <div style={{
          position: 'absolute', bottom: 0, left: '50%', transform: 'translateX(-50%)',
          textAlign: 'center'
        }}>
          <div style={{
            fontSize: 'var(--font-4xl)', fontWeight: 900,
            color: color, lineHeight: 1
          }}>
            {score}%
          </div>
        </div>
      </div>

      <div style={{ marginTop: 'var(--space-3)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-1)' }}>
          {icon}
          <span style={{ fontWeight: 700, fontSize: 'var(--font-lg)' }}>{label}</span>
        </div>
        <span className={`badge badge-${level === 'high' ? 'danger' : level === 'moderate' ? 'warning' : 'success'}`}>
          {level === 'high' ? '⚠ High Risk' : level === 'moderate' ? '⚡ Moderate Risk' : '✓ Low Risk'}
        </span>
      </div>
    </div>
  );
}
