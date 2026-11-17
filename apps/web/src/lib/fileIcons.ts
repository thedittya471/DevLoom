import { getBasename, getFileExtension } from '@web-code-editor/shared';

export interface FileIconMeta {
  icon: string;
  color: string;
}

const EXACT_FILE_ICONS: Record<string, FileIconMeta> = {
  'package.json': { icon: 'Package', color: '#cb3837' },
  'tsconfig.json': { icon: 'FileCode', color: '#3178c6' },
  'vite.config.ts': { icon: 'Zap', color: '#bd34fe' },
  'vite.config.js': { icon: 'Zap', color: '#bd34fe' },
  'tailwind.config.ts': { icon: 'Palette', color: '#06b6d4' },
  'tailwind.config.js': { icon: 'Palette', color: '#06b6d4' },
  dockerfile: { icon: 'Container', color: '#2496ed' },
  makefile: { icon: 'Terminal', color: '#e24329' },
  '.gitignore': { icon: 'GitBranch', color: '#f05032' },
  '.env': { icon: 'Lock', color: '#ecd53f' },
  '.env.example': { icon: 'Lock', color: '#ecd53f' },
  'readme.md': { icon: 'BookOpen', color: '#42a5f5' },
};

const EXTENSION_ICONS: Record<string, FileIconMeta> = {
  '.ts': { icon: 'FileCode2', color: '#3178c6' },
  '.tsx': { icon: 'FileCode2', color: '#00d8ff' },
  '.d.ts': { icon: 'FileCode2', color: '#3178c6' },
  '.js': { icon: 'FileCode', color: '#f7df1e' },
  '.jsx': { icon: 'FileCode', color: '#00d8ff' },
  '.mjs': { icon: 'FileCode', color: '#f7df1e' },
  '.cjs': { icon: 'FileCode', color: '#f7df1e' },
  '.json': { icon: 'FileJson', color: '#fbc02d' },
  '.html': { icon: 'FileCode', color: '#e34f26' },
  '.htm': { icon: 'FileCode', color: '#e34f26' },
  '.css': { icon: 'FileCode', color: '#1572b6' },
  '.scss': { icon: 'FileCode', color: '#c6538c' },
  '.sass': { icon: 'FileCode', color: '#c6538c' },
  '.less': { icon: 'FileCode', color: '#1d365d' },
  '.md': { icon: 'FileText', color: '#42a5f5' },
  '.py': { icon: 'FileCode', color: '#3776ab' },
  '.rs': { icon: 'FileCode', color: '#dea584' },
  '.go': { icon: 'FileCode', color: '#00add8' },
  '.java': { icon: 'FileCode', color: '#b07219' },
  '.c': { icon: 'FileCode', color: '#555555' },
  '.cpp': { icon: 'FileCode', color: '#f34b7d' },
  '.cs': { icon: 'FileCode', color: '#178600' },
  '.php': { icon: 'FileCode', color: '#4f5d95' },
  '.rb': { icon: 'FileCode', color: '#701516' },
  '.sh': { icon: 'Terminal', color: '#4eaa25' },
  '.bash': { icon: 'Terminal', color: '#4eaa25' },
  '.zsh': { icon: 'Terminal', color: '#4eaa25' },
  '.sql': { icon: 'Database', color: '#e38c00' },
  '.yaml': { icon: 'FileText', color: '#cb171e' },
  '.yml': { icon: 'FileText', color: '#cb171e' },
  '.toml': { icon: 'FileText', color: '#9c4221' },
  '.xml': { icon: 'FileCode', color: '#0060ac' },
  '.svg': { icon: 'Image', color: '#ff9900' },
  '.png': { icon: 'Image', color: '#26a69a' },
  '.jpg': { icon: 'Image', color: '#26a69a' },
  '.jpeg': { icon: 'Image', color: '#26a69a' },
  '.gif': { icon: 'Image', color: '#26a69a' },
  '.zip': { icon: 'Archive', color: '#ffb300' },
  '.tar': { icon: 'Archive', color: '#ffb300' },
  '.gz': { icon: 'Archive', color: '#ffb300' },
};

export function getFileIconInfo(
  pathOrName: string,
  isDirectory: boolean = false,
  isOpen: boolean = false
): FileIconMeta {
  if (isDirectory) {
    return {
      icon: isOpen ? 'FolderOpen' : 'Folder',
      color: '#dcb67a',
    };
  }

  const basename = getBasename(pathOrName).toLowerCase();
  if (EXACT_FILE_ICONS[basename]) {
    return EXACT_FILE_ICONS[basename];
  }

  const ext = getFileExtension(basename);
  if (EXTENSION_ICONS[ext]) {
    return EXTENSION_ICONS[ext];
  }

  return {
    icon: 'File',
    color: '#90a4ae',
  };
}
