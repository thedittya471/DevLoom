export function getFileExtension(filePath: string): string {
  if (!filePath) return '';
  const basename = getBasename(filePath);

  if (basename.startsWith('.') && !basename.slice(1).includes('.')) {
    return basename.toLowerCase();
  }

  // Common double extensions
  if (basename.endsWith('.d.ts')) return '.d.ts';
  if (basename.endsWith('.test.ts') || basename.endsWith('.spec.ts')) return '.test.ts';
  if (basename.endsWith('.test.tsx') || basename.endsWith('.spec.tsx')) return '.test.tsx';
  if (basename.endsWith('.test.js') || basename.endsWith('.spec.js')) return '.test.js';

  const lastDotIndex = basename.lastIndexOf('.');
  if (lastDotIndex <= 0) return '';
  return basename.substring(lastDotIndex).toLowerCase();
}

export function getBasename(filePath: string): string {
  if (!filePath) return '';
  const cleanPath = filePath.replace(/\\/g, '/');
  const segments = cleanPath.split('/').filter(Boolean);
  return segments.length > 0 ? segments[segments.length - 1] : '';
}

export function getDirname(filePath: string): string {
  if (!filePath) return '/';
  const cleanPath = filePath.replace(/\\/g, '/');
  const lastSlash = cleanPath.lastIndexOf('/');
  if (lastSlash === -1) return '.';
  if (lastSlash === 0) return '/';
  return cleanPath.slice(0, lastSlash);
}

export function normalizePath(path: string): string {
  if (!path) return '/';
  const isAbsolute = path.startsWith('/') || path.startsWith('\\');
  const clean = path.replace(/\\/g, '/');
  const segments = clean.split('/').filter((seg) => seg && seg !== '.');
  const resolved: string[] = [];

  for (const seg of segments) {
    if (seg === '..') {
      if (resolved.length > 0 && resolved[resolved.length - 1] !== '..') {
        resolved.pop();
      } else if (!isAbsolute) {
        resolved.push('..');
      }
    } else {
      resolved.push(seg);
    }
  }

  const result = resolved.join('/');
  return isAbsolute ? `/${result}` : result || '.';
}

export function joinPaths(...parts: string[]): string {
  return normalizePath(parts.filter(Boolean).join('/'));
}

export function getLanguageFromExt(extOrPath: string): string {
  if (!extOrPath) return 'plaintext';

  const basename = getBasename(extOrPath).toLowerCase();

  // Exact file name mappings
  const exactMap: Record<string, string> = {
    dockerfile: 'dockerfile',
    makefile: 'makefile',
    '.gitignore': 'ignore',
    '.npmignore': 'ignore',
    '.dockerignore': 'ignore',
    '.env': 'ini',
    '.env.example': 'ini',
    '.env.local': 'ini',
  };

  if (exactMap[basename]) {
    return exactMap[basename];
  }

  // Determine extension
  let ext = '';
  if (basename.includes('.')) {
    ext = getFileExtension(basename);
  } else {
    ext = `.${basename}`;
  }

  // Extension mappings
  const languageMap: Record<string, string> = {
    '.ts': 'typescript',
    '.tsx': 'typescript',
    '.d.ts': 'typescript',
    '.js': 'javascript',
    '.jsx': 'javascript',
    '.mjs': 'javascript',
    '.cjs': 'javascript',
    '.json': 'json',
    '.html': 'html',
    '.htm': 'html',
    '.css': 'css',
    '.scss': 'scss',
    '.sass': 'scss',
    '.less': 'less',
    '.md': 'markdown',
    '.markdown': 'markdown',
    '.py': 'python',
    '.pyw': 'python',
    '.rs': 'rust',
    '.go': 'go',
    '.java': 'java',
    '.c': 'c',
    '.h': 'c',
    '.cpp': 'cpp',
    '.hpp': 'cpp',
    '.cc': 'cpp',
    '.cs': 'csharp',
    '.php': 'php',
    '.rb': 'ruby',
    '.sh': 'shell',
    '.bash': 'shell',
    '.zsh': 'shell',
    '.sql': 'sql',
    '.yaml': 'yaml',
    '.yml': 'yaml',
    '.toml': 'toml',
    '.xml': 'xml',
    '.svg': 'xml',
    '.graphql': 'graphql',
    '.gql': 'graphql',
    '.lua': 'lua',
    '.r': 'r',
    '.swift': 'swift',
    '.dart': 'dart',
    '.vue': 'html',
    '.svelte': 'html',
    '.wasm': 'wasm',
  };

  if (languageMap[ext]) {
    return languageMap[ext];
  }

  // Fallback to simple extension (e.g. from .test.tsx to .tsx)
  const lastDot = basename.lastIndexOf('.');
  if (lastDot > 0) {
    const simpleExt = basename.substring(lastDot);
    if (languageMap[simpleExt]) {
      return languageMap[simpleExt];
    }
  }

  return 'plaintext';
}

