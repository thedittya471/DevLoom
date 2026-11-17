// ============================================================================
// File System Types
// ============================================================================

export type FSEntryType = 'file' | 'directory';

export interface FileStat {
  size: number;
  type: FSEntryType;
  mtimeMs: number;
  ctimeMs: number;
  ino?: number;
  mode?: number;
}

export interface FSNode {
  id: string;
  name: string;
  type: FSEntryType;
  path: string;
  parentId: string | null;
  children?: FSNode[];
  content?: string;
  language?: string;
  size?: number;
  lastModified?: number;
  isModified?: boolean;
  isExpanded?: boolean;
  isReadOnly?: boolean;
}

export interface FSOperationResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}

// ============================================================================
// Editor Types
// ============================================================================

export interface EditorPosition {
  lineNumber: number;
  column: number;
}

export interface EditorRange {
  startLineNumber: number;
  startColumn: number;
  endLineNumber: number;
  endColumn: number;
}

export interface EditorSelection extends EditorRange {
  selectionStartLineNumber?: number;
  selectionStartColumn?: number;
  positionLineNumber?: number;
  positionColumn?: number;
}

export interface EditorTab {
  id: string;
  fileId: string;
  path: string;
  name: string;
  language: string;
  content?: string;
  isModified: boolean;
  isPinned?: boolean;
  cursorPosition?: EditorPosition;
  scrollPosition?: { scrollTop: number; scrollLeft: number };
  viewState?: unknown;
}

export interface EditorSettings {
  fontSize: number;
  fontFamily: string;
  tabSize: number;
  insertSpaces: boolean;
  wordWrap: 'off' | 'on' | 'wordWrapColumn' | 'bounded';
  minimap: boolean;
  lineNumbers: 'on' | 'off' | 'relative' | 'interval';
  formatOnSave: boolean;
  theme: 'vs-dark' | 'vs-light' | 'midnight';
  inlineSuggestions?: boolean;
}

// ============================================================================
// Git & Version Control Types
// ============================================================================

export type GitFileStatusCode =
  | 'unmodified'
  | 'modified'
  | 'added'
  | 'deleted'
  | 'renamed'
  | 'copied'
  | 'untracked'
  | 'conflict';

export interface GitFileStatus {
  path: string;
  status: GitFileStatusCode;
  staged: boolean;
  oldPath?: string;
}

export interface GitAuthor {
  name: string;
  email: string;
  timestamp?: number;
}

export interface GitCommit {
  hash: string;
  shortHash: string;
  message: string;
  author: GitAuthor;
  timestamp: number;
  parentHashes: string[];
}

export interface GitBranch {
  name: string;
  current: boolean;
  commitHash?: string;
  remoteTrackingBranch?: string;
  ahead?: number;
  behind?: number;
}

export interface GitRemote {
  name: string;
  url: string;
  fetchUrl?: string;
  pushUrl?: string;
}

export interface GitDiffLine {
  type: 'add' | 'delete' | 'context';
  content: string;
  oldLineNumber?: number;
  newLineNumber?: number;
}

export interface GitDiffHunk {
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  header: string;
  lines: GitDiffLine[];
}

export interface GitDiffFile {
  oldPath?: string;
  newPath?: string;
  status: GitFileStatusCode;
  hunks: GitDiffHunk[];
  isBinary?: boolean;
}

export interface GitConflict {
  filePath: string;
  currentHunk: string;
  incomingHunk: string;
  baseHunk?: string;
  startLine: number;
  endLine: number;
  isResolved: boolean;
  resolvedContent?: string;
}

export interface GitBlameLine {
  lineNumber: number;
  commitHash: string;
  shortHash: string;
  author: string;
  authorEmail?: string;
  authorTime: number;
  summary: string;
  lineContent?: string;
}

export interface CreatePullRequestOptions {
  title: string;
  body: string;
  head: string;
  base: string;
  owner?: string;
  repo?: string;
  path?: string;
}

