# Spice

> A hardware-level desktop overlay for gamers. Floats crosshairs, custom images, and input visualizers over any active game on any monitor.
> Built by **[EvZero](https://evzero.org)** — cyber-brutalist UI, anti-cheat-conscious by default.

[![Status](https://img.shields.io/badge/status-alpha-A984FF?style=for-the-badge)](https://evzero.org)
[![Platform](https://img.shields.io/badge/platform-Windows%20x64-A984FF?style=for-the-badge)](https://evzero.org)
[![Version](https://img.shields.io/badge/version-0.1.3--alpha-A984FF?style=for-the-badge)](https://github.com/ritviksajeev/spice/releases)

---

## Download

Grab the latest release from the [Releases page](https://github.com/ritviksajeev/spice/releases) →
**`Spice-v0.1.3-alpha-win-x64.zip`** (~115 MB)

1. Extract the folder anywhere
2. Double-click `Spice.exe`
3. Login password (alpha): `alphatest1`

The full tester guide ships inside the ZIP as `README.txt`.

---

## What it does

- **Crosshair overlay** — preset shapes (classic, dot, cross, circle, T, chevron) with full color + opacity + outline control, or upload your own PNG/GIF
- **Custom image overlays** — drop logos, GIFs, anything; resize and reposition per pixel
- **Input visualizers** — real-time WASD + mouse-button widgets (opt-in; uses a global Windows hook)
- **Multi-monitor aware** — pick which display the overlay covers
- **Profiles** — save and switch between full configurations
- **System tray-resident** — closing the manager hides to tray; the overlay keeps running

## What it does NOT do

Anti-cheat-conscious by design:

- ✗ No process injection
- ✗ No game memory reads
- ✗ No synthetic keystrokes / mouse events
- ✗ No network calls (except the version-check ping to evzero.org)

The crosshair / image widgets are 100 % passive transparent rendering. The input visualizers (off by default) use the same low-level OS hook Discord and OBS use — fine for EAC / BattlEye / FACEIT, but **leave it off for Vanguard (Valorant)**.

---

## Screenshots

> _(coming — drop screenshots here)_

---

## Build from source

Requires **Node.js 20+** and **Windows 10/11** (other platforms not validated yet).

```powershell
git clone https://github.com/ritviksajeev/spice.git
cd spice
npm install
npm run dev          # Vite dev server (browser only, no Electron features)
npm run electron:dev # Vite + Electron together with HMR
```

To produce a distributable:

```powershell
npm run build
npx electron-packager . Spice --platform=win32 --arch=x64 --out=release `
  --overwrite --prune=true --icon=electron/spice.ico `
  --asar.unpack="**/*.node" `
  --app-version=0.1.3 --build-version=0.1.3 `
  --win32metadata.CompanyName="EvZero" `
  --win32metadata.FileDescription="Spice — desktop overlay" `
  --win32metadata.ProductName="Spice"
```

Output lands in `release/Spice-win32-x64/`.

---

## Architecture

```
src/
├── app/App.tsx          ← entire React UI (single source of truth)
├── main.tsx             ← React bootstrap
└── styles/              ← Tailwind + globals + theme tokens

electron/
├── main.cjs             ← Electron main process (windows, tray, IPC, hooks, updater)
├── preload.cjs          ← contextBridge — the only renderer ↔ main surface
├── tray-icon.png        ← 32×32 white tray icon
└── spice.ico            ← multi-res Windows .ico
```

- **Two `BrowserWindow` instances:** the manager (frameless, with login + UI) and the overlay (transparent, click-through, always-on-top, focusable: false).
- **State sync** between windows via `electron-store` + a `state-changed` IPC broadcast — manager edits, overlay updates live.
- **Persistence** in `%APPDATA%\spice\config.json`.
- **Optional input hooks** via `uiohook-napi` (off by default, opt-in via Settings).
- **Auto-update** polls `https://evzero.org/spice/latest.json` on launch (manual refresh in Settings → ABOUT).

Released release-runbook is in [`UPDATES.md`](./UPDATES.md).

---

## Tech

| | |
|---|---|
| Shell | [Electron 33](https://www.electronjs.org/) |
| UI | [React 18](https://react.dev/) + [Vite 6](https://vitejs.dev/) |
| Styles | [Tailwind CSS 4](https://tailwindcss.com/) (utilities only — components are inline-styled) |
| Icons | [lucide-react](https://lucide.dev/) |
| Persistence | [electron-store v8](https://github.com/sindresorhus/electron-store) |
| Input hooks (optional) | [uiohook-napi](https://github.com/SnosMe/uiohook-napi) |
| Packaging | [@electron/packager](https://github.com/electron/packager) |

Total runtime dependencies: **5**. The bundle is 220 KB JS / 12 KB CSS.

---

## License

MIT — see [LICENSE](./LICENSE).

---

## Author

**EvZero** — cybersecurity student building a portfolio · [evzero.org](https://evzero.org)

If Spice helps you, a star on the repo means a lot.
