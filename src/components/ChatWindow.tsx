import React, { useState, useRef, useEffect } from 'react';
import { Send, Search, Bell, Sparkles, User, Bot, Loader2, Brain, Image as ImageIcon, Video, MapPin, ExternalLink, Upload, X, Share2, Plus, Zap, Globe, Code, LayoutGrid } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Message, ImageConfig, PersonaType } from '../types';
import { VoiceController, speak } from './VoiceController';
import { LiveAudioController } from './LiveAudioController';
import { motion, AnimatePresence } from 'motion/react';
import { HelixIcon } from './HelixIcon';
import { PERSONAS } from '../services/gemini';

interface ChatWindowProps {
  messages: Message[];
  onSendMessage: (text: string, files?: File[]) => void;
  isTyping: boolean;
  isSpeaking: boolean;
  useThinking: boolean;
  setUseThinking: (val: boolean) => void;
  useFast: boolean;
  setUseFast: (val: boolean) => void;
  imageConfig: ImageConfig;
  setImageConfig: (val: ImageConfig) => void;
  personaId: PersonaType;
  setPersonaId: (val: PersonaType) => void;
  onNewChat: () => void;
  onToggleSidebar: () => void;
}

const ASPECT_RATIOS = ['1:1', '2:3', '3:2', '3:4', '4:3', '9:16', '16:9', '21:9'] as const;
const SIZES = ['1K', '2K', '4K'] as const;

