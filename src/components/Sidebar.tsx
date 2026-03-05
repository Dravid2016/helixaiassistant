import React from 'react';
import { Plus, MessageSquare, Trash2, Settings, LogOut, Folder as FolderIcon, ChevronRight, ChevronDown, FolderPlus, MoreVertical, Search, X, Home, Library, LayoutGrid, Sun, Moon, Zap, Download } from 'lucide-react';
import { Project, Folder } from '../types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { HelixIcon } from './HelixIcon';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

import { Settings as SettingsType } from '../types';

import { Tooltip } from './Tooltip';

interface SidebarProps {
  projects: Project[];
  folders: Folder[];
  currentProjectId: string | null;
  settings: SettingsType;
  onSelectProject: (id: string) => void;
  onNewProject: () => void;
  onDeleteProject: (id: string) => void;
  onNewFolder: () => void;
  onRenameFolder: (id: string, name: string) => void;
  onDeleteFolder: (id: string) => void;
  onMoveToFolder: (projectId: string, folderId: string | undefined) => void;
  onOpenSettings: () => void;
  onUpdateSettings: (settings: SettingsType) => void;
  onLogout: () => void;
  user: { email: string | null; photoURL: string | null; displayName: string | null } | null;
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  projects,
  folders,
  currentProjectId,
  settings,
  onSelectProject,
  onNewProject,
  onDeleteProject,
  onNewFolder,
  onRenameFolder,
  onDeleteFolder,
  onMoveToFolder,
  onOpenSettings,
  onUpdateSettings,
  onLogout,
  user,
  isOpen,
  onClose,
}) => {
  const [expandedFolders, setExpandedFolders] = React.useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = React.useState('');
  const [activeMenu, setActiveMenu] = React.useState<string | null>(null);
  const [renamingFolderId, setRenamingFolderId] = React.useState<string | null>(null);
  const [renameValue, setRenameValue] = React.useState('');
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setActiveMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleFolder = (id: string) => {
    const next = new Set(expandedFolders);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedFolders(next);
  };

  const filteredProjects = projects.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredFolders = folders.filter(f => 
    f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    filteredProjects.some(p => p.folderId === f.id)
  );

  const projectsNotInFolders = filteredProjects.filter(p => !p.folderId);

  // Auto-expand folders when searching
  React.useEffect(() => {
    if (searchQuery.trim()) {
      const foldersWithMatches = filteredFolders.filter(f => 
        f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        projects.some(p => p.folderId === f.id && p.name.toLowerCase().includes(searchQuery.toLowerCase()))
      );
      
      if (foldersWithMatches.length > 0) {
        setExpandedFolders(prev => {
          const next = new Set(prev);
          foldersWithMatches.forEach(f => next.add(f.id));
          return next;
        });
      }
    }
  }, [searchQuery, folders, projects]);

  return (
    <div className={cn(
      "fixed inset-y-0 left-0 z-50 w-72 bg-helix-sidebar flex flex-col border-r border-white/5 transition-transform duration-300 lg:relative lg:translate-x-0",
      isOpen ? "translate-x-0" : "-translate-x-full"
    )}>
      <div className="p-4 flex items-center justify-between">
        <Tooltip content="Switch workspace" position="right">
          <div className="flex items-center justify-between p-2 bg-white/5 rounded-xl border border-white/5 cursor-pointer hover:bg-white/10 transition-all flex-1">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-helix-card border border-white/10 flex items-center justify-center overflow-hidden">
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="User" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <HelixIcon size={20} />
                )}
              </div>
              <div>
                <h1 className="text-sm font-semibold leading-none truncate max-w-[120px]">
                  {user?.displayName || 'Helix AI'}
                </h1>
                <span className="text-[10px] text-helix-muted truncate max-w-[120px] block">
                  {user?.email || 'Personal Space'}
                </span>
              </div>
            </div>
            <ChevronDown size={14} className="text-helix-muted" />
          </div>
        </Tooltip>
        <button 
          onClick={onClose}
          className="lg:hidden ml-2 p-2 hover:bg-white/5 rounded-lg text-helix-muted"
        >
          <X size={20} />
        </button>
      </div>

      <div className="px-4 pb-4">
        <Tooltip content="Start a new conversation" position="right">
          <button 
            onClick={onNewProject}
            className="w-full flex items-center justify-center gap-2 py-3 bg-helix-accent hover:bg-helix-accent/90 text-white font-bold rounded-2xl transition-all active:scale-95 shadow-lg shadow-helix-accent/20"
          >
            <Plus size={18} />
            <span>New Chat</span>
          </button>
        </Tooltip>
      </div>

      <div className="px-4 pb-2 space-y-1">
        <Tooltip content="Go to Home" position="right">
          <div className="sidebar-item active w-full">
            <Home size={18} />
            <span className="text-sm">Home</span>
          </div>
        </Tooltip>
        <Tooltip content="View all chats" position="right">
          <div className="sidebar-item opacity-70 w-full">
            <MessageSquare size={18} />
            <span className="text-sm">Chat</span>
          </div>
        </Tooltip>
        <Tooltip content="Browse Library" position="right">
          <div className="sidebar-item opacity-70 w-full">
            <Library size={18} />
            <span className="text-sm">Library</span>
          </div>
        </Tooltip>
      </div>

      <div className="px-4 py-2">
        <Tooltip content="Search conversations" position="right">
          <div className="relative group">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-helix-muted group-focus-within:text-helix-accent transition-colors" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="w-full bg-white/5 border border-white/5 rounded-lg py-2 pl-9 pr-8 text-xs focus:outline-none focus:border-helix-accent/50 transition-all placeholder:text-helix-muted/50"
            />
          </div>
        </Tooltip>
      </div>

      <div className="flex-1 overflow-y-auto px-3 space-y-1 custom-scrollbar">
        <div className="flex items-center justify-between px-3 mb-2 mt-4">
          <div className="text-[11px] font-semibold text-helix-muted uppercase tracking-wider">
            Folders
          </div>
          <Tooltip content="Create new folder" position="left">
            <button 
              onClick={onNewFolder}
              className="p-1 hover:bg-white/10 rounded text-helix-muted hover:text-white transition-all"
            >
              <FolderPlus size={14} />
            </button>
          </Tooltip>
        </div>
        
        {filteredFolders.map(folder => {
          const isExpanded = expandedFolders.has(folder.id);
          const folderProjects = filteredProjects.filter(p => p.folderId === folder.id);
          const isRenaming = renamingFolderId === folder.id;

          return (
            <div key={folder.id} className="space-y-1">
              <div 
                className="group flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/5 cursor-pointer transition-colors relative"
                onClick={() => !isRenaming && toggleFolder(folder.id)}
              >
                <Tooltip content={isExpanded ? "Collapse folder" : "Expand folder"} position="right">
                  <div className="flex items-center gap-2">
                    {isExpanded ? <ChevronDown size={14} className="text-helix-muted" /> : <ChevronRight size={14} className="text-helix-muted" />}
                    <FolderIcon size={16} className="text-helix-accent opacity-70" />
                  </div>
                </Tooltip>
                
                {isRenaming ? (
                  <input
                    autoFocus
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onBlur={() => {
                      if (renameValue.trim() && renameValue !== folder.name) {
                        onRenameFolder(folder.id, renameValue);
                      }
                      setRenamingFolderId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        if (renameValue.trim() && renameValue !== folder.name) {
                          onRenameFolder(folder.id, renameValue);
                        }
                        setRenamingFolderId(null);
                      }
                      if (e.key === 'Escape') setRenamingFolderId(null);
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className="flex-1 bg-white/10 border border-helix-accent/50 rounded px-1 text-sm focus:outline-none"
                  />
                ) : (
                  <span className="text-sm font-medium flex-1 truncate">{folder.name}</span>
                )}

                <div className="relative">
                  <Tooltip content="Folder options" position="left">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveMenu(activeMenu === folder.id ? null : folder.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded transition-all"
                    >
                      <MoreVertical size={14} className="text-helix-muted" />
                    </button>
                  </Tooltip>

                  {activeMenu === folder.id && (
                    <div 
                      ref={menuRef}
                      className="absolute right-0 top-full mt-1 w-32 bg-helix-sidebar border border-white/10 rounded-lg shadow-xl z-50 py-1 overflow-hidden"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => {
                          setRenamingFolderId(folder.id);
                          setRenameValue(folder.name);
                          setActiveMenu(null);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-white/5 transition-colors"
                      >
                        <Settings size={12} />
                        Rename
                      </button>
                      <button
                        onClick={() => {
                          onDeleteFolder(folder.id);
                          setActiveMenu(null);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-white/5 text-red-400 transition-colors"
                      >
                        <Trash2 size={12} />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
              
              {isExpanded && (
                <div className="ml-4 pl-2 border-l border-white/10 bg-white/[0.02] rounded-r-lg py-1 space-y-1">
                  {folderProjects.map(project => (
                    <div
                      key={project.id}
                      onClick={() => onSelectProject(project.id)}
                      className={cn(
                        "sidebar-item group py-1.5",
                        currentProjectId === project.id && "active"
                      )}
                    >
                      <MessageSquare size={14} className="shrink-0 opacity-50" />
                      <span className="truncate flex-1 text-xs">{project.name}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onMoveToFolder(project.id, undefined);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded transition-all"
                        title="Remove from folder"
                      >
                        <LogOut size={12} className="rotate-180" />
                      </button>
                    </div>
                  ))}
                  {folderProjects.length === 0 && (
                    <div className="px-3 py-2 flex items-center gap-2 text-[10px] text-helix-muted/50 italic select-none">
                      <MessageSquare size={10} className="opacity-30" />
                      <span>Ready for a new conversation</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        <div className="flex items-center justify-between px-3 mb-2 mt-4">
          <div className="text-[11px] font-semibold text-helix-muted uppercase tracking-wider">
            Conversations
          </div>
          <button 
            onClick={onNewProject}
            className="p-1 hover:bg-white/10 rounded text-helix-muted hover:text-white transition-all"
          >
            <Plus size={14} />
          </button>
        </div>
        
        {projectsNotInFolders.map((project) => (
          <div
            key={project.id}
            onClick={() => onSelectProject(project.id)}
            className={cn(
              "sidebar-item group",
              currentProjectId === project.id && "active"
            )}
          >
            <MessageSquare size={18} className="shrink-0 opacity-70" />
            <span className="truncate flex-1 text-sm">{project.name}</span>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
              {folders.length > 0 && (
                <select
                  className="bg-helix-card text-[10px] border border-white/10 rounded px-1 py-0.5 focus:outline-none"
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => onMoveToFolder(project.id, e.target.value)}
                  value=""
                >
                  <option value="" disabled>Move to...</option>
                  {folders.map(f => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              )}
              <Tooltip content="Delete chat" position="left">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteProject(project.id);
                  }}
                  className="p-1 hover:bg-white/10 rounded transition-all"
                >
                  <Trash2 size={14} className="text-red-400" />
                </button>
              </Tooltip>
            </div>
          </div>
        ))}

        {projects.length > 0 && (
          <>
            <div className="flex items-center justify-between px-3 mb-2 mt-6">
              <div className="text-[11px] font-semibold text-helix-muted uppercase tracking-wider">
                Recent Chats
              </div>
            </div>
            <div className="space-y-1">
              {[...projects]
                .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                .slice(0, 5)
                .map((project) => (
                  <Tooltip key={`recent-${project.id}`} content={`Open ${project.name}`} position="right">
                    <div
                      onClick={() => onSelectProject(project.id)}
                      className={cn(
                        "sidebar-item group py-1.5 w-full",
                        currentProjectId === project.id && "active"
                      )}
                    >
                      <Zap size={14} className="shrink-0 text-helix-accent opacity-50" />
                      <span className="truncate flex-1 text-xs">{project.name}</span>
                    </div>
                  </Tooltip>
                ))}
            </div>
          </>
        )}
      </div>

      <div className="p-4 border-t border-white/5 space-y-1">
        <Tooltip content="Toggle theme" position="top">
          <button 
            onClick={() => onUpdateSettings({ ...settings, theme: settings.theme === 'dark' ? 'light' : 'dark' })}
            className="w-full sidebar-item opacity-70 hover:opacity-100"
          >
            {settings.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            <span className="text-sm">{settings.theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </Tooltip>
        <Tooltip content="Open settings" position="top">
          <button 
            onClick={onOpenSettings}
            className="w-full sidebar-item opacity-70 hover:opacity-100"
          >
            <Settings size={18} />
            <span className="text-sm">Settings</span>
          </button>
        </Tooltip>
        <Tooltip content="Download project source" position="top">
          <a 
            href="/api/download"
            download
            className="w-full sidebar-item opacity-70 hover:opacity-100"
          >
            <Download size={18} />
            <span className="text-sm">Download ZIP</span>
          </a>
        </Tooltip>
        <Tooltip content="Sign out" position="top">
          <button 
            onClick={onLogout}
            className="w-full sidebar-item opacity-70 hover:opacity-100 text-red-400 hover:text-red-300"
          >
            <LogOut size={18} />
            <span className="text-sm">Logout</span>
          </button>
        </Tooltip>
      </div>
    </div>
  );
};
