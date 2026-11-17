import React, { useEffect, useMemo, useState } from 'react';
import { Command } from 'cmdk';
import {
  Search,
  ChevronRight,
  FileText,
  Sidebar as SidebarIcon,
  Terminal,
  Palette,
  Type,
  Eye,
  FilePlus,
  FolderPlus,
  Save,
  X,
  Code2,
  Download,
  Settings as SettingsIcon,
  GitBranch,
  GitFork,
  CloudUpload,
  CloudDownload,
  Globe,
  GitPullRequest,
  GitCommit,
} from 'lucide-react';
import { useUIStore } from '../../stores/uiStore';
import { useEditorStore } from '../../stores/editorStore';
import { useFileSystemStore } from '../../stores/fileSystemStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useGitStore } from '../../stores/gitStore';
import { FileIcon } from '../explorer/FileIcon';
import type { FSNode } from '../../types/fileSystem';
import { getLanguageFromExt } from '@web-code-editor/shared';
import { exportProject } from '../../services/zipService';

function flattenFiles(nodes: FSNode[]): FSNode[] {
  const result: FSNode[] = [];
  function walk(list: FSNode[]) {
    for (const node of list) {
      if (node.type === 'file') {
        result.push(node);
      } else if (node.children) {
        walk(node.children);
      }
    }
  }
  walk(nodes);
  return result;
}

const THEMES: Array<{
  id: 'vs-dark' | 'vs-light' | 'midnight';
  label: string;
  desc: string;
}> = [
  { id: 'vs-dark', label: 'Dark (Visual Studio)', desc: 'Standard dark theme' },
  { id: 'vs-light', label: 'Light (Visual Studio)', desc: 'Standard light theme' },
  { id: 'midnight', label: 'Midnight', desc: 'Deep blue & violet contrast theme' },
];