export const ChatWindow: React.FC<ChatWindowProps> = ({
  messages,
  onSendMessage,
  isTyping,
  isSpeaking,
  useThinking,
  setUseThinking,
  useFast,
  setUseFast,
  imageConfig,
  setImageConfig,
  personaId,
  setPersonaId,
  onNewChat,
  onToggleSidebar,
}) => {
  const [input, setInput] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [showImageSettings, setShowImageSettings] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageSettingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (imageSettingsRef.current && !imageSettingsRef.current.contains(event.target as Node)) {
        setShowImageSettings(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((!input.trim() && files.length === 0) || isTyping) return;
    onSendMessage(input, files);
    setInput('');
    setFiles([]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleWake = () => {
    speak("I'm listening. How can I help you?");
  };

  return (
    <div className="flex-1 flex flex-col h-full relative bg-helix-bg">
      {/* Top Bar */}
      <div className="h-16 border-b border-white/5 flex items-center justify-between px-4 lg:px-6 bg-helix-bg/80 backdrop-blur-md z-10 shrink-0">
        <div className="flex items-center gap-2 lg:gap-4">
          <button 
            onClick={onToggleSidebar}
            className="lg:hidden p-2 hover:bg-white/5 rounded-lg text-helix-muted"
          >
            <LayoutGrid size={20} />
          </button>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-full border border-white/5">
            <div className={`w-2 h-2 rounded-full ${isTyping ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
            <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">
              {isTyping ? 'Processing' : 'Ready'}
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-2 lg:gap-3">
          <button className="hidden sm:flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-medium transition-all border border-white/5">
            <Share2 size={14} />
            <span className="hidden md:inline">Share</span>
          </button>
          <button 
            onClick={onNewChat}
            className="flex items-center gap-2 px-4 py-2 bg-helix-accent hover:bg-helix-accent/90 text-white rounded-xl text-xs font-medium transition-all shadow-lg shadow-helix-accent/20"
          >
            <Plus size={14} />
            <span className="hidden sm:inline">New Chat</span>
          </button>
        </div>
      </div>

      {/* Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-6 custom-scrollbar"
      >
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center max-w-5xl mx-auto">
            <div className="text-center space-y-4 mb-8 lg:mb-12">
              <h2 className="text-2xl sm:text-4xl font-display font-semibold tracking-tight">Welcome to Helix AI</h2>
              <p className="text-helix-muted max-w-lg mx-auto text-sm">
                Your intelligent workspace for automation, language, creativity, and development.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
              {[
                { title: 'Task Automation', icon: Zap, from: '#3b82f6', to: '#1d4ed8', desc: 'Streamline your daily workflows' },
                { title: 'Multi-language', icon: Globe, from: '#8b5cf6', to: '#6d28d9', desc: 'Translate and adapt content' },
                { title: 'Image Generation', icon: ImageIcon, from: '#ec4899', to: '#be185d', desc: 'Create stunning visual assets' },
                { title: 'Code Analysis', icon: Code, from: '#10b981', to: '#047857', desc: 'Debug and optimize your code' },
              ].map((card, i) => (
                <div 
                  key={i} 
                  className="gradient-card p-6 flex flex-col gap-4 group"
                  style={{ '--tw-gradient-from': card.from, '--tw-gradient-to': card.to } as any}
                  onClick={() => onSendMessage(card.title)}
                >
                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                    <card.icon size={20} className="text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm mb-1">{card.title}</h3>
                    <p className="text-[10px] text-helix-muted group-hover:text-white/70 transition-colors">{card.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center ${
                msg.role === 'user' ? 'bg-helix-accent' : 'bg-helix-card border border-white/10'
              }`}>
                {msg.role === 'user' ? <User size={16} /> : <HelixIcon size={18} />}
              </div>
              <div className={msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'}>
                {msg.metadata?.isThinking && (
                  <div className="flex items-center gap-2 mb-2 text-[10px] font-bold uppercase tracking-widest text-helix-accent opacity-80">
                    <Brain size={12} />
                    Thinking Process Active
                  </div>
                )}
                
                <div className="markdown-body text-sm leading-relaxed">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>

                {msg.metadata?.imageUrl && (
                  <img 
                    src={msg.metadata.imageUrl} 
                    alt="Generated" 
                    className="mt-4 rounded-xl border border-white/10 shadow-lg max-w-full h-auto"
                    referrerPolicy="no-referrer"
                  />
                )}

                {msg.metadata?.videoUrl && (
                  <video 
                    src={msg.metadata.videoUrl} 
                    controls 
                    className="mt-4 rounded-xl border border-white/10 shadow-lg w-full"
                  />
                )}

                {msg.metadata?.groundingChunks && (
                  <div className="mt-4 pt-4 border-t border-white/5 space-y-2">
                    <div className="text-[10px] font-bold text-helix-muted uppercase tracking-widest flex items-center gap-1">
                      <MapPin size={10} /> Sources
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {msg.metadata.groundingChunks.map((chunk: any, i: number) => (
                        chunk.web ? (
                          <a 
                            key={i}
                            href={chunk.web.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 px-2 py-1 bg-white/5 hover:bg-white/10 rounded-md text-[10px] transition-colors"
                          >
                            <ExternalLink size={10} />
                            {chunk.web.title || 'Source'}
                          </a>
                        ) : chunk.maps ? (
                          <a 
                            key={i}
                            href={chunk.maps.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 px-2 py-1 bg-white/5 hover:bg-white/10 rounded-md text-[10px] transition-colors"
                          >
                            <MapPin size={10} />
                            {chunk.maps.title || 'Location'}
                          </a>
                        ) : null
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isTyping && (
          <div className="flex gap-4">
            <div className="w-8 h-8 rounded-lg shrink-0 bg-helix-card border border-white/10 flex items-center justify-center">
              <HelixIcon size={18} />
            </div>
            <div className="chat-bubble-ai flex items-center gap-2">
              <Loader2 size={16} className="animate-spin opacity-50" />
              <span className="text-sm opacity-50">HELIX is processing...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-6">
        <div className="max-w-4xl mx-auto mb-4 flex flex-wrap gap-2">
          {files.map((file, i) => (
            <div key={i} className="flex items-center gap-2 px-3 py-1.5 bg-helix-card border border-white/10 rounded-lg text-xs">
              {file.type.startsWith('image/') ? <ImageIcon size={14} /> : <Video size={14} />}
              <span className="truncate max-w-[100px]">{file.name}</span>
              <button onClick={() => removeFile(i)} className="text-helix-muted hover:text-red-400">
                <X size={14} />
              </button>
            </div>
          ))}
        </div>

        <form 
          onSubmit={handleSubmit}
          className="max-w-4xl mx-auto flex flex-col gap-3"
        >
          <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar no-scrollbar">
            {['Generate a video of a sunset', 'What is task automation?', 'How to use multi-language support?', 'Generate a logo', 'Debug my React code'].map(q => (
              <button
                key={q}
                type="button"
                onClick={() => onSendMessage(q)}
                className="whitespace-nowrap px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-full text-[10px] text-helix-muted hover:text-white transition-all"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="relative group">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-1">
              <VoiceController 
                onTranscript={(text) => onSendMessage(text)}
                onWake={handleWake}
                isAITalking={isSpeaking}
              />
              <button 
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2 text-helix-muted hover:text-white transition-colors"
              >
                <Upload size={18} />
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                multiple 
                accept="image/*,video/*"
              />
            </div>
            
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message..."
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 sm:pl-24 pr-14 focus:outline-none focus:border-helix-accent/50 transition-all text-sm"
            />
            
            <button
              type="submit"
              disabled={(!input.trim() && files.length === 0) || isTyping}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-helix-muted hover:text-helix-accent disabled:opacity-30 transition-all"
            >
              <Send size={18} />
            </button>
          </div>
          
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-4">
              <div className="hidden xs:flex items-center gap-2">
                <Sparkles size={12} className="text-helix-accent" />
                <span className="text-[10px] text-helix-muted font-medium uppercase tracking-wider">Helix Intelligence</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button 
                type="button"
                onClick={() => setUseThinking(!useThinking)}
                className={`text-[10px] font-bold uppercase tracking-widest transition-colors ${useThinking ? 'text-helix-accent' : 'text-helix-muted hover:text-white'}`}
              >
                Thinking
              </button>
              <button 
                type="button"
                onClick={() => setUseFast(!useFast)}
                className={`text-[10px] font-bold uppercase tracking-widest transition-colors ${useFast ? 'text-emerald-400' : 'text-helix-muted hover:text-white'}`}
              >
                Fast
              </button>
              <div className="relative" ref={imageSettingsRef}>
                <button 
                  type="button"
                  onClick={() => setShowImageSettings(!showImageSettings)}
                  className={`flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest transition-colors ${showImageSettings ? 'text-helix-accent' : 'text-helix-muted hover:text-white'}`}
                >
                  <ImageIcon size={12} />
                  Image
                </button>
                
                <AnimatePresence>
                  {showImageSettings && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute bottom-full right-0 mb-4 w-64 bg-helix-card border border-white/10 rounded-2xl p-4 shadow-2xl z-50 space-y-4"
                    >
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-helix-muted">Size</label>
                        <div className="grid grid-cols-3 gap-2">
                          {SIZES.map(s => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setImageConfig({ ...imageConfig, size: s as any })}
                              className={`py-1.5 rounded-lg text-[10px] font-bold border transition-all ${
                                imageConfig.size === s 
                                  ? 'bg-helix-accent/20 border-helix-accent text-helix-accent' 
                                  : 'bg-white/5 border-white/5 text-helix-muted hover:bg-white/10'
                              }`}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-helix-muted">Aspect Ratio</label>
                        <div className="grid grid-cols-4 gap-2">
                          {ASPECT_RATIOS.map(r => (
                            <button
                              key={r}
                              type="button"
                              onClick={() => setImageConfig({ ...imageConfig, aspectRatio: r as any })}
                              className={`py-1.5 rounded-lg text-[10px] font-bold border transition-all ${
                                imageConfig.aspectRatio === r 
                                  ? 'bg-helix-accent/20 border-helix-accent text-helix-accent' 
                                  : 'bg-white/5 border-white/5 text-helix-muted hover:bg-white/10'
                              }`}
                            >
                              {r}
                            </button>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
