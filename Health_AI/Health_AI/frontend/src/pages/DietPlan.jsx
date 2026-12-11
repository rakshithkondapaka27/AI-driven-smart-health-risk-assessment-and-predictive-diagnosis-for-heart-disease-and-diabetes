import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  generateDietPlan, getLifestyleTips, LIFESTYLE_QUESTIONS
} from '../engine/dietPlanner';
import {
  Utensils, Leaf, Dumbbell, Moon, Droplets, ArrowRight,
  CheckCircle, Sun, Coffee, Salad, Apple
} from 'lucide-react';

export default function DietPlan() {
  const [lifestyleAnswers, setLifestyleAnswers] = useState({});
  const [currentQ, setCurrentQ] = useState(0);
  const [showPlan, setShowPlan] = useState(false);
  const [dietPlan, setDietPlan] = useState(null);
  const [tips, setTips] = useState([]);
  const navigate = useNavigate();

  const results = JSON.parse(sessionStorage.getItem('healthai_results') || '{}');
  const riskType = (results.risk?.heart?.score || 0) >= (results.risk?.diabetes?.score || 0) ? 'heart' : 'diabetes';
  const riskLevel = results.risk?.[riskType]?.level || 'low';

  const handleAnswer = (qKey, valueIndex) => {
    const question = LIFESTYLE_QUESTIONS[currentQ];
    const value = question.values[valueIndex];
    const newAnswers = { ...lifestyleAnswers, [qKey]: value };
    setLifestyleAnswers(newAnswers);

    if (currentQ < LIFESTYLE_QUESTIONS.length - 1) {
      setCurrentQ(currentQ + 1);
    } else {
      // Generate plan
      const plan = generateDietPlan(riskType, riskLevel, newAnswers);
      const lifestyle = getLifestyleTips(riskType, riskLevel);
      setDietPlan(plan);
      setTips(lifestyle);
      setShowPlan(true);
    }
  };

  const mealIcons = {
    breakfast: <Coffee size={20} color="var(--warning)" />,
    lunch: <Salad size={20} color="var(--success)" />,
    dinner: <Utensils size={20} color="var(--primary-blue)" />,
    snacks: <Apple size={20} color="var(--primary-red-light)" />
  };

  if (!showPlan) {
    const question = LIFESTYLE_QUESTIONS[currentQ];
    return (
      <div className="page" style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--gradient-hero)', padding: 'var(--space-4)'
      }}>
        <div style={{ maxWidth: 520, width: '100%', animation: 'fadeInUp 0.5s ease' }}>
          {/* Progress */}
          <div style={{ marginBottom: 'var(--space-8)', textAlign: 'center' }}>
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-sm)', marginBottom: 'var(--space-2)' }}>
              Question {currentQ + 1} of {LIFESTYLE_QUESTIONS.length}
            </p>
            <div style={{
              height: 4, background: 'var(--bg-glass)', borderRadius: 2, overflow: 'hidden'
            }}>
              <div style={{
                height: '100%', width: `${((currentQ + 1) / LIFESTYLE_QUESTIONS.length) * 100}%`,
                background: 'var(--gradient-accent)',
                transition: 'width 0.5s ease', borderRadius: 2
              }} />
            </div>
          </div>

          <div className="card" style={{ textAlign: 'center' }}>
            <div style={{
              width: 64, height: 64, borderRadius: 'var(--radius-xl)',
              background: 'rgba(56,161,105,0.1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto var(--space-6)'
            }}>
              <Leaf size={32} color="var(--success)" />
            </div>

            <h2 style={{ fontSize: 'var(--font-2xl)', fontWeight: 700, marginBottom: 'var(--space-6)' }}>
              {question.question}
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {question.options.map((opt, i) => (
                <button key={i} className="btn btn-outline btn-lg"
                  onClick={() => handleAnswer(question.key, i)}
                  style={{
                    width: '100%', justifyContent: 'center',
                    textAlign: 'center', padding: 'var(--space-4)'
                  }}>
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page" style={{ background: 'var(--gradient-hero)' }}>
      <div className="container" style={{ padding: 'var(--space-8) var(--space-6) var(--space-20)' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-10)', animation: 'fadeInUp 0.5s ease' }}>
          <div style={{
            width: 64, height: 64, borderRadius: 'var(--radius-xl)',
            background: 'rgba(56,161,105,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto var(--space-4)'
          }}>
            <Utensils size={32} color="var(--success)" />
          </div>
          <h1 style={{ fontSize: 'var(--font-4xl)', fontWeight: 800, marginBottom: 'var(--space-2)' }}>
            Your Personalized Health Plan
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Tailored diet and lifestyle recommendations based on your {riskType} risk assessment
          </p>
        </div>

        {/* Meal Plan */}
        <div className="card" style={{ marginBottom: 'var(--space-6)', animation: 'fadeInUp 0.5s ease 0.1s both' }}>
          <h2 style={{ fontSize: 'var(--font-2xl)', fontWeight: 700, marginBottom: 'var(--space-6)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            🍽️ Recommended Daily Meal Plan
          </h2>

          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 'var(--space-4)'
          }}>
            {Object.entries(dietPlan.plan).map(([meal, content]) => (
              <div key={meal} style={{
                padding: 'var(--space-4)',
                background: 'var(--bg-glass)',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--border-color)'
              }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 'var(--space-2)',
                  marginBottom: 'var(--space-3)', textTransform: 'capitalize'
                }}>
                  {mealIcons[meal]}
                  <h3 style={{ fontWeight: 700, fontSize: 'var(--font-lg)' }}>{meal}</h3>
                </div>
                {Array.isArray(content) ? (
                  <ul style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                    {content.map((item, i) => (
                      <li key={i} style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-sm)', display: 'flex', alignItems: 'flex-start', gap: 'var(--space-2)' }}>
                        <span style={{ color: 'var(--success)' }}>•</span> {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-sm)', lineHeight: 1.6 }}>{content}</p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Personalized Adjustments */}
        {dietPlan.adjustments?.length > 0 && (
          <div className="card" style={{ marginBottom: 'var(--space-6)', animation: 'fadeInUp 0.5s ease 0.2s both' }}>
            <h2 style={{ fontSize: 'var(--font-2xl)', fontWeight: 700, marginBottom: 'var(--space-4)' }}>
              🎯 Personalized Adjustments
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {dietPlan.adjustments.map((adj, i) => (
                <div key={i} style={{
                  padding: 'var(--space-3) var(--space-4)',
                  background: 'rgba(56,161,105,0.05)',
                  border: '1px solid rgba(56,161,105,0.15)',
                  borderRadius: 'var(--radius-lg)',
                  fontSize: 'var(--font-sm)', color: 'var(--text-secondary)', lineHeight: 1.6
                }}>
                  {adj}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Lifestyle Tips */}
        <div className="card" style={{ marginBottom: 'var(--space-8)', animation: 'fadeInUp 0.5s ease 0.3s both' }}>
          <h2 style={{ fontSize: 'var(--font-2xl)', fontWeight: 700, marginBottom: 'var(--space-4)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            💪 Lifestyle Improvements
          </h2>
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 'var(--space-3)'
          }}>
            {tips.map((tip, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)',
                padding: 'var(--space-3) var(--space-4)',
                background: 'var(--bg-glass)', borderRadius: 'var(--radius-lg)',
                fontSize: 'var(--font-sm)', color: 'var(--text-secondary)', lineHeight: 1.6
              }}>
                <CheckCircle size={16} color="var(--success)" style={{ flexShrink: 0, marginTop: 3 }} />
                {tip}
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 'var(--space-4)', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-primary btn-lg" onClick={() => navigate('/results')}>
            ← Back to Results
          </button>
          <button className="btn btn-outline btn-lg" onClick={() => navigate('/chat')}>
            New Analysis
          </button>
        </div>
      </div>
    </div>
  );
}