export interface PullRequestResult {
  id: number | string;
  number: number;
  title: string;
  body: string;
  htmlUrl: string;
  state: 'open' | 'closed';
  head: string;
  base: string;
  author: {
    username: string;
    avatarUrl?: string;
  };
  createdAt: string;
}

export interface GitState {
  initialized: boolean;
  branch: string;
  branches: GitBranch[];
  remotes: GitRemote[];
  status: GitFileStatus[];
  log: GitCommit[];
  isClean: boolean;
  ahead: number;
  behind: number;
  conflicts: GitConflict[];
}

// ============================================================================
// AI & Ghost Suggestions Types
// ============================================================================

export type AIProvider = 'ollama' | 'groq' | 'gemini' | 'openai';

export interface AIProviderStatus {
  id: AIProvider;
  name: string;
  available: boolean;
  model: string;
  isDefault?: boolean;
  error?: string;
}

export interface GhostSuggestion {
  id: string;
  requestId: string;
  text: string;
  range: EditorRange;
  provider: AIProvider;
  model: string;
  timestamp: number;
}

export type AIChatRole = 'system' | 'user' | 'assistant';

export interface AIChatCitation {
  title?: string;
  url: string;
  snippet?: string;
}

export interface AIChatMessage {
  id: string;
  role: AIChatRole;
  content: string;
  timestamp: number;
  provider?: AIProvider;
  model?: string;
  citations?: AIChatCitation[];
  codeBlocks?: Array<{ language: string; code: string }>;
}

export type AISlashCommand =
  | '/explain'
  | '/refactor'
  | '/fix'
  | '/test'
  | '/doc';

export interface AICompletionRequest {
  fileContent: string;
  filePath: string;
  language: string;
  cursorPosition: EditorPosition;
  recentEdits?: string[];
  openFilePaths?: string[];
  maxTokens?: number;
  temperature?: number;
}

export interface AIChatRequest {
  messages: Array<{ role: AIChatRole; content: string }>;
  provider?: AIProvider;
  context?: {
    currentFile?: {
      path: string;
      content: string;
      language?: string;
      selectedText?: string;
    };
    openFiles?: Array<{ path: string; content?: string }>;
  };
  temperature?: number;
  maxTokens?: number;
}

// ============================================================================
// Firecrawl & Web Scraping Types
// ============================================================================

export interface FirecrawlScrapeOptions {
  formats?: ('markdown' | 'html' | 'rawHtml' | 'links')[];
  onlyMainContent?: boolean;
  waitFor?: number;
  timeout?: number;
}

export interface FirecrawlDocument {
  id: string;
  url: string;
  markdown: string;
  title?: string;
  description?: string;
  crawledAt: number;
  tokenCount?: number;
}

export interface FirecrawlScrapeResult {
  success: boolean;
  document?: FirecrawlDocument;
  error?: string;
}

// ============================================================================
// Terminal & Execution Types
// ============================================================================

export interface TerminalSession {
  id: string;
  name: string;
  cwd: string;
  shell: string;
  createdAt: number;
  cols?: number;
  rows?: number;
}

export interface TerminalMessage {
  type: 'input' | 'output' | 'resize' | 'init' | 'error';
  sessionId: string;
  data?: string;
  cols?: number;
  rows?: number;
  error?: string;
}

// ============================================================================
// Project & User Types
// ============================================================================

export interface ProjectSettings {
  defaultLanguage?: string;
  editor?: Partial<EditorSettings>;
  env?: Record<string, string>;
}

export interface Project {
  id: string;
  name: string;
  rootPath: string;
  description?: string;
  createdAt: number;
  updatedAt: number;
  settings?: ProjectSettings;
}

export interface User {
  id: string;
  username: string;
  email?: string;
  avatarUrl?: string;
  githubId?: string;
  createdAt: number;
}
