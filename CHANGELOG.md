# Changelog

All notable changes to **Spice** are documented here.

## [0.1.3-alpha] — 2026-05-04

First public alpha. Windows x64 only.

### Added
- **Login screen** — small 380×520 launch window. Password gate (`alphatest1` for alpha). Window expands + recenters to manager dimensions on unlock.
- **Live overlay** — transparent, click-through, always-on-top window covering the selected display. Auto-spawns on launch if previously enabled.
- **Multi-monitor display picker** in Settings → LIVE OVERLAY.
- **System tray** — left-click to focus manager, right-click for Show Manager / Enable–Disable Overlay / Open Logs Folder / Quit.
- **Persistence** via `electron-store` — profiles, widgets (positions, opacity, scale, crosshair settings), accent color, display choice, manager window bounds, settings — all survive restart.
- **Crosshair manager** — six SVG presets (classic, dot, cross, circle, T, chevron), color picker, opacity / scale / gap / line length / thickness sliders, center-dot toggle with separate dot-size slider, **outline toggle** with thickness + color picker, **custom PNG/GIF upload** with override semantics.
- **Input visualizers** — WASD widget with custom-key assignment + extra-keys row; Mouse widget with M1/M2/M3/M4/M5 toggleable visibility. Both **gated on the new GAME INPUT MIRROR toggle** (off by default for anti-cheat safety).
- **Custom-image library** — multi-image upload, per-image opacity/scale/X/Y/visibility/pin controls, drag-resize handle in preview.
- **Profiles** — multiple named loadouts with avatar, bio, set-active / delete.
- **Preview mode** — fills the selected display so widget positioning is WYSIWYG with the live overlay.
- **Manager↔Overlay state sync** — manager edits push to the live overlay window in real time via IPC.
- **Single-instance lock** — second launch refocuses existing instance instead of duplicating.
- **Global hotkey** `Ctrl + Alt + Shift + Q` — emergency overlay toggle, works from anywhere.
- **Auto-update check** — polls `https://evzero.org/spice/latest.json` on launch; manual refresh + download link in Settings → ABOUT → UPDATES.
- **Diagnostic log** at `%APPDATA%\spice\spice.log`, openable from tray menu.
- **Launch on startup** toggle wired to `app.setLoginItemSettings`.
- **evzero.org link** in Settings → ABOUT (opens via `shell.openExternal`).
- **Custom Spice .ico** for the Windows app icon + taskbar + Alt+Tab.

### Anti-cheat policy
- **Default state:** zero global hooks, zero process injection, zero game memory access, zero synthetic input. Crosshair and image widgets render as a transparent always-on-top window — same OS surface as Steam / Discord overlays.
- **Opt-in:** GAME INPUT MIRROR enables `uiohook-napi` for the WASD/mouse visualizers. Compatible with EAC, BattlEye, FACEIT, ESEA. **Leave OFF for Vanguard (Valorant).**

### Known limitations
- Performance Mode toggle is label-only (renderer is V-synced).
- Login password is hardcoded — user-configurable in v0.2.
- No installer wizard yet — portable ZIP only.
- Windows x64 only; macOS / Linux not validated.
