import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { VoiceState } from '../types';

interface VoiceControllerProps {
  onTranscript: (text: string) => void;
  onWake: () => void;
  isAITalking: boolean;
}

export const VoiceController: React.FC<VoiceControllerProps> = ({
  onTranscript,
  onWake,
  isAITalking,
}) => {
  const [state, setState] = useState<VoiceState>({
    isListening: false,
    isSpeaking: false,
    transcript: '',
  });

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        onTranscript(transcript);
        setState(s => ({ ...s, isListening: false, transcript: '' }));
      };

      recognitionRef.current.onend = () => {
        setState(s => ({ ...s, isListening: false }));
      };

      recognitionRef.current.onerror = (event: any) => {
        if (event.error === 'no-speech') {
          // Silently handle no-speech to avoid console clutter
          console.warn('Speech recognition: No speech detected.');
        } else {
          console.error('Speech recognition error', event.error);
        }
        setState(s => ({ ...s, isListening: false }));
      };
    }
  }, [onTranscript]);

  const toggleListening = () => {
    if (state.isListening) {
      recognitionRef.current?.stop();
    } else {
      try {
        onWake();
        recognitionRef.current?.start();
        setState(s => ({ ...s, isListening: true }));
      } catch (err) {
        console.error('Failed to start speech recognition', err);
        setState(s => ({ ...s, isListening: false }));
      }
    }
  };

  return (
    <div className="flex items-center">
      <button
        type="button"
        onClick={toggleListening}
        className={`p-2 transition-all active:scale-90 ${
          state.isListening 
            ? 'text-red-500 animate-pulse' 
            : 'text-helix-muted hover:text-white'
        }`}
        title={state.isListening ? 'Stop Listening' : 'Voice Input'}
      >
        {state.isListening ? <MicOff size={18} /> : <Mic size={18} />}
      </button>
      
      {isAITalking && (
        <div className="flex items-center gap-1 px-2 py-0.5 bg-helix-accent/20 text-helix-accent rounded-full text-[8px] font-bold uppercase tracking-widest animate-pulse">
          <Volume2 size={10} />
          Speaking
        </div>
      )}
    </div>
  );
};

export const speak = (text: string) => {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.0;
  utterance.pitch = 1.0;
  window.speechSynthesis.speak(utterance);
};
