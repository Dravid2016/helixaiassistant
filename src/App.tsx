import { useState, useEffect, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatWindow } from './components/ChatWindow';
import { HelixIcon } from './components/HelixIcon';
import { Message, Project, ImageConfig, Folder, PersonaType, Settings } from './types';
import { gemini } from './services/gemini';
import { speak } from './components/VoiceController';
import { playPCM, fetchProtectedVideo } from './utils/media';
import { Key, X, LogIn } from 'lucide-react';
import { SettingsModal } from './components/SettingsModal';
import { auth, db, signInWithGoogle, handleFirestoreError, OperationType } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, where, onSnapshot, orderBy, doc, setDoc, deleteDoc, updateDoc, writeBatch } from 'firebase/firestore';

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [useThinking, setUseThinking] = useState(false);
  const [useFast, setUseFast] = useState(false);
  const [imageConfig, setImageConfig] = useState<ImageConfig>({ size: '1K', aspectRatio: '1:1' });
  const [location, setLocation] = useState<{ lat: number, lng: number } | null>(null);
  const [hasApiKey, setHasApiKey] = useState(true);
  const [showKeyOverlay, setShowKeyOverlay] = useState(false);
  const [personaId, setPersonaId] = useState<PersonaType>('standard');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [settings, setSettings] = useState<Settings>(() => {
    const saved = localStorage.getItem('helix_settings');
    if (saved) return JSON.parse(saved);
    return {
      theme: 'dark',
      notifications: true,
      defaultPersona: 'standard',
      voice: 'Zephyr',
    };
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    localStorage.setItem('helix_settings', JSON.stringify(settings));
    // Apply theme
    if (settings.theme === 'dark' || (settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings]);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        const envKey = typeof process !== 'undefined' && process.env ? process.env.GEMINI_API_KEY : undefined;
        if (!hasKey && !envKey) {
          setShowKeyOverlay(true);
        }
        setHasApiKey(hasKey || !!envKey);
      }
    };
    checkKey();
  }, []);

  useEffect(() => {
    if (!user) return;

    // Listen to Folders
    const foldersQuery = query(
      collection(db, 'folders'),
      where('uid', '==', user.uid),
      orderBy('created_at', 'desc')
    );
    const unsubFolders = onSnapshot(foldersQuery, (snapshot) => {
      setFolders(snapshot.docs.map(doc => doc.data() as Folder));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'folders'));

    // Listen to Projects
    const projectsQuery = query(
      collection(db, 'projects'),
      where('uid', '==', user.uid),
      orderBy('created_at', 'desc')
    );
    const unsubProjects = onSnapshot(projectsQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => doc.data() as Project);
      setProjects(data);
      if (data.length > 0 && !currentProjectId) {
        setCurrentProjectId(data[0].id);
      }
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'projects'));

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      });
    }

    return () => {
      unsubFolders();
      unsubProjects();
    };
  }, [user]);

  useEffect(() => {
    if (!user || !currentProjectId) {
      setMessages([]);
      return;
    }

    const messagesQuery = query(
      collection(db, 'projects', currentProjectId, 'messages'),
      where('uid', '==', user.uid),
      orderBy('created_at', 'asc')
    );
    const unsubMessages = onSnapshot(messagesQuery, (snapshot) => {
      setMessages(snapshot.docs.map(doc => doc.data() as Message));
    }, (err) => handleFirestoreError(err, OperationType.LIST, `projects/${currentProjectId}/messages`));

    return () => unsubMessages();
  }, [user, currentProjectId]);

  const handleOpenKey = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      setHasApiKey(true);
      setShowKeyOverlay(false);
    }
  };

  const handleManualKey = () => {
    const key = prompt("Please enter your Gemini API key:");
    if (key) {
      (window as any).MANUAL_GEMINI_API_KEY = key;
      setHasApiKey(true);
      setShowKeyOverlay(false);
    }
  };

  const handleLogout = async () => {
    try {
      await auth.signOut();
      setUser(null);
      setProjects([]);
      setFolders([]);
      setMessages([]);
      setCurrentProjectId(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleNewProject = async () => {
    if (!user) return;
    const id = Math.random().toString(36).substring(7);
    const name = `New Conversation ${projects.length + 1}`;
    const newProject: Project = {
      id,
      name,
      uid: user.uid,
      created_at: new Date().toISOString()
    };
    try {
      await setDoc(doc(db, 'projects', id), newProject);
      setCurrentProjectId(id);
      setPersonaId(settings.defaultPersona);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `projects/${id}`);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'projects', id));
      if (currentProjectId === id) {
        setCurrentProjectId(projects.find(p => p.id !== id)?.id || null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `projects/${id}`);
    }
  };

  const handleNewFolder = async () => {
    if (!user) return;
    const name = prompt("Folder name:");
    if (!name) return;
    const id = Math.random().toString(36).substring(7);
    const newFolder: Folder = {
      id,
      name,
      uid: user.uid,
      created_at: new Date().toISOString()
    };
    try {
      await setDoc(doc(db, 'folders', id), newFolder);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `folders/${id}`);
    }
  };

  const handleRenameFolder = async (id: string, name: string) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'folders', id), { name });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `folders/${id}`);
    }
  };

  const handleDeleteFolder = async (id: string) => {
    if (!user) return;
    if (!confirm("Delete folder? Conversations inside will be moved out.")) return;
    try {
      await deleteDoc(doc(db, 'folders', id));
      // Move projects out of folder
      const batch = writeBatch(db);
      projects.filter(p => p.folderId === id).forEach(p => {
        batch.update(doc(db, 'projects', p.id), { folderId: null });
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `folders/${id}`);
    }
  };

  const handleMoveToFolder = async (projectId: string, folderId: string | undefined) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'projects', projectId), { folderId: folderId || null });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `projects/${projectId}`);
    }
  };

  const handleClearData = async () => {
    if (!user) return;
    if (!confirm("Clear all data? This cannot be undone.")) return;
    try {
      const batch = writeBatch(db);
      projects.forEach(p => batch.delete(doc(db, 'projects', p.id)));
      folders.forEach(f => batch.delete(doc(db, 'folders', f.id)));
      await batch.commit();
      
      const defaultSettings: Settings = {
        theme: 'dark',
        notifications: true,
        defaultPersona: 'standard',
        voice: 'Zephyr',
      };
      setSettings(defaultSettings);
      localStorage.removeItem('helix_settings');
      setCurrentProjectId(null);
      setMessages([]);
      setIsSettingsOpen(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'batch_clear');
    }
  };

  const handleSendMessage = async (content: string, files?: File[]) => {
    if (!user) return;
    let projectId = currentProjectId;
    if (!projectId) {
      const id = Math.random().toString(36).substring(7);
      const name = content ? (content.substring(0, 30) + (content.length > 30 ? '...' : '')) : 'Media Analysis';
      const newProject: Project = {
        id,
        name,
        uid: user.uid,
        created_at: new Date().toISOString()
      };
      await setDoc(doc(db, 'projects', id), newProject);
      setCurrentProjectId(id);
      projectId = id;
    }

    const mediaParts: { data: string, mimeType: string }[] = [];
    if (files && files.length > 0) {
      for (const file of files) {
        const reader = new FileReader();
        const base64 = await new Promise<string>((resolve) => {
          reader.onload = () => resolve((reader.result as string).split(',')[1]);
          reader.readAsDataURL(file);
        });
        mediaParts.push({ data: base64, mimeType: file.type });
      }
    }

    const userMsg: Message = {
      id: Math.random().toString(36).substring(7),
      project_id: projectId,
      role: 'user',
      content: content || (files ? `Uploaded ${files.length} files` : ''),
      uid: user.uid,
      created_at: new Date().toISOString()
    };

    try {
      await setDoc(doc(db, 'projects', projectId, 'messages', userMsg.id), userMsg);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `projects/${projectId}/messages/${userMsg.id}`);
    }

    setIsTyping(true);
    try {
      let aiContent = "";
      const aiMsgId = Math.random().toString(36).substring(7);
      const aiMsg: Message = {
        id: aiMsgId,
        project_id: projectId,
        role: 'model',
        content: "",
        uid: user.uid,
        created_at: new Date().toISOString(),
        metadata: { isThinking: useThinking }
      };
      
      // Optimistically add model message
      setMessages(prev => [...prev, aiMsg]);

      // Media Analysis or Editing
      if (mediaParts.length > 0) {
        const isAudio = mediaParts[0].mimeType.startsWith('audio/');
        const isImage = mediaParts[0].mimeType.startsWith('image/');
        const isEditRequest = isImage && (content.toLowerCase().includes("edit") || content.toLowerCase().includes("filter") || content.toLowerCase().includes("remove") || content.toLowerCase().includes("add"));

        if (isAudio) {
          const transcript = await gemini.transcribeAudio(mediaParts[0].data, mediaParts[0].mimeType);
          aiContent = `Transcription: ${transcript}\n\n`;
          const stream = gemini.generateStream(`${content}\n\nContext from audio: ${transcript}`, messages, useThinking, useFast, personaId);
          for await (const chunk of stream) {
            aiContent += chunk;
            setMessages(prev => prev.map(m => m.id === aiMsgId ? { ...m, content: aiContent } : m));
          }
        } else if (isEditRequest) {
          const editedImageUrl = await gemini.editImage(content, mediaParts[0].data, mediaParts[0].mimeType);
          if (editedImageUrl) {
            aiContent = `I've edited the image based on your request: "${content}"\n\n![Edited Image](${editedImageUrl})`;
            setMessages(prev => prev.map(m => m.id === aiMsgId ? { ...m, content: aiContent, metadata: { ...m.metadata, imageUrl: editedImageUrl } } : m));
          } else {
            aiContent = "I couldn't edit the image. Please try a different prompt.";
            setMessages(prev => prev.map(m => m.id === aiMsgId ? { ...m, content: aiContent } : m));
          }
        } else {
          aiContent = await gemini.analyzeMedia(content || "What is in this media?", mediaParts) || "";
          setMessages(prev => prev.map(m => m.id === aiMsgId ? { ...m, content: aiContent } : m));
        }
      } 
      // Maps Grounding
      else if (content.toLowerCase().includes("near") || content.toLowerCase().includes("where") || content.toLowerCase().includes("restaurant")) {
        const result = await gemini.generateWithMaps(content, location?.lat, location?.lng);
        aiContent = result.text || "";
        setMessages(prev => prev.map(m => m.id === aiMsgId ? { ...m, content: aiContent, metadata: { ...m.metadata, groundingChunks: result.chunks } } : m));
      } 
      // Standard Stream
      else {
        const stream = gemini.generateStream(content, messages, useThinking, useFast, personaId);
        for await (const chunk of stream) {
          aiContent += chunk;
          setMessages(prev => prev.map(m => m.id === aiMsgId ? { ...m, content: aiContent } : m));
        }
      }

      // Save final model message
      await setDoc(doc(db, 'projects', projectId, 'messages', aiMsgId), { ...aiMsg, content: aiContent });

      // Image generation logic
      const isImageRequest = content.toLowerCase().includes("create image") || 
                            content.toLowerCase().includes("generate image") ||
                            content.toLowerCase().includes("draw") ||
                            content.toLowerCase().includes("paint");
      
      if (isImageRequest) {
        try {
          const imageUrl = await gemini.generateImage(content, imageConfig);
          if (imageUrl) {
            aiContent += `\n\n![Generated Image](${imageUrl})`;
            setMessages(prev => prev.map(m => m.id === aiMsgId ? { ...m, content: aiContent, metadata: { ...m.metadata, imageUrl } } : m));
            await updateDoc(doc(db, 'projects', projectId, 'messages', aiMsgId), { content: aiContent, metadata: { ...aiMsg.metadata, imageUrl } });
          }
        } catch (err: any) {
          if (err.message?.includes("Requested entity was not found")) {
            setHasApiKey(false);
          }
          console.error("Image Gen Error:", err);
        }
      }

      // Video generation logic
      const isVideoRequest = content.toLowerCase().includes("create video") || content.toLowerCase().includes("generate video");
      if (isVideoRequest) {
        try {
          if (window.aistudio) {
            const hasKey = await window.aistudio.hasSelectedApiKey();
            if (!hasKey) await window.aistudio.openSelectKey();
          }

          const videoUri = await gemini.generateVideo(content, mediaParts[0]);
          if (videoUri) {
            const apiKey = typeof process !== 'undefined' && process.env ? (process.env.GEMINI_API_KEY || process.env.API_KEY) : undefined;
            const videoUrl = await fetchProtectedVideo(videoUri, apiKey!);
            if (videoUrl) {
              aiContent += `\n\n[View Video](${videoUrl})`;
              setMessages(prev => prev.map(m => m.id === aiMsgId ? { ...m, content: aiContent, metadata: { ...m.metadata, videoUrl } } : m));
              await updateDoc(doc(db, 'projects', projectId, 'messages', aiMsgId), { content: aiContent, metadata: { ...aiMsg.metadata, videoUrl } });
            }
          }
        } catch (err: any) {
          if (err.message?.includes("Requested entity was not found")) {
            if (window.aistudio) await window.aistudio.openSelectKey();
          }
          console.error("Video Gen Error:", err);
        }
      }

      // Alarm/Timer logic
      if (aiContent.toLowerCase().includes("alarm set") || aiContent.toLowerCase().includes("timer set")) {
        const match = aiContent.match(/(\d+)\s*(minute|min|second|sec)/i);
        if (match) {
          const value = parseInt(match[1]);
          const unit = match[2].toLowerCase();
          const ms = unit.startsWith('min') ? value * 60000 : value * 1000;
          setTimeout(() => {
            new Notification("HELIX Alarm", { body: `Your ${value} ${unit} alarm is up!` });
            speak(`Your ${value} ${unit} alarm is up!`);
          }, ms);
          if (Notification.permission !== "granted") Notification.requestPermission();
        }
      }

      // Voice response
      if (aiContent.length < 500) {
        const audioData = await gemini.generateSpeech(aiContent, settings.voice);
        setIsSpeaking(true);
        try {
          if (audioData) await playPCM(audioData);
          else speak(aiContent);
        } finally {
          setIsSpeaking(false);
        }
      }

    } catch (error) {
      console.error("Gemini Error:", error);
    } finally {
      setIsTyping(false);
    }
  };

  if (!isAuthReady) {
    return (
      <div className="h-screen w-full bg-helix-bg flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <HelixIcon size={64} className="text-helix-accent" />
          <div className="h-1 w-32 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-helix-accent animate-progress" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-full bg-helix-bg flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-helix-card border border-white/10 rounded-3xl p-8 text-center space-y-8 shadow-2xl">
          <div className="w-24 h-24 bg-helix-card border border-white/10 rounded-2xl flex items-center justify-center mx-auto overflow-hidden shadow-inner">
            <HelixIcon size={56} />
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-display font-bold">Welcome to HELIX</h1>
            <p className="text-helix-muted text-sm leading-relaxed">
              Your sophisticated AI assistant. Sign in to sync your conversations across all your devices.
            </p>
          </div>
          <button
            onClick={signInWithGoogle}
            className="w-full flex items-center justify-center gap-3 py-4 bg-white text-black font-bold rounded-2xl transition-all hover:bg-white/90 active:scale-95 shadow-lg"
          >
            <LogIn size={20} />
            Continue with Google
          </button>
          <p className="text-[10px] text-helix-muted uppercase tracking-widest opacity-50">
            Secure Cloud Sync powered by Firebase
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-helix-bg text-helix-text relative">
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {showKeyOverlay && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-helix-card border border-white/10 rounded-3xl p-8 text-center space-y-6 shadow-2xl relative">
            <button 
              onClick={() => setShowKeyOverlay(false)}
              className="absolute top-4 right-4 p-2 hover:bg-white/10 rounded-full text-helix-muted transition-all"
            >
              <X size={20} />
            </button>
            <div className="w-20 h-20 bg-helix-card border border-white/10 rounded-2xl flex items-center justify-center mx-auto overflow-hidden">
              <HelixIcon size={48} />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-display font-bold">API Key Required</h2>
              <p className="text-helix-muted text-sm leading-relaxed">
                To use HELIX, you need a Gemini API key. You can select one from a Google Cloud project or enter one manually.
              </p>
            </div>
            <div className="space-y-3">
              <button
                onClick={handleOpenKey}
                className="w-full py-4 bg-helix-accent hover:bg-helix-accent/90 text-white font-bold rounded-2xl transition-all active:scale-95 shadow-lg shadow-helix-accent/20"
              >
                Select via AI Studio
              </button>
              <button
                onClick={handleManualKey}
                className="w-full py-3 bg-white/5 hover:bg-white/10 text-white font-medium rounded-2xl transition-all border border-white/10"
              >
                Enter Key Manually
              </button>
            </div>
          </div>
        </div>
      )}
      <Sidebar
        projects={projects}
        folders={folders}
        currentProjectId={currentProjectId}
        settings={settings}
        user={user}
        onLogout={handleLogout}
        onSelectProject={(id) => {
          setCurrentProjectId(id);
          setIsSidebarOpen(false);
        }}
        onNewProject={() => {
          handleNewProject();
          setIsSidebarOpen(false);
        }}
        onDeleteProject={handleDeleteProject}
        onNewFolder={handleNewFolder}
        onRenameFolder={handleRenameFolder}
        onDeleteFolder={handleDeleteFolder}
        onMoveToFolder={handleMoveToFolder}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onUpdateSettings={setSettings}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
      <ChatWindow
        messages={messages}
        onSendMessage={handleSendMessage}
        isTyping={isTyping}
        isSpeaking={isSpeaking}
        useThinking={useThinking}
        setUseThinking={setUseThinking}
        useFast={useFast}
        setUseFast={setUseFast}
        imageConfig={imageConfig}
        setImageConfig={setImageConfig}
        personaId={personaId}
        setPersonaId={setPersonaId}
        onNewChat={handleNewProject}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
      />

      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={setSettings}
        onClearData={handleClearData}
      />
    </div>
  );
}
