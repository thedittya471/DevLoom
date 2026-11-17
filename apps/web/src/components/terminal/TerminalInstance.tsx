import React from 'react';
import { useTerminal } from '../../hooks/useTerminal';
import type { TerminalSession } from '@web-code-editor/shared';

interface TerminalInstanceProps {
  session: TerminalSession;
  isActive: boolean;
}

export const TerminalInstance: React.FC<TerminalInstanceProps> = ({
  session,
  isActive,
}) => {
  const { containerRef, termRef, fitAddonRef } = useTerminal(session);

  const focusTerminal = React.useCallback(() => {
    if (termRef.current) {
      termRef.current.focus();
    }
  }, [termRef]);

  React.useEffect(() => {
    if (isActive) {
      const timer = setTimeout(() => {
        fitAddonRef.current?.fit();
        focusTerminal();
      }, 30);
      return () => clearTimeout(timer);
    }
  }, [isActive, fitAddonRef, focusTerminal]);

  React.useEffect(() => {
    const handleClear = (e: Event) => {
      const customEvent = e as CustomEvent<{ sessionId: string }>;
      if (customEvent.detail?.sessionId === session.id) {
        termRef.current?.clear();
      }
    };

    window.addEventListener('terminal:clear', handleClear);
    return () => window.removeEventListener('terminal:clear', handleClear);
  }, [session.id, termRef]);

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onClick={focusTerminal}
      onMouseDown={focusTerminal}
      className={`h-full w-full p-2 overflow-hidden outline-none cursor-text select-text ${
        isActive ? 'block' : 'hidden'
      }`}
    />
  );
};
