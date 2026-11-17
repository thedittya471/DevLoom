import { useEffect, useRef } from 'react';
import { PanelGroup, Panel, PanelResizeHandle } from 'react-resizable-panels';
import { ActivityBar } from './components/layout/ActivityBar';
import { Sidebar } from './components/layout/Sidebar';
import { EditorArea } from './components/layout/EditorArea';
import { PanelArea } from './components/layout/PanelArea';
import { Statusbar } from './components/layout/Statusbar';
import { CommandPalette } from './components/command-palette/CommandPalette';
import { SettingsModal } from './components/settings/SettingsModal';
import { useKeybindings } from './lib/keybindings';
import { useUIStore } from './stores/uiStore';
import { useEditorStore } from './stores/editorStore';
import { useFileSystemStore } from './stores/fileSystemStore';
import { useSettingsStore } from './stores/settingsStore';
import { fileSystemService, fileSystemAdapter } from './services/fileSystem';

export default function App() {
  useKeybindings();
  const { sidebarOpen, panelOpen } = useUIStore();
  const { openFile } = useEditorStore();
  const { setAdapter, loadTree } = useFileSystemStore();
  const { theme } = useSettingsStore();
  const isInitialized = useRef(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme !== 'vs-light');
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (isInitialized.current) return;
    isInitialized.current = true;

    setAdapter(fileSystemAdapter);

    const init = async () => {
      await fileSystemService.initSampleProject();
      await loadTree();

      const sampleHtml = '/welcome/index.html';
      if (await fileSystemService.exists(sampleHtml)) {
        const content = await fileSystemService.readFile(sampleHtml);
        openFile({
          id: sampleHtml,
          path: sampleHtml,
          name: 'index.html',
          language: 'html',
          content,
        });
      }
    };

    init().catch(console.error);
  }, [setAdapter, loadTree, openFile]);

  return (
    <div className="flex h-screen w-screen flex-col bg-vscode-bg text-vscode-text font-sans overflow-hidden select-none">
      <div className="flex flex-1 overflow-hidden">
        <ActivityBar />

        <PanelGroup direction="horizontal" className="flex-1">
          {sidebarOpen && (
            <>
              <Panel defaultSize={20} minSize={15} maxSize={35}>
                <Sidebar />
              </Panel>
              <PanelResizeHandle className="w-1 bg-vscode-border/30 hover:bg-vscode-accent transition-colors cursor-col-resize" />
            </>
          )}

          <Panel defaultSize={sidebarOpen ? 80 : 100} minSize={30}>
            <PanelGroup direction="vertical">
              <Panel defaultSize={panelOpen ? 70 : 100} minSize={30}>
                <EditorArea />
              </Panel>

              {panelOpen && (
                <>
                  <PanelResizeHandle className="h-1 bg-vscode-border/30 hover:bg-vscode-accent transition-colors cursor-row-resize" />
                  <Panel defaultSize={30} minSize={15} maxSize={60}>
                    <PanelArea />
                  </Panel>
                </>
              )}
            </PanelGroup>
          </Panel>
        </PanelGroup>
      </div>

      <Statusbar />
      <CommandPalette />
      <SettingsModal />
    </div>
  );
}
