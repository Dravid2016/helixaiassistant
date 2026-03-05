import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, Radio } from 'lucide-react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { playPCM } from '../utils/media';

interface LiveAudioControllerProps {
  onTranscript: (text: string) => void;
  onInterrupted: () => void;
}

export const LiveAudioController: React.FC<LiveAudioControllerProps> = ({
  onTranscript,
  onInterrupted,
}) => {
  const [isActive, setIsActive] = useState(false);
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startSession = async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    
    try {
      const sessionPromise = ai.live.connect({
        model: "gemini-2.5-flash-native-audio-preview-09-2025",
        callbacks: {
          onopen: async () => {
            setIsActive(true);
            // Setup audio capture
            streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioContextRef.current = new AudioContext({ sampleRate: 16000 });
            const source = audioContextRef.current.createMediaStreamSource(streamRef.current);
            const processor = audioContextRef.current.createScriptProcessor(4096, 1, 1);

            source.connect(processor);
            processor.connect(audioContextRef.current.destination);

            processor.onaudioprocess = (e) => {
              if (!isActive) return;
              const inputData = e.inputBuffer.getChannelData(0);
              // Convert to PCM16
              const pcm16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) {
                pcm16[i] = Math.max(-1, Math.min(1, inputData[i])) * 0x7FFF;
              }
              const base64Data = btoa(String.fromCharCode(...new Uint8Array(pcm16.buffer)));
              sessionPromise.then(session => 
                session.sendRealtimeInput({ media: { data: base64Data, mimeType: 'audio/pcm;rate=16000' } })
              );
            };
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.modelTurn?.parts[0]?.inlineData?.data) {
              const base64Audio = message.serverContent.modelTurn.parts[0].inlineData.data;
              await playPCM(base64Audio);
            }
            if (message.serverContent?.interrupted) {
              onInterrupted();
            }
            if (message.serverContent?.modelTurn?.parts[0]?.text) {
              onTranscript(message.serverContent.modelTurn.parts[0].text);
            }
          },
          onclose: () => setIsActive(false),
          onerror: (e) => console.error("Live API Error:", e),
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction: "You are HELIX in live conversation mode. Be brief and helpful.",
        },
      });
      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error("Failed to connect to Live API", err);
    }
  };

  const stopSession = () => {
    sessionRef.current?.close();
    streamRef.current?.getTracks().forEach(t => t.stop());
    audioContextRef.current?.close();
    setIsActive(false);
  };

  return (
    <button
      onClick={isActive ? stopSession : startSession}
      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all ${
        isActive ? 'bg-red-500 text-white animate-pulse' : 'bg-white/5 text-helix-muted hover:text-white'
      }`}
    >
      <Radio size={16} className={isActive ? 'animate-spin' : ''} />
      <span className="text-xs font-medium">{isActive ? 'Live Active' : 'Go Live'}</span>
    </button>
  );
};
