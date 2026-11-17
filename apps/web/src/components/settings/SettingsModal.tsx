import React, { useState } from 'react';
import {
  X,
  Type,
  Layout,
  Sliders,
  Palette,
  RotateCcw,
  Check,
} from 'lucide-react';
import { useUIStore } from '../../stores/uiStore';
import { useSettingsStore } from '../../stores/settingsStore';
import type { EditorSettings } from '@web-code-editor/shared';

export const SettingsModal: React.FC = () => {
  const { settingsOpen, setSettingsOpen } = useUIStore();
  const settings = useSettingsStore();

  const [activeTab, setActiveTab] = useState<'all' | 'editor' | 'font' | 'appearance'>('all');
  const [filterText, setFilterText] = useState('');

  if (!settingsOpen) return null;

  const handleUpdate = <K extends keyof EditorSettings>(
    key: K,
    val: EditorSettings[K]
  ) => {
    settings.updateSettings({ [key]: val });
  };

  const matchesFilter = (label: string, desc?: string) => {
    if (!filterText.trim()) return true;
    const query = filterText.toLowerCase();
    return (
      label.toLowerCase().includes(query) ||
      (desc ? desc.toLowerCase().includes(query) : false)
    );
  };

  const showEditor = activeTab === 'all' || activeTab === 'editor';
  const showFont = activeTab === 'all' || activeTab === 'font';
  const showAppearance = activeTab === 'all' || activeTab === 'appearance';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs select-none p-4"
      onClick={() => setSettingsOpen(false)}
    >
      <div
        className="w-[720px] max-w-[95vw] h-[600px] max-h-[90vh] bg-vscode-sidebar border border-vscode-border rounded-lg shadow-2xl flex flex-col overflow-hidden text-xs text-vscode-text"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-11 px-4 border-b border-vscode-border flex items-center justify-between bg-vscode-bg shrink-0">
          <div className="flex items-center gap-2">
            <Sliders size={16} className="text-vscode-accent" />
            <span className="font-semibold text-vscode-activeText text-sm">Settings</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => settings.resetSettings()}
              title="Reset all settings to default"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-vscode-activeText transition-colors"
            >
              <RotateCcw size={12} />
              <span>Reset</span>
            </button>
            <button
              onClick={() => setSettingsOpen(false)}
              className="p-1 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-vscode-activeText transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="p-3 border-b border-vscode-border bg-vscode-bg/50 flex items-center gap-2">
          <input
            type="text"
            placeholder="Search settings..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className="flex-1 bg-vscode-inputBg border border-vscode-border focus:border-vscode-focus rounded px-3 py-1.5 text-xs text-vscode-activeText outline-none placeholder:text-vscode-textMuted"
            autoFocus
          />

          <div className="flex items-center gap-1 bg-vscode-inputBg p-0.5 rounded border border-vscode-border shrink-0">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'editor', label: 'Editor' },
                { id: 'font', label: 'Font' },
                { id: 'appearance', label: 'Theme' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-2.5 py-1 rounded text-xs transition-colors ${
                  activeTab === t.id
                    ? 'bg-vscode-selected text-white font-medium'
                    : 'text-vscode-textMuted hover:text-vscode-text'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {showAppearance && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-vscode-activeText uppercase tracking-wider pb-1 border-b border-vscode-border/50">
                <Palette size={14} className="text-vscode-accent" />
                <span>Appearance & Theme</span>
              </div>

              {matchesFilter('Color Theme', 'Workbench and syntax color scheme') && (
                <div className="flex flex-col gap-2">
                  <div>
                    <div className="font-medium text-vscode-activeText">Color Theme</div>
                    <div className="text-vscode-textMuted text-[11px]">
                      Select the overall workbench and code editor color palette
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {[
                      { id: 'vs-dark', label: 'VS Code Dark' },
                      { id: 'vs-light', label: 'VS Code Light' },
                      { id: 'midnight', label: 'Midnight' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        onClick={() => handleUpdate('theme', t.id as any)}
                        className={`px-3 py-2 rounded border flex items-center justify-between text-left transition-colors ${
                          settings.theme === t.id
                            ? 'border-vscode-accent bg-vscode-accent/15 text-vscode-activeText'
                            : 'border-vscode-border hover:bg-vscode-hover text-vscode-text'
                        }`}
                      >
                        <span className="font-medium">{t.label}</span>
                        {settings.theme === t.id && (
                          <Check size={14} className="text-vscode-accent shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {showFont && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-vscode-activeText uppercase tracking-wider pb-1 border-b border-vscode-border/50">
                <Type size={14} className="text-vscode-accent" />
                <span>Font & Typography</span>
              </div>

              {matchesFilter('Editor: Font Size', 'Controls the font size in pixels') && (
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="font-medium text-vscode-activeText">Editor: Font Size</div>
                    <div className="text-vscode-textMuted text-[11px]">
                      Controls the editor typography font size in pixels (10px - 32px)
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <input
                      type="range"
                      min={10}
                      max={32}
                      step={1}
                      value={settings.fontSize}
                      onChange={(e) => handleUpdate('fontSize', Number(e.target.value))}
                      className="w-32 accent-vscode-accent cursor-pointer"
                    />
                    <input
                      type="number"
                      min={10}
                      max={32}
                      value={settings.fontSize}
                      onChange={(e) => handleUpdate('fontSize', Number(e.target.value))}
                      className="w-14 bg-vscode-inputBg border border-vscode-border rounded px-2 py-1 text-center text-xs text-vscode-activeText outline-none"
                    />
                  </div>
                </div>
              )}

              {matchesFilter('Editor: Font Family', 'Controls the editor font family') && (
                <div className="flex flex-col gap-1.5">
                  <div className="font-medium text-vscode-activeText">Editor: Font Family</div>
                  <div className="text-vscode-textMuted text-[11px]">
                    Controls the monospace font family used for code rendering
                  </div>
                  <input
                    type="text"
                    value={settings.fontFamily}
                    onChange={(e) => handleUpdate('fontFamily', e.target.value)}
                    className="w-full bg-vscode-inputBg border border-vscode-border focus:border-vscode-focus rounded px-3 py-1.5 text-xs text-vscode-activeText outline-none font-mono"
                  />
                </div>
              )}
            </div>
          )}

          {showEditor && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-vscode-activeText uppercase tracking-wider pb-1 border-b border-vscode-border/50">
                <Layout size={14} className="text-vscode-accent" />
                <span>Editor & Formatting</span>
              </div>

              {matchesFilter('Editor: Tab Size', 'Number of spaces per indentation tab') && (
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="font-medium text-vscode-activeText">Editor: Tab Size</div>
                    <div className="text-vscode-textMuted text-[11px]">
                      Number of spaces equivalent to one indentation level
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 bg-vscode-inputBg p-0.5 rounded border border-vscode-border">
                    {[2, 4, 8].map((size) => (
                      <button
                        key={size}
                        onClick={() => handleUpdate('tabSize', size)}
                        className={`px-3 py-1 rounded text-xs transition-colors ${
                          settings.tabSize === size
                            ? 'bg-vscode-selected text-white font-medium'
                            : 'text-vscode-textMuted hover:text-vscode-text'
                        }`}
                      >
                        {size} spaces
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchesFilter('Editor: Word Wrap', 'Controls line wrapping') && (
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="font-medium text-vscode-activeText">Editor: Word Wrap</div>
                    <div className="text-vscode-textMuted text-[11px]">
                      Wrap long lines to fit the editor viewport width
                    </div>
                  </div>

                  <select
                    value={settings.wordWrap}
                    onChange={(e) => handleUpdate('wordWrap', e.target.value as any)}
                    className="bg-vscode-inputBg border border-vscode-border rounded px-2.5 py-1 text-xs text-vscode-activeText outline-none cursor-pointer"
                  >
                    <option value="on">On (wrap at boundary)</option>
                    <option value="off">Off (horizontal scroll)</option>
                    <option value="wordWrapColumn">Word Wrap Column</option>
                    <option value="bounded">Bounded</option>
                  </select>
                </div>
              )}

              {matchesFilter('Editor: Minimap', 'Controls whether the minimap is shown') && (
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="font-medium text-vscode-activeText">Editor: Minimap</div>
                    <div className="text-vscode-textMuted text-[11px]">
                      Shows an overview minimap of code on the right hand side
                    </div>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={settings.minimap}
                      onChange={(e) => handleUpdate('minimap', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-vscode-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-vscode-accent"></div>
                  </label>
                </div>
              )}

              {matchesFilter('Editor: Line Numbers', 'Controls display of line numbers') && (
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="font-medium text-vscode-activeText">Editor: Line Numbers</div>
                    <div className="text-vscode-textMuted text-[11px]">
                      Controls the rendering style of line numbers in the gutter
                    </div>
                  </div>

                  <select
                    value={settings.lineNumbers}
                    onChange={(e) => handleUpdate('lineNumbers', e.target.value as any)}
                    className="bg-vscode-inputBg border border-vscode-border rounded px-2.5 py-1 text-xs text-vscode-activeText outline-none cursor-pointer"
                  >
                    <option value="on">On</option>
                    <option value="off">Off</option>
                    <option value="relative">Relative</option>
                    <option value="interval">Interval</option>
                  </select>
                </div>
              )}

              {matchesFilter('Editor: Format On Save', 'Format file whenever it is saved') && (
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="font-medium text-vscode-activeText">Editor: Format On Save</div>
                    <div className="text-vscode-textMuted text-[11px]">
                      Format a file automatically upon manual or auto-save
                    </div>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={settings.formatOnSave}
                      onChange={(e) => handleUpdate('formatOnSave', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-vscode-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-vscode-accent"></div>
                  </label>
                </div>
              )}

              {matchesFilter('AI: Inline Ghost Suggestions', 'Show AI inline code completions') && (
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="font-medium text-vscode-activeText">AI: Inline Ghost Suggestions</div>
                    <div className="text-vscode-textMuted text-[11px]">
                      Show gray italic code suggestions at cursor on idle (Tab to accept, Esc to dismiss)
                    </div>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={settings.inlineSuggestions ?? true}
                      onChange={(e) => handleUpdate('inlineSuggestions', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-vscode-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-vscode-accent"></div>
                  </label>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="h-8 px-4 border-t border-vscode-border bg-vscode-bg/80 flex items-center justify-between text-[11px] text-vscode-textMuted shrink-0">
          <span>Settings auto-saved to localStorage</span>
          <span className="font-mono">Press Esc to close</span>
        </div>
      </div>
    </div>
  );
};
