import React from 'react';
import { X, Moon, Sun, Monitor, Bell, BellOff, User, Check, Volume2, Trash2 } from 'lucide-react';
import { Settings, PersonaType, VoiceName } from '../types';
import { PERSONAS } from '../services/gemini';
import { motion, AnimatePresence } from 'motion/react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: Settings;
  onUpdateSettings: (settings: Settings) => void;
  onClearData: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onClearData,
}) => {
  const [showClearConfirm, setShowClearConfirm] = React.useState(false);

  if (!isOpen) return null;

  const themes: { id: Settings['theme'], icon: any, label: string }[] = [
    { id: 'dark', icon: Moon, label: 'Dark' },
    { id: 'light', icon: Sun, label: 'Light' },
    { id: 'system', icon: Monitor, label: 'System' },
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-lg bg-helix-card border border-white/10 rounded-3xl overflow-hidden shadow-2xl"
        >
          <div className="p-6 border-b border-white/5 flex items-center justify-between">
            <h2 className="text-xl font-display font-bold">Settings</h2>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-white/5 rounded-full text-helix-muted transition-all"
            >
              <X size={20} />
            </button>
          </div>

          <div className="p-8 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
            {/* Theme */}
            <section className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-helix-muted">Appearance</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {themes.map(({ id, icon: Icon, label }) => (
                  <button
                    key={id}
                    onClick={() => onUpdateSettings({ ...settings, theme: id })}
                    className={`flex flex-col items-center gap-3 p-4 rounded-2xl border transition-all ${
                      settings.theme === id 
                        ? 'bg-helix-accent/10 border-helix-accent text-helix-accent' 
                        : 'bg-white/5 border-white/5 text-helix-muted hover:bg-white/10'
                    }`}
                  >
                    <Icon size={20} />
                    <span className="text-xs font-medium">{label}</span>
                  </button>
                ))}
              </div>
            </section>

            {/* Notifications */}
            <section className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-helix-muted">Notifications</h3>
              <button
                onClick={() => onUpdateSettings({ ...settings, notifications: !settings.notifications })}
                className="w-full flex items-center justify-between p-4 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 transition-all"
              >
                <div className="flex items-center gap-4">
                  <div className={`p-2 rounded-xl ${settings.notifications ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                    {settings.notifications ? <Bell size={20} /> : <BellOff size={20} />}
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium">Push Notifications</p>
                    <p className="text-[10px] text-helix-muted">Get alerted for new messages and tasks</p>
                  </div>
                </div>
                <div className={`w-10 h-6 rounded-full relative transition-all ${settings.notifications ? 'bg-helix-accent' : 'bg-white/10'}`}>
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.notifications ? 'right-1' : 'left-1'}`} />
                </div>
              </button>
            </section>

            {/* Default Persona */}
            <section className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-helix-muted">Default Persona</h3>
              <div className="space-y-2">
                {(Object.keys(PERSONAS) as PersonaType[]).map(id => {
                  const persona = PERSONAS[id];
                  return (
                    <button
                      key={id}
                      onClick={() => onUpdateSettings({ ...settings, defaultPersona: id, voice: persona.voice })}
                      className={`w-full flex items-center gap-4 p-4 rounded-2xl border transition-all ${
                        settings.defaultPersona === id 
                          ? 'bg-helix-accent/10 border-helix-accent' 
                          : 'bg-white/5 border-white/5 hover:bg-white/10'
                      }`}
                    >
                      <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center text-xl">
                        {persona.icon}
                      </div>
                      <div className="flex-1 text-left">
                        <p className="text-sm font-medium">{persona.name}</p>
                        <p className="text-[10px] text-helix-muted">{persona.description}</p>
                      </div>
                      {settings.defaultPersona === id && (
                        <div className="w-6 h-6 bg-helix-accent rounded-full flex items-center justify-center text-white">
                          <Check size={14} />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Voice Selection */}
            <section className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-helix-muted">Voice Selection</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'] as VoiceName[]).map(v => (
                  <button
                    key={v}
                    onClick={() => onUpdateSettings({ ...settings, voice: v })}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                      settings.voice === v 
                        ? 'bg-helix-accent/10 border-helix-accent text-helix-accent' 
                        : 'bg-white/5 border-white/5 text-helix-muted hover:bg-white/10'
                    }`}
                  >
                    <Volume2 size={16} />
                    <span className="text-xs font-medium">{v}</span>
                  </button>
                ))}
              </div>
            </section>

            {/* Danger Zone */}
            <section className="space-y-4 pt-4 border-t border-white/5">
              <h3 className="text-xs font-bold uppercase tracking-widest text-red-400">Danger Zone</h3>
              {showClearConfirm ? (
                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl space-y-4">
                  <p className="text-sm text-red-400 font-medium">Are you sure? This will delete all your data permanently.</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        onClearData();
                        setShowClearConfirm(false);
                      }}
                      className="flex-1 py-2 bg-red-500 hover:bg-red-600 text-white text-xs font-bold rounded-xl transition-all"
                    >
                      Yes, Clear Everything
                    </button>
                    <button
                      onClick={() => setShowClearConfirm(false)}
                      className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-white text-xs font-bold rounded-xl transition-all"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowClearConfirm(true)}
                  className="w-full flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 hover:bg-red-500/20 transition-all"
                >
                  <Trash2 size={20} />
                  <div className="text-left">
                    <p className="text-sm font-medium">Clear All Data</p>
                    <p className="text-[10px] opacity-70">Delete all conversations, folders, and reset settings</p>
                  </div>
                </button>
              )}
            </section>
          </div>

          <div className="p-6 bg-white/5 border-t border-white/5 flex justify-end">
            <button
              onClick={onClose}
              className="px-6 py-2.5 bg-helix-accent hover:bg-helix-accent/90 text-white font-bold rounded-xl transition-all active:scale-95 shadow-lg shadow-helix-accent/20"
            >
              Done
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
