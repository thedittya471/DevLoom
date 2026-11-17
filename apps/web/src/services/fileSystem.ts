import FS from '@isomorphic-git/lightning-fs';
import type { FSNode } from '../types/fileSystem';
import type { FileSystemAdapter } from '../stores/fileSystemStore';
import { FS_NAME, ROOT_DIR, SAMPLE_DIR } from '../lib/constants';
import { generateId, getBasename, getLanguageFromExt, joinPaths, normalizePath } from '@web-code-editor/shared';

class FileSystemService {
  private fs: FS;
  private pfs: FS.PromisifiedFS;
  private initialized = false;

  constructor(name: string = FS_NAME) {
    this.fs = new FS(name);
    this.pfs = this.fs.promises;
  }

  public getFS(): FS {
    return this.fs;
  }

  public getPFS(): FS.PromisifiedFS {
    return this.pfs;
  }

  public async init(): Promise<void> {
    if (this.initialized) return;
    try {
      await this.pfs.stat(ROOT_DIR);
    } catch {
      await this.pfs.mkdir(ROOT_DIR);
    }
    this.initialized = true;
  }

  public async exists(path: string): Promise<boolean> {
    await this.init();
    try {
      await this.pfs.stat(normalizePath(path));
      return true;
    } catch {
      return false;
    }
  }

  public async stat(path: string) {
    await this.init();
    const stats = await this.pfs.stat(normalizePath(path));
    return {
      size: stats.size,
      isDirectory: stats.isDirectory(),
      isFile: stats.isFile(),
      mtimeMs: stats.mtimeMs,
    };
  }

  public async readFile(path: string): Promise<string> {
    await this.init();
    const normalized = normalizePath(path);
    return (await this.pfs.readFile(normalized, { encoding: 'utf8' })) as string;
  }

  public async writeFile(path: string, content: string): Promise<void> {
    await this.init();
    const normalized = normalizePath(path);
    const dir = normalized.substring(0, normalized.lastIndexOf('/')) || ROOT_DIR;

    if (dir !== ROOT_DIR && !(await this.exists(dir))) {
      await this.mkdirRecursive(dir);
    }

    await this.pfs.writeFile(normalized, content, 'utf8');
  }

  public async mkdir(path: string): Promise<void> {
    await this.init();
    const normalized = normalizePath(path);
    if (!(await this.exists(normalized))) {
      await this.pfs.mkdir(normalized);
    }
  }

  public async mkdirRecursive(path: string): Promise<void> {
    await this.init();
    const segments = normalizePath(path).split('/').filter(Boolean);
    let current = '';

    for (const segment of segments) {
      current = `${current}/${segment}`;
      if (!(await this.exists(current))) {
        await this.pfs.mkdir(current);
      }
    }
  }

  public async readdir(path: string): Promise<string[]> {
    await this.init();
    return this.pfs.readdir(normalizePath(path));
  }

  public async unlink(path: string): Promise<void> {
    await this.init();
    await this.pfs.unlink(normalizePath(path));
  }

  public async rmdir(path: string, recursive: boolean = true): Promise<void> {
    await this.init();
    const normalized = normalizePath(path);

    if (recursive) {
      const entries = await this.readdir(normalized);
      for (const entry of entries) {
        const fullPath = joinPaths(normalized, entry);
        const s = await this.stat(fullPath);
        if (s.isDirectory) {
          await this.rmdir(fullPath, true);
        } else {
          await this.unlink(fullPath);
        }
      }
    }

    await this.pfs.rmdir(normalized);
  }

  public async rename(oldPath: string, newPath: string): Promise<void> {
    await this.init();
    const src = normalizePath(oldPath);
    const dest = normalizePath(newPath);

    const s = await this.stat(src);
    if (s.isDirectory) {
      await this.mkdirRecursive(dest);
      const entries = await this.readdir(src);
      for (const entry of entries) {
        await this.rename(joinPaths(src, entry), joinPaths(dest, entry));
      }
      await this.pfs.rmdir(src);
    } else {
      await this.pfs.rename(src, dest);
    }
  }

  public async readTreeRecursive(dirPath: string = ROOT_DIR): Promise<FSNode[]> {
    await this.init();
    const normalized = normalizePath(dirPath);
    const entries = await this.readdir(normalized);
    const nodes: FSNode[] = [];

    for (const entry of entries) {
      const fullPath = joinPaths(normalized, entry);
      const s = await this.stat(fullPath);

      if (s.isDirectory) {
        const children = await this.readTreeRecursive(fullPath);
        nodes.push({
          id: fullPath,
          name: entry,
          type: 'directory',
          path: fullPath,
          parentId: normalized === ROOT_DIR ? null : normalized,
          children,
          lastModified: s.mtimeMs,
        });
      } else {
        nodes.push({
          id: fullPath,
          name: entry,
          type: 'file',
          path: fullPath,
          parentId: normalized === ROOT_DIR ? null : normalized,
          language: getLanguageFromExt(entry),
          size: s.size,
          lastModified: s.mtimeMs,
        });
      }
    }

    return nodes.sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'directory' ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
  }

  public async initSampleProject(): Promise<void> {
    await this.init();
    const rootEntries = await this.readdir(ROOT_DIR);

    if (rootEntries.length > 0) {
      return;
    }

    await this.mkdir(SAMPLE_DIR);

    await this.writeFile(
      joinPaths(SAMPLE_DIR, 'index.html'),
      `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to WebCodeEditor</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <div class="card">
    <h1>WebCodeEditor</h1>
    <p>VS Code experience in your browser with AI superpower.</p>
    <button id="action-btn">Click Me</button>
  </div>
  <script src="app.js"></script>
</body>
</html>`
    );

    await this.writeFile(
      joinPaths(SAMPLE_DIR, 'style.css'),
      `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #1e1e1e;
  color: #cccccc;
}

.card {
  padding: 2rem;
  background-color: #252526;
  border-radius: 8px;
  border: 1px solid #3e3e42;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
  text-align: center;
}

button {
  margin-top: 1rem;
  padding: 0.5rem 1rem;
  background: #007acc;
  color: #ffffff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

button:hover {
  background: #0062a3;
}`
    );

    await this.writeFile(
      joinPaths(SAMPLE_DIR, 'app.js'),
      `const button = document.getElementById('action-btn');

button.addEventListener('click', () => {
  alert('Hello from WebCodeEditor!');
});
`
    );
  }
}

export const fileSystemService = new FileSystemService();

export const fileSystemAdapter: FileSystemAdapter = {
  readFile: (path: string) => fileSystemService.readFile(path),
  writeFile: (path: string, content: string) => fileSystemService.writeFile(path, content),
  createFile: (path: string, content: string = '') => fileSystemService.writeFile(path, content),
  createFolder: (path: string) => fileSystemService.mkdirRecursive(path),
  deleteNode: async (path: string) => {
    const s = await fileSystemService.stat(path);
    if (s.isDirectory) {
      await fileSystemService.rmdir(path, true);
    } else {
      await fileSystemService.unlink(path);
    }
  },
  renameNode: (oldPath: string, newPath: string) => fileSystemService.rename(oldPath, newPath),
  loadTree: () => fileSystemService.readTreeRecursive(ROOT_DIR),
};
