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
} from 'lucide-react';
import { useUIStore } from '../../stores/uiStore';
import { useEditorStore } from '../../stores/editorStore';
import { useFileSystemStore } from '../../stores/fileSystemStore';
import { useSettingsStore } from '../../stores/settingsStore';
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

export const CommandPalette: React.FC = () => {
  const {
    commandPaletteOpen,
    commandPaletteInitialFilter,
    setCommandPaletteOpen,
    toggleSidebar,
    togglePanel,
    setSidebarView,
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

  useEffect(() => {
    if (commandPaletteOpen) {
      setSearch(commandPaletteInitialFilter || '>');
    }
  }, [commandPaletteOpen, commandPaletteInitialFilter]);

  const allFiles = useMemo(() => flattenFiles(fileTree), [fileTree]);

  const isCommandMode = search.startsWith('>');
  const cleanFilter = isCommandMode ? search.slice(1).trimStart() : search;

  const handleClose = () => {
    setCommandPaletteOpen(false);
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

  if (!commandPaletteOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-black/50 backdrop-blur-sm select-none"
      onClick={handleClose}
    >
      <div
        className="w-[580px] max-w-[92vw] bg-[#252526] border border-[#454545] rounded-lg shadow-2xl overflow-hidden text-xs text-[#cccccc]"
        onClick={(e) => e.stopPropagation()}
      >
        <Command
          className="flex flex-col w-full"
          shouldFilter={true}
          loop
        >
          <div className="flex items-center px-3 border-b border-[#3c3c3c] bg-[#1e1e1e]">
            {isCommandMode ? (
              <ChevronRight size={14} className="text-vscode-accent shrink-0 mr-2" />
            ) : (
              <Search size={14} className="text-vscode-textMuted shrink-0 mr-2" />
            )}
            <Command.Input
              value={search}
              onValueChange={setSearch}
              placeholder={
                isCommandMode
                  ? 'Type a command to run...'
                  : 'Search files by name (type > for commands)...'
              }
              className="w-full bg-transparent py-2.5 outline-none text-white text-xs placeholder:text-vscode-textMuted"
              autoFocus
            />
          </div>

          <Command.List className="max-h-[340px] overflow-y-auto p-1.5 space-y-0.5 outline-none">
            <Command.Empty className="py-8 text-center text-vscode-textMuted text-xs">
              {isCommandMode ? 'No matching commands found.' : 'No matching files found.'}
            </Command.Empty>

            {!isCommandMode ? (
              <Command.Group heading="Files">
                {allFiles.map((file) => (
                  <Command.Item
                    key={file.path}
                    value={`${file.name} ${file.path}`}
                    onSelect={() => handleSelectFile(file)}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <FileIcon name={file.name} size={14} />
                      <span className="font-medium text-white">{file.name}</span>
                    </div>
                    <span className="text-[11px] text-vscode-textMuted font-mono truncate max-w-[220px]">
                      {file.path}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            ) : (
              <>
                <Command.Group heading="General">
                  <Command.Item
                    value="View: Toggle Primary Sidebar"
                    onSelect={() => executeAction(toggleSidebar)}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <SidebarIcon size={14} />
                      <span>View: Toggle Primary Sidebar</span>
                    </div>
                    <span className="text-[10px] text-vscode-textMuted font-mono">⌘B</span>
                  </Command.Item>

                  <Command.Item
                    value="View: Toggle Terminal / Panel"
                    onSelect={() => executeAction(togglePanel)}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Terminal size={14} />
                      <span>View: Toggle Terminal / Bottom Panel</span>
                    </div>
                    <span className="text-[10px] text-vscode-textMuted font-mono">Ctrl+`</span>
                  </Command.Item>

                  <Command.Item
                    value="View: Show Explorer"
                    onSelect={() => executeAction(() => setSidebarView('explorer'))}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <FolderPlus size={14} />
                      <span>View: Show Explorer</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="View: Show AI Assistant"
                    onSelect={() => executeAction(() => setSidebarView('ai'))}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Code2 size={14} />
                      <span>View: Show AI Assistant</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="File: Quick Open File"
                    onSelect={() => setSearch('')}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <FileText size={14} />
                      <span>File: Quick Open File...</span>
                    </div>
                    <span className="text-[10px] text-vscode-textMuted font-mono">⌘P</span>
                  </Command.Item>
                </Command.Group>

                <Command.Separator className="my-1 border-t border-[#3c3c3c]" />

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
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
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
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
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
                        const curTab = openTabs.find((t) => t.id === activeTabId);
                        if (curTab && curTab.content !== undefined) {
                          await writeFile(curTab.path, curTab.content);
                          markTabSaved(curTab.id);
                        }
                      })
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Save size={14} />
                      <span>File: Save Current File</span>
                    </div>
                    <span className="text-[10px] text-vscode-textMuted font-mono">⌘S</span>
                  </Command.Item>

                  <Command.Item
                    value="File: Export Project as ZIP"
                    onSelect={() => executeAction(() => exportProject('workspace.zip'))}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Download size={14} />
                      <span>File: Export Project as ZIP</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="View: Close Active Editor"
                    onSelect={() =>
                      executeAction(() => {
                        if (activeTabId) closeTab(activeTabId);
                      })
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <X size={14} />
                      <span>View: Close Active Editor</span>
                    </div>
                    <span className="text-[10px] text-vscode-textMuted font-mono">⌘W</span>
                  </Command.Item>

                  <Command.Item
                    value="View: Close All Editors"
                    onSelect={() => executeAction(closeAllTabs)}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <X size={14} />
                      <span>View: Close All Editors</span>
                    </div>
                  </Command.Item>
                </Command.Group>

                <Command.Separator className="my-1 border-t border-[#3c3c3c]" />

                <Command.Group heading="Preferences">
                  <Command.Item
                    value="Preferences: Color Theme - Dark (Visual Studio)"
                    onSelect={() =>
                      executeAction(() => settings.updateSettings({ theme: 'vs-dark' }))
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Palette size={14} />
                      <span>Preferences: Color Theme - Dark (Visual Studio)</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="Preferences: Color Theme - Light (Visual Studio)"
                    onSelect={() =>
                      executeAction(() => settings.updateSettings({ theme: 'vs-light' }))
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Palette size={14} />
                      <span>Preferences: Color Theme - Light (Visual Studio)</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="Preferences: Color Theme - Midnight"
                    onSelect={() =>
                      executeAction(() => settings.updateSettings({ theme: 'midnight' }))
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Palette size={14} />
                      <span>Preferences: Color Theme - Midnight</span>
                    </div>
                  </Command.Item>

                  <Command.Item
                    value="Preferences: Increase Editor Font Size"
                    onSelect={() =>
                      executeAction(() =>
                        settings.updateSettings({ fontSize: settings.fontSize + 1 })
                      )
                    }
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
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
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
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
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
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
                    className="flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer data-[selected=true]:bg-[#094771] data-[selected=true]:text-white hover:bg-vscode-hover text-vscode-text transition-colors"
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
