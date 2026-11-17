# WebCodeEditor

Browser-based IDE with Monaco editor core, file tree, terminal, Git/GitHub workflows, AI ghost suggestions, and Firecrawl integration.

## Monorepo Architecture

- `apps/web`: Vite + React + Monaco Editor frontend
- `apps/server`: Node.js + Express + WebSocket backend
- `packages/shared`: Shared types and utility functions

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment:
   ```bash
   cp .env.example .env
   ```

3. Run development servers:
   ```bash
   npm run dev
   ```
