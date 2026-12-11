import { useState, useRef } from 'react';
import { Mic, MicOff } from 'lucide-react';

export default function VoiceButton({ onResult, disabled }) {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  const toggleListening = () => {
    if (!SpeechRecognition) {
      alert('Voice input is not supported in your browser. Please use Chrome or Edge.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      onResult(transcript);
      setIsListening(false);
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  if (!SpeechRecognition) return null;

  return (
    <button
      className="btn btn-icon"
      onClick={toggleListening}
      disabled={disabled}
      style={{
        background: isListening ? 'var(--gradient-red)' : 'var(--bg-glass)',
        border: `1px solid ${isListening ? 'var(--primary-red)' : 'var(--border-color)'}`,
        color: isListening ? 'white' : 'var(--text-secondary)',
        animation: isListening ? 'pulse-danger 1.5s infinite' : 'none',
        flexShrink: 0
      }}
      title={isListening ? 'Stop recording' : 'Start voice input'}
    >
      {isListening ? <MicOff size={20} /> : <Mic size={20} />}
    </button>
  );
}

export function speakText(text) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.9;
  utterance.pitch = 1;
  utterance.lang = 'en-US';
  window.speechSynthesis.speak(utterance);
}
