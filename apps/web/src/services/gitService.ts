import type {
  GitState,
  GitCommit,
  GitBranch,
  GitFileStatus,
  GitRemote,
  GitBlameLine,
  CreatePullRequestOptions,
  PullRequestResult,
} from '@web-code-editor/shared';
import { fileSystemService } from './fileSystem';
import { ROOT_DIR } from '../lib/constants';

function getServerBaseUrl(): string {
  const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
  const protocol = isHttps ? 'https:' : 'http:';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  const port = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SERVER_PORT || '3001';
  return `${protocol}//${hostname}:${port}`;
}

export class ClientGitService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = getServerBaseUrl();
  }

  private getUrl(endpoint: string): string {
    return `${this.baseUrl}/api/git${endpoint}`;
  }

  async getStatus(path?: string): Promise<GitState> {
    const url = new URL(this.getUrl('/status'));
    if (path) url.searchParams.set('path', path);

    const res = await fetch(url.toString());
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Failed to fetch status' }));
      throw new Error(err.error || `Status failed with HTTP ${res.status}`);
    }
    return res.json();
  }

  async init(path?: string, bare = false): Promise<{ success: boolean; path: string }> {
    const res = await fetch(this.getUrl('/init'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path, bare }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Init failed' }));
      throw new Error(err.error || `Init failed with HTTP ${res.status}`);
    }
    return res.json();
  }

  async add(files: string | string[] = '.', path?: string): Promise<{ success: boolean }> {
    const res = await fetch(this.getUrl('/add'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ files, path }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Stage failed' }));
      throw new Error(err.error || `Stage failed with HTTP ${res.status}`);
    }
    return res.json();
  }

  async reset(files?: string | string[], path?: string): Promise<{ success: boolean }> {
    const res = await fetch(this.getUrl('/reset'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ files, path }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Unstage failed' }));
      throw new Error(err.error || `Unstage failed with HTTP ${res.status}`);
    }
    return res.json();
  }

  async commit(
    message: string,
    author?: { name: string; email: string },
    path?: string
  ): Promise<{ success: boolean; hash: string; branch: string }> {
    const res = await fetch(this.getUrl('/commit'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, author, path }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Commit failed' }));
      throw new Error(err.error || `Commit failed with HTTP ${res.status}`);
    }
    return res.json();
  }

  async diff(options?: { staged?: boolean; file?: string; path?: string }): Promise<string> {
    const url = new URL(this.getUrl('/diff'));
    if (options?.path) url.searchParams.set('path', options.path);
    if (options?.staged) url.searchParams.set('staged', 'true');
    if (options?.file) url.searchParams.set('file', options.file);

    const res = await fetch(url.toString());
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Diff failed' }));
      throw new Error(err.error || `Diff failed with HTTP ${res.status}`);
    }
    const data = await res.json();
    return data.diff || '';
  }

  async show(file: string, revision = 'HEAD', path?: string): Promise<string> {
    const url = new URL(this.getUrl('/show'));
    url.searchParams.set('file', file);
    url.searchParams.set('revision', revision);
    if (path) url.searchParams.set('path', path);

    const res = await fetch(url.toString());
    if (!res.ok) {
      return '';
    }
    const data = await res.json();
    return data.content || '';
  }

  async log(maxCount = 50, path?: string): Promise<GitCommit[]> {
    const url = new URL(this.getUrl('/log'));
    url.searchParams.set('maxCount', String(maxCount));
    if (path) url.searchParams.set('path', path);

    const res = await fetch(url.toString());
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Log failed' }));
      throw new Error(err.error || `Log failed with HTTP ${res.status}`);
    }
    const data = await res.json();
    return data.logs || [];
  }

  async getBranches(path?: string): Promise<GitBranch[]> {
    const url = new URL(this.getUrl('/branches'));
    if (path) url.searchParams.set('path', path);

    const res = await fetch(url.toString());
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Get branches failed' }));
      throw new Error(err.error || `Get branches failed with HTTP ${res.status}`);
    }
    const data = await res.json();
    return data.branches || [];
  }

  async createBranch(
    name: string,
    startPoint?: string,
    path?: string
  ): Promise<{ success: boolean; branch: string }> {
    const res = await fetch(this.getUrl('/branch'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, startPoint, path }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Create branch failed' }));
      throw new Error(err.error || `Create branch failed with HTTP ${res.status}`);
    }
    return res.json();
  }

  async checkoutBranch(
    branch: string,
    create = false,
    path?: string
  ): Promise<{ success: boolean; branch: string }> {
    const res = await fetch(this.getUrl('/checkout'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ branch, create, path }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Checkout branch failed' }));
      throw new Error(err.error || `Checkout branch failed with HTTP ${res.status}`);
    }
    return res.json();
  }

  async deleteBranch(
    name: string,
    force = false,
    path?: string
  ): Promise<{ success: boolean }> {
    const res = await fetch(this.getUrl('/branch'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, action: 'delete', force, path }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Delete branch failed' }));
      throw new Error(err.error || `Delete branch failed with HTTP ${res.status}`);
    }
    return res.json();
  }

  async clone(
    url: string,
    targetPath: string,
    options?: { branch?: string; depth?: number }
  ): Promise<{ success: boolean; path: string }> {
    const res = await fetch(this.getUrl('/clone'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, path: targetPath, ...options }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Clone failed' }));
      throw new Error(err.error || `Clone failed with HTTP ${res.status}`);
    }
    return res.json();
  }

  async cloneToFS(
    url: string,
    options?: {
      dir?: string;
      branch?: string;
      depth?: number;
      corsProxy?: string;
      onProgress?: (progress: any) => void;
    }
  ): Promise<void> {
    const targetDir = options?.dir || ROOT_DIR;
    await fileSystemService.init();
    const [gitModule, httpModule] = await Promise.all([
      import('isomorphic-git'),
      import('isomorphic-git/http/web'),
    ]);
    const git = gitModule.default || gitModule;
    const http = httpModule.default || httpModule;

    await git.clone({
      fs: fileSystemService.getFS(),
      http,
      dir: targetDir,
      url,
      corsProxy: options?.corsProxy ?? 'https://cors.isomorphic-git.org',
      singleBranch: true,
      depth: options?.depth ?? 1,
      ref: options?.branch,
      onProgress: options?.onProgress,
    });
  }

  async push(
    remote = 'origin',
    branch?: string,
    path?: string
  ): Promise<{ success: boolean }> {
    const res = await fetch(this.getUrl('/push'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ remote, branch, path }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Push failed' }));
      throw new Error(err.error || `Push failed with HTTP ${res.status}`);
    }
    return res.json();
  }

  async pull(
    remote = 'origin',
    branch?: string,
    path?: string
  ): Promise<{ success: boolean }> {
    const res = await fetch(this.getUrl('/pull'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ remote, branch, path }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Pull failed' }));
      throw new Error(err.error || `Pull failed with HTTP ${res.status}`);
    }
    return res.json();
  }

  async fetchRemote(remote = 'origin', path?: string): Promise<{ success: boolean }> {
    const res = await fetch(this.getUrl('/fetch'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ remote, path }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Fetch failed' }));
      throw new Error(err.error || `Fetch failed with HTTP ${res.status}`);
    }
    return res.json();
  }

  async getRemotes(path?: string): Promise<GitRemote[]> {
    const url = new URL(this.getUrl('/remotes'));
    if (path) url.searchParams.set('path', path);

    const res = await fetch(url.toString());
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Get remotes failed' }));
      throw new Error(err.error || `Get remotes failed with HTTP ${res.status}`);
    }
    const data = await res.json();
    return data.remotes || [];
  }

  async addRemote(name: string, url: string, path?: string): Promise<{ success: boolean }> {
    const res = await fetch(this.getUrl('/remote'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, url, path, action: 'add' }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Add remote failed' }));
      throw new Error(err.error || `Add remote failed with HTTP ${res.status}`);
    }
    return res.json();
  }

  async removeRemote(name: string, path?: string): Promise<{ success: boolean }> {
    const res = await fetch(this.getUrl('/remote'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, path, action: 'remove' }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Remove remote failed' }));
      throw new Error(err.error || `Remove remote failed with HTTP ${res.status}`);
    }
    return res.json();
  }

  async blame(file: string, path?: string): Promise<GitBlameLine[]> {
    const url = new URL(this.getUrl('/blame'));
    url.searchParams.set('file', file);
    if (path) url.searchParams.set('path', path);

    const res = await fetch(url.toString());
    if (!res.ok) {
      return [];
    }
    const data = await res.json();
    return data.blame || [];
  }

  async createPullRequest(options: CreatePullRequestOptions): Promise<PullRequestResult> {
    const res = await fetch(this.getUrl('/pr'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Failed to create pull request' }));
      throw new Error(err.error || `PR failed with HTTP ${res.status}`);
    }
    return res.json();
  }
}

export const gitService = new ClientGitService();
