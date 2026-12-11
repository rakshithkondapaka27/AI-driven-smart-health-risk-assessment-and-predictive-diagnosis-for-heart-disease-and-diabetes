import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import jsPDF from 'jspdf';
import {
  LayoutDashboard, Heart, Activity, Calendar, Download,
  Trash2, Stethoscope, TrendingUp, Clock, FileText,
  ArrowRight, AlertTriangle
} from 'lucide-react';

export default function Dashboard() {
  const { user, getHistory } = useAuth();
  const [history, setHistory] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    setHistory(getHistory());
  }, [user, navigate, getHistory]);

  const downloadReport = (record) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header
    doc.setFillColor(229, 62, 62);
    doc.rect(0, 0, pageWidth, 30, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('HealthAI — Health Assessment Report', pageWidth / 2, 18, { align: 'center' });

    doc.setTextColor(30, 30, 30);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date(record.date).toLocaleString()}`, 14, 40);
    doc.text(`Patient: ${user.name}`, 14, 47);

    // Diabetes Risk
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(49, 130, 206);
    doc.text('Diabetes Risk Assessment', 14, 62);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    doc.text(`Risk Level: ${record.diabetesRisk.level.toUpperCase()}`, 14, 72);
    doc.text(`Risk Score: ${record.diabetesRisk.score}%`, 14, 79);
    doc.text(record.diabetesRisk.details?.summary || '', 14, 89, { maxWidth: pageWidth - 28 });

    // Heart Risk
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(229, 62, 62);
    doc.text('Heart Stroke Risk Assessment', 14, 115);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    doc.text(`Risk Level: ${record.heartRisk.level.toUpperCase()}`, 14, 125);
    doc.text(`Risk Score: ${record.heartRisk.score}%`, 14, 132);
    doc.text(record.heartRisk.details?.summary || '', 14, 142, { maxWidth: pageWidth - 28 });

    // Symptoms
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 30, 30);
    doc.text('Detected Symptoms', 14, 172);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    const symptomsText = record.symptoms.map(s => s.replace(/_/g, ' ')).join(', ');
    doc.text(symptomsText, 14, 182, { maxWidth: pageWidth - 28 });

    // Disclaimer
    doc.setFontSize(9);
    doc.setTextColor(150, 150, 150);
    doc.text(
      'Disclaimer: This AI tool provides health predictions based on symptoms entered by the user. It is not a medical diagnosis. Always consult a qualified healthcare professional.',
      14, 260, { maxWidth: pageWidth - 28 }
    );

    doc.save(`HealthAI_Report_${new Date(record.date).toISOString().slice(0, 10)}.pdf`);
  };

  const clearHistory = () => {
    if (confirm('Are you sure you want to clear all prediction history?')) {
      const key = `healthai_history_${user.email}`;
      localStorage.removeItem(key);
      setHistory([]);
    }
  };

  const getLevelColor = (level) => {
    if (level === 'high') return 'var(--primary-red)';
    if (level === 'moderate') return 'var(--warning)';
    return 'var(--success)';
  };

  return (
    <div className="page" style={{ background: 'var(--gradient-hero)' }}>
      <div className="container" style={{ padding: 'var(--space-8) var(--space-6) var(--space-20)' }}>
        {/* Header */}
        <div style={{ marginBottom: 'var(--space-8)', animation: 'fadeInUp 0.5s ease' }}>
          <h1 style={{ fontSize: 'var(--font-4xl)', fontWeight: 800, marginBottom: 'var(--space-2)', display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <LayoutDashboard size={32} color="var(--primary-blue)" />
            Health Dashboard
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-lg)' }}>
            Welcome back, <strong style={{ color: 'var(--text-primary)' }}>{user?.name}</strong>. Track your health predictions and trends.
          </p>
        </div>

        {/* Quick Stats */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 'var(--space-4)', marginBottom: 'var(--space-8)',
          animation: 'fadeInUp 0.5s ease 0.1s both'
        }}>
          {[
            { icon: <FileText size={20} />, label: 'Total Assessments', value: history.length, color: 'var(--primary-blue)' },
            { icon: <AlertTriangle size={20} />, label: 'High Risk Flags', value: history.filter(h => h.diabetesRisk.level === 'high' || h.heartRisk.level === 'high').length, color: 'var(--primary-red)' },
            { icon: <Clock size={20} />, label: 'Last Assessment', value: history.length > 0 ? new Date(history[0].date).toLocaleDateString() : 'None', color: 'var(--success)' },
          ].map((stat, i) => (
            <div key={i} className="card" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
              <div style={{
                width: 48, height: 48, borderRadius: 'var(--radius-lg)',
                background: `${stat.color}15`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: stat.color
              }}>
                {stat.icon}
              </div>
              <div>
                <div style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)' }}>{stat.label}</div>
                <div style={{ fontSize: 'var(--font-xl)', fontWeight: 800 }}>{stat.value}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
          <h2 style={{ fontSize: 'var(--font-2xl)', fontWeight: 700 }}>
            Prediction History
          </h2>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/chat')}>
              <Stethoscope size={14} /> New Analysis
            </button>
            {history.length > 0 && (
              <button className="btn btn-outline btn-sm" onClick={clearHistory} style={{ color: 'var(--primary-red-light)' }}>
                <Trash2 size={14} /> Clear
              </button>
            )}
          </div>
        </div>

        {/* History Timeline */}
        {history.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 'var(--space-12)' }}>
            <TrendingUp size={48} color="var(--text-muted)" style={{ marginBottom: 'var(--space-4)' }} />
            <h3 style={{ fontSize: 'var(--font-xl)', fontWeight: 700, marginBottom: 'var(--space-2)' }}>
              No assessments yet
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-6)' }}>
              Start your first health analysis to see your history here
            </p>
            <button className="btn btn-primary btn-lg" onClick={() => navigate('/chat')}>
              <Stethoscope size={18} /> Start Health Analysis <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            {history.map((record, idx) => (
              <div key={record.id} className="card" style={{
                animation: `fadeInUp 0.4s ease ${idx * 0.05}s both`
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-4)', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-1)' }}>
                      <Calendar size={14} color="var(--text-muted)" />
                      <span style={{ fontSize: 'var(--font-sm)', color: 'var(--text-muted)' }}>
                        {new Date(record.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                      </span>
                      <span style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)' }}>
                        {new Date(record.date).toLocaleTimeString()}
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
                      {record.symptoms.map(s => (
                        <span key={s} style={{
                          padding: '2px 10px', borderRadius: 'var(--radius-full)',
                          background: 'var(--bg-glass)', border: '1px solid var(--border-color)',
                          fontSize: 'var(--font-xs)', color: 'var(--text-secondary)',
                          textTransform: 'capitalize'
                        }}>
                          {s.replace(/_/g, ' ')}
                        </span>
                      ))}
                    </div>
                  </div>
                  {record.emergency && (
                    <span className="badge badge-danger">🚨 Emergency</span>
                  )}
                </div>

                <div style={{
                  display: 'grid', gridTemplateColumns: '1fr 1fr',
                  gap: 'var(--space-3)', marginBottom: 'var(--space-4)'
                }}>
                  <div style={{
                    padding: 'var(--space-3) var(--space-4)',
                    background: 'var(--bg-glass)', borderRadius: 'var(--radius-lg)',
                    border: `1px solid ${getLevelColor(record.diabetesRisk.level)}20`
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-1)' }}>
                      <Activity size={16} color="var(--primary-blue)" />
                      <span style={{ fontSize: 'var(--font-sm)', fontWeight: 600 }}>Diabetes</span>
                    </div>
                    <div style={{ fontSize: 'var(--font-2xl)', fontWeight: 800, color: getLevelColor(record.diabetesRisk.level) }}>
                      {record.diabetesRisk.score}%
                    </div>
                    <span className={`badge badge-${record.diabetesRisk.level === 'high' ? 'danger' : record.diabetesRisk.level === 'moderate' ? 'warning' : 'success'}`} style={{ marginTop: 'var(--space-1)' }}>
                      {record.diabetesRisk.level}
                    </span>
                  </div>

                  <div style={{
                    padding: 'var(--space-3) var(--space-4)',
                    background: 'var(--bg-glass)', borderRadius: 'var(--radius-lg)',
                    border: `1px solid ${getLevelColor(record.heartRisk.level)}20`
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-1)' }}>
                      <Heart size={16} color="var(--primary-red)" />
                      <span style={{ fontSize: 'var(--font-sm)', fontWeight: 600 }}>Heart Stroke</span>
                    </div>
                    <div style={{ fontSize: 'var(--font-2xl)', fontWeight: 800, color: getLevelColor(record.heartRisk.level) }}>
                      {record.heartRisk.score}%
                    </div>
                    <span className={`badge badge-${record.heartRisk.level === 'high' ? 'danger' : record.heartRisk.level === 'moderate' ? 'warning' : 'success'}`} style={{ marginTop: 'var(--space-1)' }}>
                      {record.heartRisk.level}
                    </span>
                  </div>
                </div>

                <button className="btn btn-outline btn-sm" onClick={() => downloadReport(record)}>
                  <Download size={14} /> Download PDF Report
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
