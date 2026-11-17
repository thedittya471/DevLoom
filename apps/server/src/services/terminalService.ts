import * as pty from 'node-pty';
import os from 'node:os';
import path from 'node:path';
import type { TerminalSession } from '@web-code-editor/shared';

function getDefaultShell(): string {
  if (os.platform() === 'win32') {
    return process.env.COMSPEC || 'powershell.exe';
  }
  if (process.env.SHELL) {
    return process.env.SHELL;
  }
  return os.platform() === 'darwin' ? '/bin/zsh' : '/bin/bash';
}

function resolveShell(requested?: string): string {
  if (requested === 'node') {
    return 'node';
  }
  if (requested === 'bash') {
    return os.platform() === 'win32' ? 'bash.exe' : '/bin/bash';
  }
  if (requested === 'zsh') {
    return os.platform() === 'win32' ? 'bash.exe' : '/bin/zsh';
  }
  if (requested && requested.trim().length > 0) {
    return requested;
  }
  return getDefaultShell();
}

function getWorkspaceRoot(): string {
  let dir = process.cwd();
  if (dir.endsWith(path.join('apps', 'server')) || dir.endsWith('apps/server') || dir.endsWith('apps\\server')) {
    dir = path.resolve(dir, '../..');
  }
  return dir;
}

export interface TerminalInstance {
  session: TerminalSession;
  ptyProcess: pty.IPty;
}

class TerminalService {
  private terminals = new Map<string, TerminalInstance>();

  createTerminal(options: {
    sessionId?: string;
    name?: string;
    cols?: number;
    rows?: number;
    cwd?: string;
    shell?: string;
    env?: Record<string, string>;
  } = {}): TerminalInstance {
    const sessionId = options.sessionId || `term-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const shell = resolveShell(options.shell);
    const cols = options.cols || 80;
    const rows = options.rows || 24;
    const cwd = options.cwd && options.cwd !== '/' ? options.cwd : getWorkspaceRoot();

    const ptyProcess = pty.spawn(shell, [], {
      name: 'xterm-256color',
      cols,
      rows,
      cwd,
      env: {
        ...process.env,
        TERM: 'xterm-256color',
        COLORTERM: 'truecolor',
        ...options.env,
      } as Record<string, string>,
    });

    const session: TerminalSession = {
      id: sessionId,
      name: options.name || `Terminal ${this.terminals.size + 1}`,
      cwd,
      shell,
      createdAt: Date.now(),
      cols,
      rows,
    };

    const instance: TerminalInstance = {
      session,
      ptyProcess,
    };

    this.terminals.set(sessionId, instance);

    ptyProcess.onExit(() => {
      this.terminals.delete(sessionId);
    });

    return instance;
  }

  getTerminal(sessionId: string): TerminalInstance | undefined {
    return this.terminals.get(sessionId);
  }

  writeTerminal(sessionId: string, data: string): boolean {
    const term = this.terminals.get(sessionId);
    if (!term) return false;
    term.ptyProcess.write(data);
    return true;
  }

  resizeTerminal(sessionId: string, cols: number, rows: number): boolean {
    const term = this.terminals.get(sessionId);
    if (!term) return false;
    try {
      term.ptyProcess.resize(cols, rows);
      term.session.cols = cols;
      term.session.rows = rows;
      return true;
    } catch {
      return false;
    }
  }

  killTerminal(sessionId: string): boolean {
    const term = this.terminals.get(sessionId);
    if (!term) return false;
    try {
      term.ptyProcess.kill();
    } catch {
      // Ignore if already dead
    }
    this.terminals.delete(sessionId);
    return true;
  }

  listTerminals(): TerminalSession[] {
    return Array.from(this.terminals.values()).map((t) => t.session);
  }

  killAll(): void {
    for (const [id, term] of this.terminals.entries()) {
      try {
        term.ptyProcess.kill();
      } catch {
        // Ignore
      }
      this.terminals.delete(id);
    }
  }
}

export const terminalService = new TerminalService();
