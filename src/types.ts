export interface Message {
  id: string;
  project_id: string;
  role: 'user' | 'model';
  content: string;
  uid: string;
  created_at: string;
  type?: 'text' | 'image' | 'video' | 'audio';
  metadata?: {
    imageUrl?: string;
    videoUrl?: string;
    audioUrl?: string;
    groundingChunks?: any[];
    isThinking?: boolean;
    aspectRatio?: string;
    imageSize?: string;
  };
}

export interface Project {
  id: string;
  name: string;
  uid: string;
  created_at: string;
  folderId?: string;
}

export interface Folder {
  id: string;
  name: string;
  uid: string;
  created_at: string;
}

export interface VoiceState {
  isListening: boolean;
  isSpeaking: boolean;
  transcript: string;
}

export interface ImageConfig {
  size: '1K' | '2K' | '4K';
  aspectRatio: '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '9:16' | '16:9' | '21:9';
}

export type PersonaType = 'standard' | 'professional' | 'creative' | 'sarcastic' | 'zen';

export type VoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export interface Persona {
  id: PersonaType;
  name: string;
  description: string;
  instruction: string;
  icon: string;
  voice: VoiceName;
}

export interface Settings {
  theme: 'dark' | 'light' | 'system';
  notifications: boolean;
  defaultPersona: PersonaType;
  voice: VoiceName;
}
