export default function App() {
  return (
    <div className="flex h-screen w-screen flex-col bg-vscode-bg text-vscode-text font-sans">
      <header className="flex h-9 items-center justify-between border-b border-vscode-border bg-vscode-panel px-3 text-xs">
        <span className="font-semibold text-vscode-text">WebCodeEditor</span>
        <div className="flex items-center gap-2 text-vscode-textMuted">
          <span>Ready</span>
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        <aside className="w-12 border-r border-vscode-border bg-vscode-activitybar flex flex-col items-center py-2" />
        <section className="w-60 border-r border-vscode-border bg-vscode-sidebar flex flex-col p-3 text-xs text-vscode-textMuted">
          <span>EXPLORER</span>
        </section>
        <section className="flex flex-1 flex-col bg-vscode-editor items-center justify-center text-center p-6">
          <h1 className="text-2xl font-bold tracking-tight text-vscode-text">WebCodeEditor</h1>
          <p className="mt-2 text-sm text-vscode-textMuted">
            Full-featured browser IDE with Monaco, Terminal, Git and AI
          </p>
        </section>
      </main>

      <footer className="flex h-6 items-center justify-between border-t border-vscode-border bg-vscode-statusbar px-3 text-[11px] text-white">
        <span>main*</span>
        <span>UTF-8</span>
      </footer>
    </div>
  );
}
