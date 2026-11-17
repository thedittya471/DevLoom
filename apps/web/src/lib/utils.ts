import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export {
  debounce,
  throttle,
  getBasename,
  getDirname,
  normalizePath,
  joinPaths,
  generateId,
  formatFileSize,
  getFileExtension,
  isBinaryFile,
} from '@web-code-editor/shared';
