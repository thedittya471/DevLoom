import { useEffect, useRef } from 'react';
import { useEditorStore } from './stores/editorStore';
import { useFileSystemStore } from './stores/fileSystemStore';
import { useUIStore } from './stores/uiStore';
import { useSettingsStore } from './stores/settingsStore';
import { fileSystemService, fileSystemAdapter } from './services/fileSystem';

export default function App() {
  const { openTabs, activeTabId, openFile } = useEditorStore();
  const { fileTree, setAdapter, loadTree } = useFileSystemStore();
  const { sidebarView, sidebarOpen, panelOpen, toggleSidebar, togglePanel } = useUIStore();
  const { fontSize, theme } = useSettingsStore();
  const isInitialized = useRef(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme !== 'vs-light');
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
    <div className="flex h-screen w-screen flex-col bg-vscode-bg text-vscode-text font-sans">
      <header className="flex h-9 items-center justify-between border-b border-vscode-border bg-vscode-panel px-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-vscode-text">WebCodeEditor</span>
          <button
            onClick={toggleSidebar}
            className="rounded px-1.5 py-0.5 hover:bg-vscode-hover text-vscode-textMuted"
          >
            {sidebarOpen ? 'Hide Sidebar' : 'Show Sidebar'}
          </button>
          <button
            onClick={togglePanel}
            className="rounded px-1.5 py-0.5 hover:bg-vscode-hover text-vscode-textMuted"
          >
            {panelOpen ? 'Hide Panel' : 'Show Panel'}
          </button>
        </div>
        <div className="flex items-center gap-3 text-vscode-textMuted">
          <span>Font: {fontSize}px</span>
          <span>Theme: {theme}</span>
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        <aside className="w-12 border-r border-vscode-border bg-vscode-activitybar flex flex-col items-center py-2 text-xs text-vscode-textMuted">
          <span className="cursor-pointer font-bold">{sidebarView.slice(0, 3).toUpperCase()}</span>
        </aside>

        {sidebarOpen && (
          <section className="w-60 border-r border-vscode-border bg-vscode-sidebar flex flex-col p-3 text-xs text-vscode-textMuted">
            <span className="font-semibold text-vscode-text">EXPLORER</span>
            <div className="mt-2 text-vscode-textMuted">
              {fileTree.length === 0 ? 'Loading files...' : `${fileTree.length} items in root`}
            </div>
          </section>
        )}

        <section className="flex flex-1 flex-col bg-vscode-editor">
          <div className="flex h-9 border-b border-vscode-border bg-vscode-tabInactive text-xs">
            {openTabs.length === 0 ? (
              <div className="flex items-center px-4 text-vscode-textMuted">No tabs open</div>
            ) : (
              openTabs.map((tab) => (
                <div
                  key={tab.id}
                  className={`flex items-center px-3 border-r border-vscode-border ${
                    tab.id === activeTabId
                      ? 'bg-vscode-tabActive text-vscode-text'
                      : 'text-vscode-textMuted hover:bg-vscode-tabHover'
                  }`}
                >
                  {tab.name}
                  {tab.isModified && <span className="ml-1 text-white">●</span>}
                </div>
              ))
            )}
          </div>

          <div className="flex flex-1 items-center justify-center text-center p-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-vscode-text">WebCodeEditor</h1>
              <p className="mt-2 text-sm text-vscode-textMuted">
                Full-featured browser IDE with Monaco, Terminal, Git and AI
              </p>
            </div>
          </div>

          {panelOpen && (
            <div className="h-48 border-t border-vscode-border bg-vscode-panel p-3 text-xs text-vscode-textMuted">
              <span>TERMINAL PANEL</span>
            </div>
          )}
        </section>
      </main>

      <footer className="flex h-6 items-center justify-between border-t border-vscode-border bg-vscode-statusbar px-3 text-[11px] text-white">
        <span>main*</span>
        <span>UTF-8</span>
      </footer>
    </div>
  );
}
