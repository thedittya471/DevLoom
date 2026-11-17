import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        vscode: {
          bg: 'rgb(var(--vscode-bg) / <alpha-value>)',
          sidebar: 'rgb(var(--vscode-sidebar) / <alpha-value>)',
          activitybar: 'rgb(var(--vscode-activitybar) / <alpha-value>)',
          editor: 'rgb(var(--vscode-editor) / <alpha-value>)',
          tabActive: 'rgb(var(--vscode-tabActive) / <alpha-value>)',
          tabInactive: 'rgb(var(--vscode-tabInactive) / <alpha-value>)',
          tabHover: 'rgb(var(--vscode-tabHover) / <alpha-value>)',
          border: 'rgb(var(--vscode-border) / <alpha-value>)',
          text: 'rgb(var(--vscode-text) / <alpha-value>)',
          textMuted: 'rgb(var(--vscode-textMuted) / <alpha-value>)',
          accent: 'rgb(var(--vscode-accent) / <alpha-value>)',
          accentHover: 'rgb(var(--vscode-accentHover) / <alpha-value>)',
          hover: 'rgb(var(--vscode-hover) / <alpha-value>)',
          selected: 'rgb(var(--vscode-selected) / <alpha-value>)',
          statusbar: 'rgb(var(--vscode-statusbar) / <alpha-value>)',
          panel: 'rgb(var(--vscode-panel) / <alpha-value>)',
          focus: 'rgb(var(--vscode-focus) / <alpha-value>)',
          badge: 'rgb(var(--vscode-badge) / <alpha-value>)',
          activeText: 'rgb(var(--vscode-activeText) / <alpha-value>)',
          inputBg: 'rgb(var(--vscode-inputBg) / <alpha-value>)',
          menuBg: 'rgb(var(--vscode-menuBg) / <alpha-value>)',
          menuBorder: 'rgb(var(--vscode-menuBorder) / <alpha-value>)',
        },
      },
    },
  },
  plugins: [],
};

export default config;
