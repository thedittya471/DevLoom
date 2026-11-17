import { Files, Search, GitBranch, Bot, Settings, User } from 'lucide-react';
import { useUIStore, type SidebarView } from '../../stores/uiStore';
import { useGitStore } from '../../stores/gitStore';
import { cn } from '../../lib/utils';

export function ActivityBar() {
  const { sidebarView, sidebarOpen, setSidebarView, toggleSettings, settingsOpen } = useUIStore();
  const changeCount = useGitStore((s) => s.status.length);

  const navItems: Array<{ id: SidebarView; label: string; icon: typeof Files }> = [
    { id: 'explorer', label: 'Explorer (Ctrl+Shift+E)', icon: Files },
    { id: 'search', label: 'Search (Ctrl+Shift+F)', icon: Search },
    { id: 'git', label: 'Source Control (Ctrl+Shift+G)', icon: GitBranch },
    { id: 'ai', label: 'AI Assistant', icon: Bot },
  ];

  return (
    <aside className="w-12 h-full bg-vscode-activitybar flex flex-col justify-between select-none z-10 shrink-0">
      <div className="flex flex-col items-center">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = sidebarView === item.id && sidebarOpen;

          return (
            <button
              key={item.id}
              onClick={() => setSidebarView(item.id)}
              title={item.label}
              className={cn(
                'relative w-12 h-12 flex items-center justify-center transition-colors',
                isActive
                  ? 'text-white'
                  : 'text-vscode-textMuted hover:text-vscode-text'
              )}
            >
              {isActive && (
                <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-white" />
              )}
              <Icon size={22} strokeWidth={1.5} />
              {item.id === 'git' && changeCount > 0 && (
                <span className="absolute bottom-1 right-1 bg-vscode-accent text-white text-[9px] font-bold px-1 rounded-full min-w-[14px] text-center leading-tight">
                  {changeCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col items-center pb-1">
        <button
          title="Accounts"
          className="w-12 h-10 flex items-center justify-center text-vscode-textMuted hover:text-vscode-text transition-colors"
        >
          <User size={20} strokeWidth={1.5} />
        </button>
        <button
          title="Settings (⌘,)"
          onClick={toggleSettings}
          className={cn(
            'w-12 h-10 flex items-center justify-center transition-colors',
            settingsOpen
              ? 'text-vscode-activeText bg-vscode-hover'
              : 'text-vscode-textMuted hover:text-vscode-text'
          )}
        >
          <Settings size={20} strokeWidth={1.5} />
        </button>
      </div>
    </aside>
  );
}
