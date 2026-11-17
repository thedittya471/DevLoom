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

  React.useEffect(() => {
    if (isActive) {
      setTimeout(() => {
        fitAddonRef.current?.fit();
        termRef.current?.focus();
      }, 30);
    }
  }, [isActive, fitAddonRef, termRef]);

  return (
    <div
      ref={containerRef}
      className={`h-full w-full p-2 overflow-hidden ${isActive ? 'block' : 'hidden'}`}
    />
  );
};
