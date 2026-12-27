# MEME.MATE v1.0 MVP

> **Your desktop. Your memes. Your personal bully.**

Interactive Windows 10/11 desktop companion built with **Electron + React + TypeScript + SQLite (`sql.js`)**, where your own imported existing Indian meme images and GIFs become the floating desktop mascot.

## Features

- **Floating Meme Mascot**: Transparent, always-on-top, draggable desktop window supporting `PNG`, `JPG`, `WEBP`, and native animated `GIF` playback with optional sound effects, Hinglish caption bubbles, click interaction menu, pause, and hide controls.
- **Meme Manager & Library**: Local SQLite metadata + local filesystem storage across 8 categories (`Confused`, `Suspicious`, `Angry`, `Crying`, `Laughing`, `Celebration`, `College Life`, `Developer Life`). Import files with live preview, edit captions, assign triggers, search/filter, enable/disable, delete, and manually test reactions.
- **Reaction Engine**: Rule-based evaluation with priorities (Manual > Achievements > Repeated Errors > Distraction > Idle), 30-second minimum gap between automatic reactions, per-meme cooldowns, anti-repeat logic, full-screen suppression, Do Not Disturb, and Pause modes.
- **Privacy-First Windows Activity Detection**: Opt-in Level 2 foreground process & window title matching (VS Code, Visual Studio, Chrome, YouTube, Instagram, Spotify, plus custom rules). **No keystroke logging, no screenshots, no undisclosed monitoring.**
- **Hinglish AI Personality**: Works **100% offline** with an intensity-scaled Hinglish roast engine (1–5) and supports an **optional** OpenAI-compatible LLM API with OS-encrypted key storage (`safeStorage`) and explicit consent toggle before sharing active mode/app context.
- **System Tray Integration**: Quick access to Control Panel, Meme Manager, AI Chat, Show/Hide Mascot, Random Reaction, Pause, and Do Not Disturb.

## Installation & Development

```bash
# Install dependencies
npm install

# Typecheck
npm run typecheck

# Run unit tests (reaction engine, cooldowns, event detector)
npm test

# Start development app
npm run dev

# Build production bundle
npm run build

# Package Windows installer & portable exe (outputs to dist/)
npm run dist:win
```

## Importing Real Indian Memes

MEME.MATE does **not** bundle or generate fake mascot artwork. It ships with 8 metadata placeholder entries (`Aayein`, `Jethalal`, `Side Eye`, `Emotional Damage`, `Nana Patekar`, `Bollywood Laughter`, `Celebration`, `Suspicious Reaction`).

1. Open **Meme Manager**.
2. Click any placeholder card (or **Add Meme**).
3. Import your own existing or appropriately licensed `.png`, `.jpg`, `.webp`, or `.gif` file.
4. Optionally attach a sound effect (`.mp3`, `.wav`, `.ogg`, `.m4a`), source URL, and license note.
5. Click **Test** to preview it immediately on the floating desktop mascot!

## Project Structure

```text
meme/
├── assets/memes/                 # Local category folders & instructions
├── src/
│   ├── main/
│   │   ├── index.ts              # Electron entry, mememate:// protocol, IPC handlers
│   │   ├── windowManager.ts      # Control Panel + transparent Floating Mascot windows
│   │   ├── database.ts           # SQLite storage via sql.js (persisted to userData)
│   │   ├── windowsMonitor.ts     # Opt-in Win32 foreground window & fullscreen detector
│   │   ├── aiService.ts          # Offline Hinglish engine + optional LLM API client
│   │   ├── secretStore.ts        # OS-encrypted API key storage (safeStorage)
│   │   ├── paths.ts              # Safe path resolution & extension validation
│   │   └── tray.ts               # Windows system tray menu
│   ├── preload/
│   │   ├── index.ts              # Secure contextBridge API
│   │   └── index.d.ts            # Global window.memeMate typings
│   ├── shared/
│   │   └── types.ts              # Shared TypeScript types, defaults & IPC channels
│   └── renderer/
│       ├── index.html            # Main Control Panel entry
│       ├── mascot.html           # Transparent Floating Mascot entry
│       └── src/
│           ├── components/       # ControlPanel, FloatingMascot, MemeManager, MemeGallery,
│           │                     # MemeEditorModal, ActivityRulesPanel, ChatPanel, SettingsPanel
│           ├── engine/           # reactionEngine, eventDetector, cooldownManager + tests
│           ├── data/             # defaultMemes.json (8 placeholder metadata entries)
│           └── styles/           # Modern dark-theme CSS
├── electron.vite.config.ts
├── electron-builder.yml
└── package.json
```

## Security Model

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`.
- Strict Content Security Policy (CSP) allowing only local assets and the safe `mememate://` custom protocol.
- Path traversal checks on all local meme/sound reads and writes.
- Optional AI API keys encrypted with Electron `safeStorage` (Windows DPAPI).
- Activity monitoring is off by default and strictly opt-in.
- Zero automatic scraping of third-party sites.
