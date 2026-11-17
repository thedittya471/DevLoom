import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        vscode: {
          bg: '#1e1e1e',
          sidebar: '#252526',
          activitybar: '#333333',
          editor: '#1e1e1e',
          tabActive: '#1e1e1e',
          tabInactive: '#2d2d2d',
          tabHover: '#2b2b2b',
          border: '#3e3e42',
          text: '#cccccc',
          textMuted: '#858585',
          accent: '#007acc',
          accentHover: '#0062a3',
          hover: '#2a2d2e',
          selected: '#094771',
          statusbar: '#007acc',
          panel: '#181818',
        },
      },
    },
  },
  plugins: [],
};

export default config;
