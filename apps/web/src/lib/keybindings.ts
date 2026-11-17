import { useEffect } from 'react';
import { useUIStore } from '../stores/uiStore';

export function useKeybindings() {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    openCommandPalette,
    toggleSidebar,
    togglePanel,
    settingsOpen,
    setSettingsOpen,
    toggleSettings,
  } = useUIStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const modifier = isMac ? e.metaKey : e.ctrlKey;

      if (modifier && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        openCommandPalette('>');
      } else if (modifier && !e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        openCommandPalette('');
      } else if (modifier && e.key === ',') {
        e.preventDefault();
        toggleSettings();
      } else if (modifier && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSidebar();
      } else if (e.ctrlKey && e.key === '`') {
        e.preventDefault();
        togglePanel();
      } else if (e.key === 'Escape') {
        if (commandPaletteOpen) {
          e.preventDefault();
          setCommandPaletteOpen(false);
        } else if (settingsOpen) {
          e.preventDefault();
          setSettingsOpen(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    commandPaletteOpen,
    setCommandPaletteOpen,
    openCommandPalette,
    toggleSidebar,
    togglePanel,
    settingsOpen,
    setSettingsOpen,
    toggleSettings,
  ]);
}
