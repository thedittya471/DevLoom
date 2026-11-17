import { simpleGit, type SimpleGit } from 'simple-git';
import path from 'node:path';
import fs from 'node:fs/promises';
import type {
  GitState,
  GitFileStatus,
  GitFileStatusCode,
  GitCommit,
  GitBranch,
  GitRemote,
  GitBlameLine,
} from '@web-code-editor/shared';

function resolvePath(targetPath?: string): string {
  if (!targetPath) return process.cwd();
  return path.isAbsolute(targetPath) ? targetPath : path.resolve(process.cwd(), targetPath);
}

function mapStatusCode(indexCode: string, workTreeCode: string): GitFileStatusCode {
  const code = indexCode !== ' ' && indexCode !== '?' ? indexCode : workTreeCode;
  switch (code) {
    case 'M':
      return 'modified';
    case 'A':
      return 'added';
    case 'D':
      return 'deleted';
    case 'R':
      return 'renamed';
    case 'C':
      return 'copied';
    case '?':
      return 'untracked';
    case 'U':
      return 'conflict';
    default:
      return 'unmodified';
  }
}

export class GitService {
  private getClient(targetPath?: string): SimpleGit {
    const cwd = resolvePath(targetPath);
    return simpleGit({ baseDir: cwd, maxConcurrentProcesses: 4 });
  }

  async init(targetPath: string, bare = false): Promise<{ success: boolean; path: string }> {
    const fullPath = resolvePath(targetPath);
    await fs.mkdir(fullPath, { recursive: true });
    const git = this.getClient(fullPath);
    await git.init(bare);
    return { success: true, path: fullPath };
  }

  async status(targetPath?: string): Promise<GitState> {
    const git = this.getClient(targetPath);
    const isRepo = await git.checkIsRepo().catch(() => false);

    if (!isRepo) {
      return {
        initialized: false,
        branch: '',
        branches: [],
        remotes: [],
        status: [],
        log: [],
        isClean: true,
        ahead: 0,
        behind: 0,
        conflicts: [],
      };
    }

    const [statusSummary, branchSummary, remotesRaw] = await Promise.all([
      git.status(),
      git.branch().catch(() => ({ all: [], current: '', branches: {} })),
      git.getRemotes(true).catch(() => []),
    ]);

    const statusFiles: GitFileStatus[] = statusSummary.files.map((file) => {
      const statusCode = mapStatusCode(file.index, file.working_dir);
      const isStaged = file.index !== ' ' && file.index !== '?';
      return {
        path: file.path,
        status: statusCode,
        staged: isStaged,
      };
    });

    const branches: GitBranch[] = Object.values(branchSummary.branches).map((b) => ({
      name: b.name,
      current: b.current,
      commitHash: b.commit,
      remoteTrackingBranch: (b as any).label,
    }));

    const remotes: GitRemote[] = remotesRaw.map((r) => ({
      name: r.name,
      url: r.refs.fetch || r.refs.push || '',
      fetchUrl: r.refs.fetch,
      pushUrl: r.refs.push,
    }));

    let logs: GitCommit[] = [];
    try {
      const logSummary = await git.log({ maxCount: 20 });
      logs = logSummary.all.map((c) => ({
        hash: c.hash,
        shortHash: c.hash.slice(0, 7),
        message: c.message,
        author: {
          name: c.author_name,
          email: c.author_email,
        },
        timestamp: new Date(c.date).getTime(),
        parentHashes: [],
      }));
    } catch {
      // Empty repo has no commits yet
    }

    return {
      initialized: true,
      branch: statusSummary.current || branchSummary.current || 'main',
      branches,
      remotes,
      status: statusFiles,
      log: logs,
      isClean: statusSummary.isClean(),
      ahead: statusSummary.ahead || 0,
      behind: statusSummary.behind || 0,
      conflicts: statusSummary.conflicted.map((f, i) => ({
        filePath: f,
        currentHunk: '',
        incomingHunk: '',
        startLine: 1,
        endLine: 1,
        isResolved: false,
      })),
    };
  }

