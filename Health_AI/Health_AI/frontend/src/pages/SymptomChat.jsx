import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import DisclaimerModal from '../components/DisclaimerModal';
import VoiceButton, { speakText } from '../components/VoiceButton';
import {
  analyzeSymptoms, classifyCondition, buildQuestionQueue,
  getNextQuestion, hasEnoughData, getQuestionData,
  isEmergency, getConditionIntro, getConditionLabel
} from '../engine/symptomAnalyzer';
import { calculateRisk } from '../engine/riskPredictor';
import { Send, Bot, User, Volume2, VolumeX, Stethoscope, Heart, Activity, RotateCcw } from 'lucide-react';

const STAGES = {
  DISCLAIMER: 'disclaimer',
  INITIAL: 'initial',
  QUESTIONING: 'questioning',
  ANALYZING: 'analyzing',
  DONE: 'done'
};

export default function SymptomChat() {
  const [stage, setStage] = useState(STAGES.DISCLAIMER);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [detectedSymptoms, setDetectedSymptoms] = useState([]);
  const [condition, setCondition] = useState(null);
  const [answers, setAnswers] = useState({});
  const [questionQueues, setQuestionQueues] = useState({});
  const [askedKeys, setAskedKeys] = useState([]);
  const [currentQuestionKey, setCurrentQuestionKey] = useState(null);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [questionsAsked, setQuestionsAsked] = useState(0);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { savePrediction, user } = useAuth();

  // Use refs to avoid stale closures in async callbacks
  const activeConditionRef = useRef(null);
  const conditionRef = useRef(null);
  const detectedSymptomsRef = useRef([]);
  const answersRef = useRef({});

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    if (stage === STAGES.INITIAL && inputRef.current) {
      inputRef.current.focus();
    }
  }, [stage]);

  // ─── Message helpers ──────────────────────────────────────
  const addMessage = useCallback((text, sender, options = null, meta = null) => {
    setMessages(prev => [...prev, { text, sender, options, meta, id: Date.now() + Math.random() }]);
    if (sender === 'bot' && voiceEnabled) {
      speakText(text.replace(/\*\*/g, ''));
    }
  }, [voiceEnabled]);

  const addBotMessage = useCallback((text, options = null, delay = 600, meta = null) => {
    setIsTyping(true);
    return new Promise(resolve => {
      setTimeout(() => {
        setIsTyping(false);
        setMessages(prev => [...prev, { text, sender: 'bot', options, meta, id: Date.now() + Math.random() }]);
        if (voiceEnabled) speakText(text.replace(/\*\*/g, ''));
        resolve();
      }, delay);
    });
  }, [voiceEnabled]);

  // ─── Disclaimer ───────────────────────────────────────────
  const handleDisclaimerAccept = () => {
    setStage(STAGES.INITIAL);
    addBotMessage(
      "👋 Hello! I'm your AI Health Assistant. I specialize in assessing risk for **Diabetes** and **Heart Disease / Stroke**.\n\n" +
      "Please describe your symptoms in detail. I'll identify the condition they relate to and ask only the most relevant questions — just like a real doctor consultation.\n\n" +
      "You can type your symptoms or tap the 🎤 microphone button to speak.",
      null, 300
    );
  };

  // ─── Symptom input ────────────────────────────────────────
  const handleSymptomInput = (text) => {
    if (!text.trim()) return;
    addMessage(text, 'user');
    setInputValue('');

    const detected = analyzeSymptoms(text);
    const combined = [...detectedSymptoms];
    const existingKeys = new Set(combined.map(s => s.key));
    for (const s of detected) {
      if (!existingKeys.has(s.key)) {
        combined.push(s);
        existingKeys.add(s.key);
      }
    }
    setDetectedSymptoms(combined);
    detectedSymptomsRef.current = combined;

    if (combined.length === 0) {
      addBotMessage(
        "I wasn't able to identify specific symptoms related to heart disease or diabetes from your description.\n\n" +
        "Could you try describing your symptoms more specifically? For example:\n" +
        "• **Heart-related:** chest pain, shortness of breath, palpitations, arm pain, dizziness\n" +
        "• **Diabetes-related:** frequent urination, excessive thirst, unexplained weight loss, blurred vision, numbness",
        null, 800
      );
      return;
    }

    const cond = classifyCondition(combined);
    setCondition(cond);
    conditionRef.current = cond;

    if (cond === 'unrelated') {
      addBotMessage(
        "The symptoms you described don't clearly match heart disease or diabetes patterns. Could you provide more details or mention other symptoms you're experiencing?",
        null, 800
      );
      return;
    }

    const intro = getConditionIntro(cond, combined);
    addBotMessage(intro, null, 800);

    const queues = buildQuestionQueue(cond, combined);
    setQuestionQueues(queues);

    const startCond = cond === 'both' ? 'heart' : cond;
    activeConditionRef.current = startCond;

    setTimeout(() => {
      if (cond === 'both') {
        addBotMessage(
          `Let's start by assessing your **${getConditionLabel('heart')}** risk based on your cardiovascular symptoms.`,
          null, 400
        );
        setTimeout(() => askNextQuestion(startCond, queues[startCond], [], {}), 1000);
      } else {
        askNextQuestion(startCond, queues[startCond], [], {});
      }
      setStage(STAGES.QUESTIONING);
    }, 1600);
  };

  // ─── Question flow ─────────────────────────────────────────
  // All parameters explicit — no stale state closures
  const askNextQuestion = (cond, queue, asked, ans) => {
    if (hasEnoughData(cond, asked)) {
      handleConditionComplete(cond, asked, ans);
      return;
    }

    const nextKey = getNextQuestion(cond, queue, asked, ans);
    if (!nextKey) {
      handleConditionComplete(cond, asked, ans);
      return;
    }

    const qData = getQuestionData(cond, nextKey);
    if (!qData) {
      handleConditionComplete(cond, asked, ans);
      return;
    }

    setCurrentQuestionKey(nextKey);
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      setMessages(prev => [...prev, {
        text: qData.question,
        sender: 'bot',
        options: qData.options,
        meta: { condition: cond, questionKey: nextKey },
        id: Date.now() + Math.random()
      }]);
    }, 500);
  };

  const handleOptionClick = (optionIndex, meta) => {
    if (!meta) return;
    const { condition: cond, questionKey } = meta;
    const qData = getQuestionData(cond, questionKey);
    if (!qData) return;

    addMessage(qData.options[optionIndex], 'user');
    const newAnswers = { ...answersRef.current, [questionKey]: optionIndex };
    setAnswers(newAnswers);
    answersRef.current = newAnswers;

    const newAsked = [...askedKeys, questionKey];
    setAskedKeys(newAsked);
    setQuestionsAsked(prev => prev + 1);

    // Use current questionQueues from state via closure — pass explicitly
    setTimeout(() => {
      askNextQuestion(cond, questionQueues[cond] || [], newAsked, newAnswers);
    }, 400);
  };

  // FIX: Pass activeCond explicitly — no more reading stale state
  const handleConditionComplete = (completedCond, asked, ans) => {
    const currentActiveCond = activeConditionRef.current;
    const currentCondition = conditionRef.current;

    if (currentCondition === 'both' && completedCond === 'heart' && currentActiveCond === 'heart') {
      activeConditionRef.current = 'diabetes';

      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        setMessages(prev => [...prev, {
          text: `✅ Heart assessment data collected.\n\nNow let's assess your **${getConditionLabel('diabetes')}** risk based on your metabolic symptoms.`,
          sender: 'bot', options: null, meta: null, id: Date.now() + Math.random()
        }]);
        setTimeout(() => {
          askNextQuestion('diabetes', questionQueues['diabetes'] || [], asked, ans);
        }, 1200);
      }, 600);
      return;
    }

    // Done with all conditions — run prediction
    finishAnalysis(ans);
  };

  // ─── Final analysis ───────────────────────────────────────
  const finishAnalysis = (finalAnswers) => {
    setStage(STAGES.ANALYZING);
    const ans = finalAnswers || answersRef.current;
    const cond = conditionRef.current;
    const symptoms = detectedSymptomsRef.current;

    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      setMessages(prev => [...prev, {
        text: '⚙️ Analyzing your responses and calculating risk levels...',
        sender: 'bot', options: null, meta: null, id: Date.now() + Math.random()
      }]);
    }, 400);

    setTimeout(() => {
      const risk = calculateRisk(cond, symptoms, ans);
      const emergency = isEmergency(symptoms, ans);

      if (user) {
        savePrediction({
          symptoms: symptoms.map(s => s.key),
          condition: cond,
          diabetesRisk: risk.diabetes || { score: 0, level: 'low', details: { summary: 'Not assessed', steps: [] } },
          heartRisk: risk.heart || { score: 0, level: 'low', details: { summary: 'Not assessed', steps: [] } },
          emergency
        });
      }

      sessionStorage.setItem('healthai_results', JSON.stringify({
        symptoms, condition: cond, risk, emergency, answers: ans
      }));

      setStage(STAGES.DONE);

      let summary = '✅ **Analysis Complete!**\n\n';
      if (risk.heart) summary += `❤️ **Heart Disease Risk:** ${risk.heart.level.toUpperCase()} (${risk.heart.score}%)\n`;
      if (risk.diabetes) summary += `🩸 **Diabetes Risk:** ${risk.diabetes.level.toUpperCase()} (${risk.diabetes.score}%)\n`;
      if (emergency) summary += '\n🚨 **EMERGENCY INDICATORS DETECTED** — Your symptoms suggest a serious condition requiring immediate attention!\n';
      summary += '\nClick **View Full Results** for detailed analysis, next steps, and recommendations.';

      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        setMessages(prev => [...prev, {
          text: summary, sender: 'bot', options: null, meta: null, id: Date.now() + Math.random()
        }]);
        setTimeout(() => {
          setMessages(prev => [...prev, { text: '', sender: 'action', options: null, meta: null, id: Date.now() + Math.random() }]);
        }, 800);
      }, 1500);
    }, 2400);
  };

  // ─── Input handlers ───────────────────────────────────────
  const handleSend = () => {
    if (stage === STAGES.INITIAL || stage === STAGES.QUESTIONING) {
      if (!inputValue.trim()) return;
      if (stage === STAGES.INITIAL) {
        handleSymptomInput(inputValue);
      } else {
        // In questioning, allow free text symptom additions
        addMessage(inputValue, 'user');
        const newDetected = analyzeSymptoms(inputValue);
        const combined = [...detectedSymptomsRef.current];
        const existingKeys = new Set(combined.map(s => s.key));
        for (const s of newDetected) {
          if (!existingKeys.has(s.key)) { combined.push(s); existingKeys.add(s.key); }
        }
        detectedSymptomsRef.current = combined;
        setDetectedSymptoms(combined);
        setInputValue('');
        addBotMessage("Got it! I've noted that additional symptom. Please continue selecting the options above.", null, 600);
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleReset = () => {
    setStage(STAGES.INITIAL);
    setMessages([]);
    setInputValue('');
    setDetectedSymptoms([]);
    setCondition(null);
    setAnswers({});
    setQuestionQueues({});
    setAskedKeys([]);
    setCurrentQuestionKey(null);
    setIsTyping(false);
    setQuestionsAsked(0);
    activeConditionRef.current = null;
    conditionRef.current = null;
    detectedSymptomsRef.current = [];
    answersRef.current = {};
    addBotMessage(
      "👋 Hello! I'm your AI Health Assistant. I specialize in assessing risk for **Diabetes** and **Heart Disease / Stroke**.\n\n" +
      "Please describe your symptoms in detail. I'll identify the condition they relate to and ask only the most relevant questions.\n\n" +
      "You can type your symptoms or tap the 🎤 microphone button to speak.",
      null, 300
    );
  };

  // ─── Render ───────────────────────────────────────────────
  if (stage === STAGES.DISCLAIMER) {
    return <DisclaimerModal onAccept={handleDisclaimerAccept} />;
  }

  const activeCond = activeConditionRef.current;
  const showInput = stage === STAGES.INITIAL || stage === STAGES.QUESTIONING;

  const renderBotAvatar = (meta) => {
    const c = meta?.condition || activeCond;
    return (
      <div className="chat-avatar chat-avatar-bot" style={{
        background: c === 'heart' ? 'var(--gradient-red)' :
          c === 'diabetes' ? 'var(--gradient-blue)' : 'var(--gradient-accent)'
      }}>
        {c === 'heart' ? <Heart size={14} color="white" /> :
          c === 'diabetes' ? <Activity size={14} color="white" /> :
          <Bot size={15} color="white" />}
      </div>
    );
  };

  const renderText = (text) => {
    return text.split('**').map((part, i) =>
      i % 2 === 1
        ? <strong key={i} style={{ color: 'var(--primary-blue-light)', fontWeight: 700 }}>{part}</strong>
        : <span key={i}>{part}</span>
    );
  };

  return (
    <div className="chat-page">
      {/* ── Header ── */}
      <header className="chat-header">
        <div className="chat-header-left">
          <div className="chat-header-avatar">
            <Stethoscope size={18} color="white" />
          </div>
          <div>
            <div className="chat-header-title">AI Health Assistant</div>
            <div className="chat-header-status">
              <span className="chat-status-dot" />
              <span className="chat-status-label">Online</span>
              {activeCond && (
                <span className="chat-condition-badge" style={{
                  background: activeCond === 'heart' ? 'rgba(229,62,62,0.12)' : 'rgba(49,130,206,0.12)',
                  borderColor: activeCond === 'heart' ? 'rgba(229,62,62,0.3)' : 'rgba(49,130,206,0.3)',
                  color: activeCond === 'heart' ? 'var(--primary-red-light)' : 'var(--primary-blue-light)',
                }}>
                  {activeCond === 'heart' ? <Heart size={10} /> : <Activity size={10} />}
                  Assessing {getConditionLabel(activeCond)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="chat-header-right">
          {questionsAsked > 0 && stage === STAGES.QUESTIONING && (
            <span className="chat-q-counter">Q{questionsAsked}</span>
          )}
          {stage !== STAGES.INITIAL && stage !== STAGES.DISCLAIMER && (
            <button className="chat-icon-btn" onClick={handleReset} title="Start over">
              <RotateCcw size={15} />
            </button>
          )}
          <button
            className={`chat-icon-btn ${voiceEnabled ? 'chat-icon-btn--active' : ''}`}
            onClick={() => setVoiceEnabled(v => !v)}
            title={voiceEnabled ? 'Disable voice' : 'Enable voice'}
          >
            {voiceEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
        </div>
      </header>

      {/* ── Messages ── */}
      <div className="chat-messages">
        <div className="chat-messages-inner">
          {messages.map((msg) => {
            if (msg.sender === 'action') {
              return (
                <div key={msg.id} className="chat-action-row">
                  <button className="btn btn-primary btn-lg chat-results-btn" onClick={() => navigate('/results')}>
                    View Full Results →
                  </button>
                </div>
              );
            }

            const isBot = msg.sender === 'bot';

            return (
              <div key={msg.id} className={`chat-message-row ${isBot ? 'chat-message-row--bot' : 'chat-message-row--user'}`}>
                {isBot && renderBotAvatar(msg.meta)}

                <div className="chat-bubble-wrap">
                  <div className={`chat-bubble ${isBot ? 'chat-bubble--bot' : 'chat-bubble--user'}`}
                    style={!isBot ? { background: 'var(--gradient-blue)' } : {}}
                  >
                    {msg.text && renderText(msg.text)}
                  </div>

                  {/* Option buttons — only for the latest unanswered question */}
                  {msg.options && msg.meta && stage === STAGES.QUESTIONING && msg.meta.questionKey === currentQuestionKey && (
                    <div className="chat-options">
                      {msg.options.map((opt, i) => (
                        <button
                          key={i}
                          className="chat-option-btn"
                          onClick={() => handleOptionClick(i, msg.meta)}
                          style={{
                            borderColor: msg.meta.condition === 'heart'
                              ? 'rgba(229,62,62,0.25)' : 'rgba(49,130,206,0.25)'
                          }}
                        >
                          <span className="chat-option-num">{i + 1}</span>
                          {opt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {!isBot && (
                  <div className="chat-avatar chat-avatar-user">
                    <User size={15} color="white" />
                  </div>
                )}
              </div>
            );
          })}

          {/* Typing indicator */}
          {isTyping && (
            <div className="chat-message-row chat-message-row--bot">
              {renderBotAvatar(null)}
              <div className="chat-typing">
                <span className="chat-typing-dot" style={{ animationDelay: '0s' }} />
                <span className="chat-typing-dot" style={{ animationDelay: '0.2s' }} />
                <span className="chat-typing-dot" style={{ animationDelay: '0.4s' }} />
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>
      </div>

      {/* ── Input bar ── */}
      {showInput && (
        <div className="chat-input-bar">
          <div className="chat-input-inner">
            <VoiceButton
              onResult={(text) => {
                setInputValue(text);
                setTimeout(() => handleSymptomInput(text), 200);
              }}
            />
            <input
              ref={inputRef}
              className="chat-input-field"
              placeholder={stage === STAGES.INITIAL
                ? 'Describe your symptoms here…'
                : 'Add more symptoms or context…'}
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button
              className={`chat-send-btn ${inputValue.trim() ? 'chat-send-btn--active' : ''}`}
              onClick={handleSend}
              disabled={!inputValue.trim()}
            >
              <Send size={17} />
            </button>
          </div>
          <p className="chat-input-hint">
            {stage === STAGES.INITIAL
              ? '🎤 Speak or type symptoms · Press Enter to send'
              : '🎤 Speak or type to add context · Select an option above to continue'}
          </p>
        </div>
      )}

      {/* Analyzing spinner */}
      {stage === STAGES.ANALYZING && (
        <div className="chat-analyzing-bar">
          <span className="chat-analyzing-spinner" />
          Analyzing your health data…
        </div>
      )}
    </div>
  );
}
