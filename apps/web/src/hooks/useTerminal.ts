import { useEffect, useRef } from 'react';
import { Terminal, type ITheme } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';
import { connectTerminal } from '../services/terminalService';
import { useSettingsStore } from '../stores/settingsStore';
import { useDiagnosticsStore } from '../stores/diagnosticsStore';
import type { TerminalSession } from '@web-code-editor/shared';

const getXtermTheme = (theme: string): ITheme => {
  if (theme === 'vs-light') {
    return {
      background: '#f8f8f8',
      foreground: '#333333',
      cursor: '#000000',
      selectionBackground: '#add6ff',
      black: '#000000',
      red: '#cd3131',
      green: '#00bc00',
      yellow: '#949800',
      blue: '#0451a5',
      magenta: '#bc05bc',
      cyan: '#0598bc',
      white: '#cdcdcd',
      brightBlack: '#666666',
      brightRed: '#cd3131',
      brightGreen: '#14ce14',
      brightYellow: '#b5ba00',
      brightBlue: '#0451a5',
      brightMagenta: '#bc05bc',
      brightCyan: '#0598bc',
      brightWhite: '#ffffff',
    };
  }

  if (theme === 'midnight') {
    return {
      background: '#0d111a',
      foreground: '#d8e2f0',
      cursor: '#a78bfa',
      selectionBackground: '#4338ca50',
      black: '#151922',
      red: '#f87171',
      green: '#34d399',
      yellow: '#fbbf24',
      blue: '#60a5fa',
      magenta: '#c084fc',
      cyan: '#38bdf8',
      white: '#e2e8f0',
      brightBlack: '#475569',
      brightRed: '#f87171',
      brightGreen: '#34d399',
      brightYellow: '#fde047',
      brightBlue: '#93c5fd',
      brightMagenta: '#e879f9',
      brightCyan: '#67e8f9',
      brightWhite: '#ffffff',
    };
  }

  // vs-dark default
  return {
    background: '#181818',
    foreground: '#cccccc',
    cursor: '#ffffff',
    selectionBackground: '#094771',
    black: '#000000',
    red: '#cd3131',
    green: '#0dbc79',
    yellow: '#e5e510',
    blue: '#2472c8',
    magenta: '#bc3fbc',
    cyan: '#11a8cd',
    white: '#e5e5e5',
    brightBlack: '#666666',
    brightRed: '#f14c4c',
    brightGreen: '#23d18b',
    brightYellow: '#f5f543',
    brightBlue: '#3b8eea',
    brightMagenta: '#d670d6',
    brightCyan: '#29b8db',
    brightWhite: '#e5e5e5',
  };
};

export function useTerminal(session: TerminalSession) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const termRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const settings = useSettingsStore();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const term = new Terminal({
      cursorBlink: true,
      fontSize: Math.max(11, settings.fontSize - 1),
      fontFamily: settings.fontFamily,
      theme: getXtermTheme(settings.theme),
      allowTransparency: true,
      convertEol: true,
      cols: session.cols || 80,
      rows: session.rows || 24,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(container);

    termRef.current = term;
    fitAddonRef.current = fitAddon;

    const handleFocus = () => {
      term.focus();
    };
    container.addEventListener('click', handleFocus);
    container.addEventListener('mousedown', handleFocus);

    const connection = connectTerminal(
      session.id,
      {
        onData: (data) => {
          term.write(data);
          useDiagnosticsStore.getState().parseCompilerOutput(data);
        },
      },
      {
        cols: session.cols,
        rows: session.rows,
        cwd: session.cwd,
        shell: session.shell,
      }
    );

    const dataDisposable = term.onData((data) => {
      connection.send(data);
    });

    const resizeObserver = new ResizeObserver(() => {
      if (!container || container.clientWidth === 0 || container.clientHeight === 0) return;
      try {
        fitAddon.fit();
        connection.resize(term.cols, term.rows);
      } catch {
        // Ignore resize before layout settles
      }
    });

    resizeObserver.observe(container);

    setTimeout(() => {
      try {
        fitAddon.fit();
        connection.resize(term.cols, term.rows);
        term.focus();
      } catch {
        // Ignore
      }
    }, 50);

    return () => {
      container.removeEventListener('click', handleFocus);
      container.removeEventListener('mousedown', handleFocus);
      resizeObserver.disconnect();
      dataDisposable.dispose();
      connection.close();
      term.dispose();
      termRef.current = null;
      fitAddonRef.current = null;
    };
  }, [session.id]);

  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.theme = getXtermTheme(settings.theme);
      termRef.current.options.fontSize = Math.max(11, settings.fontSize - 1);
      termRef.current.options.fontFamily = settings.fontFamily;
      fitAddonRef.current?.fit();
    }
  }, [settings.theme, settings.fontSize, settings.fontFamily]);

  return { containerRef, termRef, fitAddonRef };
}