  async add(targetPath?: string, files: string | string[] = '.'): Promise<{ success: boolean }> {
    const git = this.getClient(targetPath);
    await git.add(files);
    return { success: true };
  }

  async reset(targetPath?: string, files?: string | string[]): Promise<{ success: boolean }> {
    const git = this.getClient(targetPath);
    try {
      if (!files || files === '.' || (Array.isArray(files) && files.length === 0)) {
        await git.reset(['--']);
      } else {
        const fileList = Array.isArray(files) ? files : [files];
        await git.reset(['--', ...fileList]);
      }
    } catch {
      try {
        if (files && files !== '.') {
          const fileList = Array.isArray(files) ? files : [files];
          await git.raw(['rm', '--cached', '-r', '--', ...fileList]);
        }
      } catch {
        // ignore fallback errors
      }
    }
    return { success: true };
  }

  async show(targetPath?: string, file?: string, revision = 'HEAD'): Promise<string> {
    const git = this.getClient(targetPath);
    if (!file) return '';
    try {
      if (revision === 'WORKTREE') {
        const fullPath = path.resolve(resolvePath(targetPath), file);
        return await fs.readFile(fullPath, 'utf-8');
      }
      const ref = revision.startsWith(':') ? `${revision}${file}` : `${revision}:${file}`;
      return await git.show([ref]);
    } catch {
      return '';
    }
  }

  async commit(
    targetPath?: string,
    message: string = '',
    author?: { name: string; email: string }
  ): Promise<{ success: boolean; hash: string; branch: string }> {
    const git = this.getClient(targetPath);
    const options: Record<string, string> = {};
    if (author?.name && author?.email) {
      options['--author'] = `"${author.name} <${author.email}>"`;
    }

    const result = await git.commit(message, undefined, options);
    return {
      success: true,
      hash: result.commit,
      branch: result.branch,
    };
  }

  async diff(targetPath?: string, options?: { staged?: boolean; file?: string }): Promise<string> {
    const git = this.getClient(targetPath);
    const args: string[] = [];
    if (options?.staged) args.push('--staged');
    if (options?.file) args.push(options.file);
    return git.diff(args);
  }

  async log(targetPath?: string, maxCount = 50): Promise<GitCommit[]> {
    const git = this.getClient(targetPath);
    try {
      const summary = await git.log({ maxCount });
      return summary.all.map((c) => ({
        hash: c.hash,
        shortHash: c.hash.slice(0, 7),
        message: c.message,
        author: {
          name: c.author_name,
          email: c.author_email,
        },
        timestamp: new Date(c.date).getTime(),
        parentHashes: [],
      }));
    } catch {
      return [];
    }
  }

  async getBranches(targetPath?: string): Promise<GitBranch[]> {
    const git = this.getClient(targetPath);
    const summary = await git.branch();
    return Object.values(summary.branches).map((b) => ({
      name: b.name,
      current: b.current,
      commitHash: b.commit,
    }));
  }

  async checkout(
    targetPath: string,
    branchName: string,
    create = false
  ): Promise<{ success: boolean; branch: string }> {
    const git = this.getClient(targetPath);
    if (create) {
      await git.checkoutLocalBranch(branchName);
    } else {
      await git.checkout(branchName);
    }
    return { success: true, branch: branchName };
  }

  async createBranch(
    targetPath: string,
    branchName: string,
    startPoint?: string
  ): Promise<{ success: boolean; branch: string }> {
    const git = this.getClient(targetPath);
    await git.branch([branchName, ...(startPoint ? [startPoint] : [])]);
    return { success: true, branch: branchName };
  }

  async deleteBranch(
    targetPath: string,
    branchName: string,
    force = false
  ): Promise<{ success: boolean }> {
    const git = this.getClient(targetPath);
    await git.deleteLocalBranch(branchName, force);
    return { success: true };
  }