export function generateId(prefix: string = ''): string {
  let id: string;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    id = crypto.randomUUID();
  } else {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 10);
    id = `${timestamp}-${random}`;
  }
  return prefix ? `${prefix}_${id}` : id;
}

export function formatFileSize(bytes: number, decimals: number = 2): string {
  if (bytes === 0) return '0 B';
  if (bytes < 0) return 'Invalid size';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const safeIndex = Math.min(i, sizes.length - 1);
  const value = parseFloat((bytes / Math.pow(k, safeIndex)).toFixed(dm));

  return `${value} ${sizes[safeIndex]}`;
}

export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  waitMs: number
): ((...args: Parameters<T>) => void) & { cancel: () => void } {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const debounced = (...args: Parameters<T>) => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      fn(...args);
      timeoutId = null;
    }, waitMs);
  };

  debounced.cancel = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  };

  return debounced;
}

export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  limitMs: number
): (...args: Parameters<T>) => void {
  let lastRan = 0;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return (...args: Parameters<T>) => {
    const now = Date.now();
    if (now - lastRan >= limitMs) {
      fn(...args);
      lastRan = now;
    } else {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
      timeoutId = setTimeout(() => {
        fn(...args);
        lastRan = Date.now();
        timeoutId = null;
      }, limitMs - (now - lastRan));
    }
  };
}

export function isBinaryFile(filePath: string): boolean {
  const binaryExtensions = new Set([
    '.png', '.jpg', '.jpeg', '.gif', '.bmp', '.ico', '.webp', '.tiff',
    '.pdf', '.zip', '.tar', '.gz', '.tgz', '.rar', '.7z',
    '.exe', '.bin', '.dll', '.so', '.dylib',
    '.mp3', '.mp4', '.wav', '.ogg', '.mov', '.avi',
    '.wasm', '.class', '.pyc',
  ]);
  const ext = getFileExtension(filePath);
  return binaryExtensions.has(ext);
}

export interface ParsedConflictHunk {
  id: string;
  startIndex: number;
  endIndex: number;
  startLine: number;
  endLine: number;
  currentLabel: string;
  currentContent: string;
  incomingLabel: string;
  incomingContent: string;
  baseContent?: string;
  selectedResolution?: 'current' | 'incoming' | 'both' | 'manual';
  resolvedContent?: string;
}

export function hasConflictMarkers(text: string): boolean {
  if (!text) return false;
  return /<<<<<<<[^\n]*\n[\s\S]*?=======[^\n]*\n[\s\S]*?>>>>>>>[^\n]*/.test(text);
}

export function parseConflictMarkers(content: string): ParsedConflictHunk[] {
  if (!content) return [];
  const conflicts: ParsedConflictHunk[] = [];
  const conflictRegex = /<<<<<<<[ \t]*([^\r\n]*)\r?\n([\s\S]*?)(?:\|\|\|\|\|\|\|[ \t]*([^\r\n]*)\r?\n([\s\S]*?))?=======[ \t]*\r?\n([\s\S]*?)>>>>>>>[ \t]*([^\r\n]*)/g;

  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = conflictRegex.exec(content)) !== null) {
    const fullMatch = match[0];
    const matchIndex = match.index;
    const currentLabel = match[1]?.trim() || 'Current Change';
    const currentContent = match[2] || '';
    const baseContent = match[4] || undefined;
    const incomingContent = match[5] || '';
    const incomingLabel = match[6]?.trim() || 'Incoming Change';

    const beforeText = content.substring(0, matchIndex);
    const startLine = beforeText.split('\n').length;
    const endLine = startLine + fullMatch.split('\n').length - 1;

    conflicts.push({
      id: `conflict-${index++}`,
      startIndex: matchIndex,
      endIndex: matchIndex + fullMatch.length,
      startLine,
      endLine,
      currentLabel,
      currentContent,
      baseContent,
      incomingContent,
      incomingLabel,
      selectedResolution: undefined,
      resolvedContent: undefined,
    });
  }

  return conflicts;
}

export function applyConflictResolutions(
  content: string,
  resolutions: Record<string, string>
): string {
  const hunks = parseConflictMarkers(content);
  if (hunks.length === 0) return content;

  let result = '';
  let lastIndex = 0;

  for (const hunk of hunks) {
    result += content.substring(lastIndex, hunk.startIndex);
    const resolved =
      resolutions[hunk.id] !== undefined
        ? resolutions[hunk.id]
        : hunk.resolvedContent !== undefined
        ? hunk.resolvedContent
        : hunk.currentContent;
    result += resolved;
    lastIndex = hunk.endIndex;
  }

  result += content.substring(lastIndex);
  return result;
}