export const CommandPalette: React.FC = () => {
  const {
    commandPaletteOpen,
    commandPaletteInitialFilter,
    setCommandPaletteOpen,
    toggleSidebar,
    togglePanel,
    setPanelTab,
    setSidebarView,
    setSettingsOpen,
  } = useUIStore();

  const {
    openTabs,
    activeTabId,
    openFile,
    closeTab,
    closeAllTabs,
    markTabSaved,
  } = useEditorStore();

  const { fileTree, readFile, writeFile, createFile, createFolder } =
    useFileSystemStore();

  const settings = useSettingsStore();

  const [search, setSearch] = useState<string>('>');
  const [paletteView, setPaletteView] = useState<'default' | 'theme'>('default');

  useEffect(() => {
    if (commandPaletteOpen) {
      setSearch(commandPaletteInitialFilter || '>');
      setPaletteView('default');
    }
  }, [commandPaletteOpen, commandPaletteInitialFilter]);

  const allFiles = useMemo(() => flattenFiles(fileTree), [fileTree]);

  const isCommandMode = search.startsWith('>');

  const handleClose = () => {
    setCommandPaletteOpen(false);
    setPaletteView('default');
  };

  const handleSelectFile = async (file: FSNode) => {
    handleClose();
    const content = await readFile(file.path);
    openFile({
      id: file.path,
      path: file.path,
      name: file.name,
      language: file.language || getLanguageFromExt(file.name),
      content,
    });
  };

  const executeAction = (action: () => void | Promise<void>) => {
    handleClose();
    action();
  };

  const activeTab = useMemo(
    () => openTabs.find((t) => t.id === activeTabId),
    [openTabs, activeTabId]
  );

  if (!commandPaletteOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-black/50 backdrop-blur-sm select-none"
      onClick={handleClose}
    >
      <div
        className="w-[580px] max-w-[92vw] bg-vscode-sidebar border border-vscode-border rounded-lg shadow-2xl overflow-hidden text-xs text-vscode-text"
        onClick={(e) => e.stopPropagation()}
      >
        <Command
          className="flex flex-col w-full"
          shouldFilter={true}
          filter={(value: string, search: string, keywords?: string[]) => {
            const cleanSearch = search.startsWith('>')
              ? search.slice(1).trim()
              : search.trim();
            if (!cleanSearch) return 1;

            const query = cleanSearch.toLowerCase();
            const val = value.toLowerCase();

            if (val.includes(query)) return 1;

            if (keywords && keywords.some((k) => k.toLowerCase().includes(query))) {
              return 0.9;
            }

            const tokens = query.split(/\s+/).filter(Boolean);
            if (
              tokens.length > 1 &&
              tokens.every(
                (t) =>
                  val.includes(t) ||
                  (keywords && keywords.some((k) => k.toLowerCase().includes(t)))
              )
            ) {
              return 0.8;
            }

            return 0;
          }}
          loop
          onKeyDown={(e) => {
            if (e.key === 'Escape' && paletteView === 'theme') {
              e.preventDefault();
              setPaletteView('default');
              setSearch('>');
            }
          }}
        >
          <div className="flex items-center px-3 border-b border-vscode-border bg-vscode-bg">
            {paletteView === 'theme' ? (
              <Palette size={14} className="text-vscode-accent shrink-0 mr-2" />
            ) : isCommandMode ? (
              <ChevronRight size={14} className="text-vscode-accent shrink-0 mr-2" />
            ) : (
              <Search size={14} className="text-vscode-textMuted shrink-0 mr-2" />
            )}
            <Command.Input
              value={search}
              onValueChange={setSearch}
              placeholder={
                paletteView === 'theme'
                  ? 'Select Color Theme (Enter to confirm)...'
                  : isCommandMode
                  ? 'Type a command to run...'
                  : 'Search files by name (type > for commands)...'
              }
              className="w-full bg-transparent py-2.5 outline-none text-vscode-activeText text-xs placeholder:text-vscode-textMuted"
              autoFocus
            />
          </div>

          <Command.List className="max-h-[340px] overflow-y-auto p-1.5 space-y-0.5 outline-none">
            <Command.Empty className="py-8 text-center text-vscode-textMuted text-xs">
              {paletteView === 'theme'
                ? 'No matching color themes found.'
                : isCommandMode
                ? 'No matching commands found.'
                : 'No matching files found.'}
            </Command.Empty>

            {paletteView === 'theme' ? (
              <Command.Group heading="Color Themes">
                {THEMES.map((t) => (
                  <Command.Item
                    key={t.id}
                    value={`Color Theme: ${t.label} ${t.id}`}
                    onSelect={() => {
                      settings.updateSettings({ theme: t.id });
                      handleClose();
                    }}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Palette size={14} className="text-vscode-accent" />
                      <span className="font-medium text-vscode-activeText">
                        {t.label}
                      </span>
                      {settings.theme === t.id && (
                        <span className="text-[10px] text-vscode-accent bg-vscode-accent/15 px-1.5 py-0.5 rounded font-mono">
                          Active
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-vscode-textMuted">{t.desc}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            ) : (
              <>
                {!isCommandMode && (
                  <Command.Group heading="Files">
                    {allFiles.map((file) => (
                      <Command.Item
                        key={file.path}
                        value={`${file.name} ${file.path}`}
                        keywords={[file.name, file.path]}
                        onSelect={() => handleSelectFile(file)}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <FileIcon name={file.name} size={14} />
                          <span className="font-medium text-vscode-activeText">{file.name}</span>
                        </div>
                        <span className="text-[11px] text-vscode-textMuted font-mono truncate max-w-[220px]">
                          {file.path}
                        </span>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}

                <Command.Group heading="General">
                  <Command.Item
                    value="Terminal: Open Terminal / Shell"
                    keywords={['terminal', 'open', 'shell', 'bash', 'zsh', 'console', 'cli', 'bottom panel']}
                    onSelect={() => executeAction(() => setPanelTab('terminal'))}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Terminal size={14} />
                      <span>Terminal: Open Terminal</span>
                    </div>
                    <span className="text-[10px] text-vscode-textMuted font-mono">Ctrl+`</span>
                  </Command.Item>

                  <Command.Item
                    value="View: Toggle Terminal / Bottom Panel"
                    keywords={['terminal', 'toggle', 'panel', 'bottom', 'shell', 'bash', 'console']}
                    onSelect={() => executeAction(togglePanel)}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Terminal size={14} />
                      <span>View: Toggle Terminal / Bottom Panel</span>
                    </div>
                    <span className="text-[10px] text-vscode-textMuted font-mono">Ctrl+`</span>
                  </Command.Item>

                  <Command.Item
                    value="View: Toggle Primary Sidebar"
                    onSelect={() => executeAction(toggleSidebar)}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <SidebarIcon size={14} />
                      <span>View: Toggle Primary Sidebar</span>
                    </div>
                    <span className="text-[10px] text-vscode-textMuted font-mono">⌘B</span>
                  </Command.Item>

                  <Command.Item
                    value="View: Show Explorer"
                    onSelect={() => executeAction(() => setSidebarView('explorer'))}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <FolderPlus size={14} />
                      <span>View: Show Explorer</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="View: Show AI Assistant"
                    onSelect={() => executeAction(() => setSidebarView('ai'))}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Code2 size={14} />
                      <span>View: Show AI Assistant</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="File: Quick Open File"
                    onSelect={() => setSearch('')}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <FileText size={14} />
                      <span>File: Quick Open File...</span>
                    </div>
                    <span className="text-[10px] text-vscode-textMuted font-mono">⌘P</span>
                  </Command.Item>
                </Command.Group>

                <Command.Separator className="my-1 border-t border-vscode-border" />

                <Command.Group heading="File Actions">
                  <Command.Item
                    value="File: New Untitled File"
                    onSelect={() =>
                      executeAction(async () => {
                        const node = await createFile('/', 'untitled.txt');
                        if (node) {
                          openFile({
                            id: node.path,
                            path: node.path,
                            name: node.name,
                            language: 'plaintext',
                            content: '',
                          });
                        }
                      })
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <FilePlus size={14} />
                      <span>File: New Untitled File</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="File: New Folder"
                    onSelect={() =>
                      executeAction(async () => {
                        await createFolder('/', 'new-folder');
                      })
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <FolderPlus size={14} />
                      <span>File: New Folder</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="File: Save Current File"
                    onSelect={() =>
                      executeAction(async () => {
                        if (activeTab) {
                          await writeFile(activeTab.path, activeTab.content || '');
                          markTabSaved(activeTab.id);
                        }
                      })
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Save size={14} />
                      <span>File: Save</span>
                    </div>
                    <span className="text-[10px] text-vscode-textMuted font-mono">⌘S</span>
                  </Command.Item>

                  <Command.Item
                    value="File: Close Active Editor Tab"
                    onSelect={() =>
                      executeAction(() => {
                        if (activeTabId) closeTab(activeTabId);
                      })
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <X size={14} />
                      <span>File: Close Tab</span>
                    </div>
                    <span className="text-[10px] text-vscode-textMuted font-mono">⌘W</span>
                  </Command.Item>

                  <Command.Item
                    value="File: Close All Editor Tabs"
                    onSelect={() => executeAction(closeAllTabs)}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <X size={14} />
                      <span>File: Close All Tabs</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="File: Export Workspace as ZIP"
                    onSelect={() =>
                      executeAction(async () => {
                        await exportProject();
                      })
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Download size={14} />
                      <span>File: Export Workspace as ZIP</span>
                    </div>
                  </Command.Item>
                </Command.Group>

                <Command.Separator className="my-1 border-t border-vscode-border" />

                <Command.Group heading="Git & Version Control">
                  <Command.Item
                    value="Git: Clone Repository from GitHub"
                    onSelect={() =>
                      executeAction(() => {
                        useGitStore.getState().openCloneModal();
                      })
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <GitFork size={14} />
                      <span>Git: Clone Repository...</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="Git: Pull Changes from Remote"
                    onSelect={() =>
                      executeAction(() => {
                        useGitStore.getState().pull();
                      })
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <CloudDownload size={14} />
                      <span>Git: Pull</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="Git: Push Commits to Remote"
                    onSelect={() =>
                      executeAction(() => {
                        useGitStore.getState().push();
                      })
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <CloudUpload size={14} />
                      <span>Git: Push</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="Git: Fetch Remote Changes"
                    onSelect={() =>
                      executeAction(() => {
                        useGitStore.getState().fetchRemote();
                      })
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <GitBranch size={14} />
                      <span>Git: Fetch</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="Git: Manage Remotes"
                    onSelect={() =>
                      executeAction(() => {
                        useGitStore.getState().openRemoteModal();
                      })
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Globe size={14} />
                      <span>Git: Manage Remotes...</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="Git: Create Pull Request"
                    onSelect={() =>
                      executeAction(() => {
                        useGitStore.getState().openPRModal();
                      })
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <GitPullRequest size={14} />
                      <span>Git: Create Pull Request...</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="Git: Toggle Git Blame Annotations"
                    onSelect={() =>
                      executeAction(() => {
                        const activePath = useEditorStore.getState().openTabs.find(
                          (t) => t.id === useEditorStore.getState().activeTabId
                        )?.path;
                        useGitStore.getState().toggleBlame(activePath);
                      })
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <GitCommit size={14} />
                      <span>Git: Toggle Git Blame Annotations</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="Git: Focus on Source Control View"
                    onSelect={() =>
                      executeAction(() => {
                        setSidebarView('git');
                      })
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <GitBranch size={14} />
                      <span>Git: Focus on Source Control View</span>
                    </div>
                    <span className="text-[10px] text-vscode-textMuted font-mono">⌃⇧G</span>
                  </Command.Item>
                </Command.Group>

                <Command.Separator className="my-1 border-t border-vscode-border" />

                <Command.Group heading="Preferences">
                  <Command.Item
                    value="Preferences: Open Settings"
                    onSelect={() =>
                      executeAction(() => setSettingsOpen(true))
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <SettingsIcon size={14} />
                      <span>Preferences: Open Settings</span>
                    </div>
                    <span className="text-[10px] text-vscode-textMuted font-mono">⌘,</span>
                  </Command.Item>

                  <Command.Item
                    value="Preferences: Color Theme"
                    onSelect={() => {
                      setPaletteView('theme');
                      setSearch('');
                    }}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Palette size={14} />
                      <span>Preferences: Color Theme</span>
                    </div>
                    <span className="text-[10px] text-vscode-textMuted font-mono">
                      {settings.theme === 'vs-dark'
                        ? 'Dark (Visual Studio)'
                        : settings.theme === 'vs-light'
                        ? 'Light (Visual Studio)'
                        : 'Midnight'}
                    </span>
                  </Command.Item>

                  <Command.Item
                    value="Preferences: Color Theme: VS Code Dark"
                    onSelect={() =>
                      executeAction(() => settings.updateSettings({ theme: 'vs-dark' }))
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Palette size={14} />
                      <span>Preferences: Color Theme: VS Code Dark</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="Preferences: Color Theme: VS Code Light"
                    onSelect={() =>
                      executeAction(() => settings.updateSettings({ theme: 'vs-light' }))
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Palette size={14} />
                      <span>Preferences: Color Theme: VS Code Light</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="Preferences: Color Theme: Midnight"
                    onSelect={() =>
                      executeAction(() => settings.updateSettings({ theme: 'midnight' }))
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Palette size={14} />
                      <span>Preferences: Color Theme: Midnight</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="Preferences: Increase Editor Font Size"
                    onSelect={() =>
                      executeAction(() =>
                        settings.updateSettings({ fontSize: settings.fontSize + 1 })
                      )
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Type size={14} />
                      <span>Preferences: Increase Editor Font Size</span>
                    </div>
                    <span className="text-[10px] text-vscode-textMuted font-mono">
                      Current: {settings.fontSize}px
                    </span>
                  </Command.Item>

                  <Command.Item
                    value="Preferences: Decrease Editor Font Size"
                    onSelect={() =>
                      executeAction(() =>
                        settings.updateSettings({
                          fontSize: Math.max(10, settings.fontSize - 1),
                        })
                      )
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Type size={14} />
                      <span>Preferences: Decrease Editor Font Size</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="Preferences: Toggle Minimap"
                    onSelect={() =>
                      executeAction(() =>
                        settings.updateSettings({ minimap: !settings.minimap })
                      )
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Eye size={14} />
                      <span>Preferences: Toggle Minimap</span>
                    </div>
                    <span className="text-[10px] text-vscode-textMuted font-mono">
                      {settings.minimap ? 'Enabled' : 'Disabled'}
                    </span>
                  </Command.Item>

                  <Command.Item
                    value="Preferences: Toggle Word Wrap"
                    onSelect={() =>
                      executeAction(() =>
                        settings.updateSettings({
                          wordWrap: settings.wordWrap === 'on' ? 'off' : 'on',
                        })
                      )
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-vscode-selected data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Type size={14} />
                      <span>Preferences: Toggle Word Wrap</span>
                    </div>
                    <span className="text-[10px] text-vscode-textMuted font-mono">
                      {settings.wordWrap === 'on' ? 'On' : 'Off'}
                    </span>
                  </Command.Item>
                </Command.Group>
              </>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
};