  async merge(
    targetPath: string,
    fromBranch: string
  ): Promise<{ success: boolean; conflicts?: string[] }> {
    const git = this.getClient(targetPath);
    try {
      await git.merge([fromBranch]);
      return { success: true };
    } catch (err: any) {
      const status = await git.status();
      return {
        success: false,
        conflicts: status.conflicted,
      };
    }
  }

  async clone(
    repoUrl: string,
    targetPath: string,
    options?: { branch?: string; depth?: number }
  ): Promise<{ success: boolean; path: string }> {
    const fullPath = resolvePath(targetPath);
    const git = simpleGit();
    const args: string[] = [];
    if (options?.branch) args.push('--branch', options.branch);
    if (options?.depth) args.push('--depth', String(options.depth));

    await git.clone(repoUrl, fullPath, args);
    return { success: true, path: fullPath };
  }

  async push(
    targetPath: string,
    remote = 'origin',
    branch?: string
  ): Promise<{ success: boolean }> {
    const git = this.getClient(targetPath);
    if (branch) {
      await git.push(remote, branch);
    } else {
      await git.push(remote);
    }
    return { success: true };
  }

  async pull(
    targetPath: string,
    remote = 'origin',
    branch?: string
  ): Promise<{ success: boolean }> {
    const git = this.getClient(targetPath);
    if (branch) {
      await git.pull(remote, branch);
    } else {
      await git.pull(remote);
    }
    return { success: true };
  }

  async fetch(targetPath: string, remote = 'origin'): Promise<{ success: boolean }> {
    const git = this.getClient(targetPath);
    await git.fetch(remote);
    return { success: true };
  }

  async getRemotes(targetPath?: string): Promise<GitRemote[]> {
    const git = this.getClient(targetPath);
    const remotes = await git.getRemotes(true).catch(() => []);
    return remotes.map((r) => ({
      name: r.name,
      url: r.refs.fetch || r.refs.push || '',
      fetchUrl: r.refs.fetch,
      pushUrl: r.refs.push,
    }));
  }

  async addRemote(targetPath: string | undefined, name: string, url: string): Promise<{ success: boolean }> {
    const git = this.getClient(targetPath);
    await git.addRemote(name, url);
    return { success: true };
  }

  async removeRemote(targetPath: string | undefined, name: string): Promise<{ success: boolean }> {
    const git = this.getClient(targetPath);
    await git.removeRemote(name);
    return { success: true };
  }

  async blame(targetPath?: string, file?: string): Promise<GitBlameLine[]> {
    if (!file) return [];
    const git = this.getClient(targetPath);
    try {
      const output = await git.raw(['blame', '--line-porcelain', file]);
      return parsePorcelainBlame(output);
    } catch {
      return [];
    }
  }
}

export function parsePorcelainBlame(output: string): GitBlameLine[] {
  if (!output) return [];
  const lines = output.split('\n');
  const result: GitBlameLine[] = [];

  let currentHash = '';
  let currentFinalLine = 0;
  let currentAuthor = '';
  let currentEmail = '';
  let currentTime = 0;
  let currentSummary = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    if (/^[0-9a-f]{40}\s+\d+\s+\d+/.test(line)) {
      const parts = line.split(' ');
      currentHash = parts[0];
      currentFinalLine = parseInt(parts[2], 10);
    } else if (line.startsWith('author ')) {
      currentAuthor = line.slice(7).trim();
    } else if (line.startsWith('author-mail ')) {
      currentEmail = line.slice(12).replace(/[<>]/g, '').trim();
    } else if (line.startsWith('author-time ')) {
      currentTime = parseInt(line.slice(12).trim(), 10) * 1000;
    } else if (line.startsWith('summary ')) {
      currentSummary = line.slice(8).trim();
    } else if (line.startsWith('\t')) {
      const lineContent = line.slice(1);
      result.push({
        lineNumber: currentFinalLine,
        commitHash: currentHash,
        shortHash: currentHash.slice(0, 7),
        author: currentAuthor || 'Unknown',
        authorEmail: currentEmail,
        authorTime: currentTime,
        summary: currentSummary,
        lineContent,
      });
    }
  }

  return result;
}

export const gitService = new GitService();
