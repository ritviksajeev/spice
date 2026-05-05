const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage, globalShortcut, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const Store = require('electron-store');

/* ────────────── Diagnostic log ────────────── */

let logPath = null;
function log(...args) {
  if (!logPath) return;
  const line = `[${new Date().toISOString()}] ${args.map((a) => typeof a === 'string' ? a : JSON.stringify(a)).join(' ')}\n`;
  try { fs.appendFileSync(logPath, line); } catch {}
}
function initLogger() {
  try {
    logPath = path.join(app.getPath('userData'), 'spice.log');
    // Truncate at 256 KB so the log doesn't grow forever
    try {
      const st = fs.statSync(logPath);
      if (st.size > 256 * 1024) fs.writeFileSync(logPath, '');
    } catch {}
    log('=== Spice launched', app.getVersion(), 'electron', process.versions.electron, 'platform', process.platform, '===');
  } catch (err) {
    console.error('logger init failed', err);
  }
}

// CRITICAL — must be set before app is ready. Windows aggressively flags
// always-on-top transparent windows as "occluded" which both stops them
// rendering and silently breaks setIgnoreMouseEvents. Disabling this
// occlusion calculation is the standard fix for transparent overlays on
// Windows 10/11.
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
app.commandLine.appendSwitch('wm-window-animations-disabled');

const isDev = !app.isPackaged;

const store = new Store({
  defaults: {
    profiles: [{ id: 'p-default', name: 'DEFAULT', bio: 'My main gaming profile' }],
    activeProfileId: 'p-default',
    widgets: null,
    accentColor: '#A984FF',
    overlay: { enabled: false, displayId: null, locked: true },
    settings: { startup: false, editGrid: true, perfMode: false, inputHooksEnabled: false },
    managerBounds: null,
  },
});

let mainWindow = null;
let overlayWindow = null;
let tray = null;
let isQuitting = false;
let sessionUnlocked = false;
let prePreviewBounds = null;

const LOGIN_W = 380;
const LOGIN_H = 520;
const MANAGER_MIN_W = 760;
const MANAGER_MIN_H = 520;
const MANAGER_DEFAULT_W = 920;
const MANAGER_DEFAULT_H = 680;

function getRendererURL(hash = '') {
  if (isDev) return `http://localhost:5173/${hash ? '#' + hash : ''}`;
  return null;
}

function loadRenderer(win, hash = '') {
  if (isDev) {
    win.loadURL(getRendererURL(hash));
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'), hash ? { hash } : undefined);
  }
}

function createManagerWindow() {
  const saved = store.get('managerBounds');
  // Start small for the login screen. After successful unlock, the
  // 'login-complete' IPC resizes/centres the window to manager dimensions.
  const small = !sessionUnlocked;
  mainWindow = new BrowserWindow({
    width:  small ? LOGIN_W : (saved?.width  ?? MANAGER_DEFAULT_W),
    height: small ? LOGIN_H : (saved?.height ?? MANAGER_DEFAULT_H),
    x: small ? undefined : saved?.x,
    y: small ? undefined : saved?.y,
    minWidth:  small ? LOGIN_W : MANAGER_MIN_W,
    minHeight: small ? LOGIN_H : MANAGER_MIN_H,
    resizable: !small,
    maximizable: !small,
    center: small,
    frame: false,
    transparent: false,
    backgroundColor: '#050505',
    titleBarStyle: 'hidden',
    show: false,
    icon: path.join(__dirname, 'spice.ico'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());

  mainWindow.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      mainWindow.hide();
    } else {
      try { store.set('managerBounds', mainWindow.getBounds()); } catch {}
    }
  });

  mainWindow.on('closed', () => { mainWindow = null; });

  loadRenderer(mainWindow);
}

function pickDisplay(displayId) {
  const all = screen.getAllDisplays();
  if (displayId != null) {
    const found = all.find((d) => d.id === displayId);
    if (found) return found;
  }
  return screen.getPrimaryDisplay();
}

function applyOverlayClickThrough() {
  if (!overlayWindow || overlayWindow.isDestroyed()) return;
  const locked = store.get('overlay.locked') !== false;
  // Note: explicitly NOT passing { forward: true } — on some Windows builds
  // forward routes clicks to the renderer first, which can break click-
  // through. We don't need hover events on the overlay anyway.
  overlayWindow.setIgnoreMouseEvents(locked);
}

function createOverlayWindow() {
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.destroy();
  }
  overlayWindow = null;

  const overlayState = store.get('overlay');
  const display = pickDisplay(overlayState.displayId);
  const { x, y, width, height } = display.bounds;

  overlayWindow = new BrowserWindow({
    x, y, width, height,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: false,
    hasShadow: false,
    fullscreenable: false,
    minimizable: false,
    maximizable: false,
    closable: false,
    focusable: false,         // Critical for reliable click-through on Windows
    show: false,
    paintWhenInitiallyHidden: true,
    thickFrame: false,
    backgroundColor: '#00000000',
    icon: path.join(__dirname, 'spice.ico'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.cjs'),
      backgroundThrottling: false,
    },
  });

  // Apply once before show — covers the case where ready-to-show fires late
  overlayWindow.setIgnoreMouseEvents(true);

  overlayWindow.setAlwaysOnTop(true, 'screen-saver');
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  // Click-through must be re-applied at multiple lifecycle points on Windows
  // — calling it before the HWND is realized is a silent no-op.
  overlayWindow.once('ready-to-show', () => {
    applyOverlayClickThrough();
    overlayWindow.showInactive();
    // Hammer it after show — some Windows compositors reset the layered-
    // window flag when the window first appears.
    setTimeout(() => applyOverlayClickThrough(), 50);
    setTimeout(() => applyOverlayClickThrough(), 250);
    setTimeout(() => applyOverlayClickThrough(), 1000);
  });
  overlayWindow.webContents.on('did-finish-load', () => applyOverlayClickThrough());
  overlayWindow.on('show', () => applyOverlayClickThrough());

  overlayWindow.on('closed', () => { overlayWindow = null; });

  loadRenderer(overlayWindow, 'overlay');
}

function showOverlay() {
  // Live overlay is ALWAYS click-through. There is no edit mode for the live
  // overlay — toggling it off would trap every click on that monitor with
  // no way to reach the overlay's own controls (it has none, by design).
  // Edit positions in the in-window PREVIEW, or via X/Y inputs in panels.
  store.set('overlay.locked', true);
  if (!overlayWindow || overlayWindow.isDestroyed()) {
    createOverlayWindow();
  } else {
    overlayWindow.showInactive();
    applyOverlayClickThrough();
  }
  store.set('overlay.enabled', true);
  rebuildTrayMenu();
}

function hideOverlay() {
  if (overlayWindow && !overlayWindow.isDestroyed()) overlayWindow.hide();
  store.set('overlay.enabled', false);
  rebuildTrayMenu();
}

function toggleOverlay() {
  if (store.get('overlay.enabled')) hideOverlay();
  else showOverlay();
  broadcastState();
}

function toggleOverlayLocked() {
  // Intentionally a no-op — see comment in showOverlay. Kept for backwards
  // compatibility with the old keyboard shortcut. We surface a log line so
  // the behaviour change is discoverable.
  log('toggleOverlayLocked called — ignored (live overlay is always click-through)');
}

function broadcastState() {
  const state = store.store;
  for (const win of [mainWindow, overlayWindow]) {
    if (win && !win.isDestroyed()) {
      try { win.webContents.send('state-changed', state); } catch {}
    }
  }
}

function buildTrayMenu() {
  const enabled = store.get('overlay.enabled');
  return Menu.buildFromTemplate([
    {
      label: 'Show Manager',
      click: () => {
        if (!mainWindow) createManagerWindow();
        else { mainWindow.show(); mainWindow.focus(); }
      },
    },
    { type: 'separator' },
    {
      label: enabled ? 'Disable Overlay' : 'Enable Overlay',
      accelerator: 'Ctrl+Alt+Shift+Q',
      click: () => toggleOverlay(),
    },
    { type: 'separator' },
    {
      label: 'Open Logs Folder',
      click: () => { try { shell.openPath(app.getPath('userData')); } catch {} },
    },
    { type: 'separator' },
    {
      label: 'Quit Spice',
      click: () => {
        isQuitting = true;
        if (overlayWindow && !overlayWindow.isDestroyed()) overlayWindow.destroy();
        app.quit();
      },
    },
  ]);
}

function rebuildTrayMenu() {
  if (tray && !tray.isDestroyed()) tray.setContextMenu(buildTrayMenu());
}

function createTray() {
  const iconPath = path.join(__dirname, 'tray-icon.png');
  const icon = nativeImage.createFromPath(iconPath);
  tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon);
  tray.setToolTip('Spice — by EvZero');
  tray.setContextMenu(buildTrayMenu());
  tray.on('click', () => {
    if (!mainWindow) createManagerWindow();
    else if (mainWindow.isVisible()) mainWindow.focus();
    else mainWindow.show();
  });
}

function applyLoginItem(enabled) {
  if (process.platform !== 'win32' && process.platform !== 'darwin') return;
  try {
    app.setLoginItemSettings({ openAtLogin: !!enabled });
  } catch {}
}

function registerGlobalShortcuts() {
  // Always-available emergency disable — guarantees you can stop the overlay
  // even if click-through breaks.
  globalShortcut.register('Control+Alt+Shift+Q', () => toggleOverlay());
  globalShortcut.register('Control+Alt+Shift+E', () => {
    if (store.get('overlay.enabled')) toggleOverlayLocked();
  });
}

/* ────────────── Optional global input hooks (uiohook-napi) ────────────
 * Disabled by default. The user can opt in via Settings → "Game input
 * mirror". When enabled, Spice registers a low-level OS keyboard/mouse
 * hook (SetWindowsHookEx WH_KEYBOARD_LL on Windows) so the WASD/mouse
 * visualizers reflect real input even while a game has focus.
 *
 * IMPORTANT: low-level hooks are passive (they only OBSERVE input, they
 * never inject keystrokes or read game memory) but strict anti-cheats
 * like Vanguard (Valorant) flag the hook itself. The Settings toggle
 * carries an explicit warning. EAC / BattlEye games are normally fine.
 * --------------------------------------------------------------------- */

let hooksStarted = false;
let firstKeyLogged = false;
let uIOhookRef = null;

function startGlobalInputHooks() {
  if (hooksStarted) return;
  if (!store.get('settings.inputHooksEnabled')) {
    log('input hooks: disabled by user setting — not starting');
    return;
  }
  try {
    uIOhookRef = require('uiohook-napi').uIOhook;
    log('uiohook-napi require: OK');
  } catch (err) {
    log('uiohook-napi require FAILED:', err.message);
    return;
  }

  const send = (channel, payload) => {
    for (const win of [mainWindow, overlayWindow]) {
      if (win && !win.isDestroyed()) {
        try { win.webContents.send(channel, payload); } catch {}
      }
    }
  };

  const downKeys = new Set();
  const downButtons = new Set();

  try {
    uIOhookRef.on('keydown', (e) => {
      if (!firstKeyLogged) { firstKeyLogged = true; log('first keydown — code', e.rawcode, 'keycode', e.keycode); }
      if (downKeys.has(e.rawcode)) return;
      downKeys.add(e.rawcode);
      send('global-key', { type: 'down', code: e.rawcode, keycode: e.keycode });
    });
    uIOhookRef.on('keyup', (e) => {
      downKeys.delete(e.rawcode);
      send('global-key', { type: 'up', code: e.rawcode, keycode: e.keycode });
    });
    uIOhookRef.on('mousedown', (e) => {
      if (downButtons.has(e.button)) return;
      downButtons.add(e.button);
      send('global-mouse', { type: 'down', button: e.button });
    });
    uIOhookRef.on('mouseup', (e) => {
      downButtons.delete(e.button);
      send('global-mouse', { type: 'up', button: e.button });
    });
    uIOhookRef.on('wheel', (e) => send('global-scroll', { dir: e.rotation > 0 ? 'down' : 'up' }));
    uIOhookRef.start();
    hooksStarted = true;
    log('uiohook started — listening for system input');
  } catch (err) {
    log('uiohook start FAILED:', err.message);
  }
}

function stopGlobalInputHooks() {
  if (!hooksStarted || !uIOhookRef) return;
  try { uIOhookRef.stop(); uIOhookRef.removeAllListeners(); } catch {}
  hooksStarted = false;
  firstKeyLogged = false;
  log('uiohook stopped');
}

/* ────────────── IPC ────────────── */

ipcMain.on('window-minimize', () => mainWindow?.minimize());
ipcMain.on('window-maximize', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});
ipcMain.on('window-close', () => mainWindow?.hide());
ipcMain.on('window-hide', () => mainWindow?.hide());
ipcMain.on('window-show', () => { mainWindow?.show(); mainWindow?.focus(); });

ipcMain.on('login-complete', () => {
  sessionUnlocked = true;
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const saved = store.get('managerBounds');
  mainWindow.setMinimumSize(MANAGER_MIN_W, MANAGER_MIN_H);
  mainWindow.setResizable(true);
  mainWindow.setMaximizable(true);
  mainWindow.setSize(saved?.width ?? MANAGER_DEFAULT_W, saved?.height ?? MANAGER_DEFAULT_H);
  mainWindow.center();
});

ipcMain.on('enter-preview-fullscreen', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  prePreviewBounds = mainWindow.getBounds();
  const display = pickDisplay(store.get('overlay.displayId'));
  const { x, y, width, height } = display.bounds;
  mainWindow.setMinimumSize(320, 240);
  mainWindow.setBounds({ x, y, width, height });
});

ipcMain.on('exit-preview-fullscreen', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.setMinimumSize(MANAGER_MIN_W, MANAGER_MIN_H);
  if (prePreviewBounds) {
    mainWindow.setBounds(prePreviewBounds);
    prePreviewBounds = null;
  }
});

ipcMain.on('quit-app', () => {
  isQuitting = true;
  app.quit();
});

ipcMain.handle('get-initial-state', () => store.store);

ipcMain.on('save-state', (_e, partial) => {
  if (partial && typeof partial === 'object') {
    for (const key of Object.keys(partial)) {
      store.set(key, partial[key]);
    }
    broadcastState();
  }
});

ipcMain.handle('get-displays', () => {
  const primary = screen.getPrimaryDisplay();
  return screen.getAllDisplays().map((d, i) => ({
    id: d.id,
    label: d.label || `DISPLAY ${i + 1}`,
    bounds: d.bounds,
    isPrimary: d.id === primary.id,
    scaleFactor: d.scaleFactor,
  }));
});

ipcMain.on('set-overlay-display', (_e, displayId) => {
  store.set('overlay.displayId', displayId);
  if (store.get('overlay.enabled')) {
    createOverlayWindow();
  }
  broadcastState();
});

ipcMain.on('set-overlay-enabled', (_e, enabled) => {
  if (enabled) showOverlay(); else hideOverlay();
  broadcastState();
});

ipcMain.on('set-overlay-locked', (_e, locked) => {
  store.set('overlay.locked', !!locked);
  applyOverlayClickThrough();
  broadcastState();
});

ipcMain.on('overlay-show', () => showOverlay());
ipcMain.on('overlay-hide', () => hideOverlay());

ipcMain.on('set-launch-on-startup', (_e, enabled) => {
  store.set('settings.startup', !!enabled);
  applyLoginItem(!!enabled);
  broadcastState();
});

ipcMain.on('open-external', (_e, url) => {
  if (typeof url !== 'string') return;
  if (!/^https?:\/\//i.test(url)) return; // refuse non-http(s) links
  try { shell.openExternal(url); } catch {}
});

/* ────────────── Update check (Option B — manifest poll) ─────────────
 * Fetches a small JSON manifest from evzero.org and returns it to the
 * renderer for comparison + display. No automatic download or replace —
 * the user clicks a "Download" link that opens in their browser.
 *
 * Expected manifest shape (host this file at https://evzero.org/spice/latest.json):
 *   {
 *     "version":  "0.1.4",                    // numeric semver, no "-alpha" suffix
 *     "channel":  "alpha",                    // optional — alpha / beta / stable
 *     "url":      "https://evzero.org/spice/Spice-v0.1.4-alpha-win-x64.zip",
 *     "notes":    "Crosshair upload fixed.\nAdded T-shape preset.",
 *     "mandatory": false                      // optional — flag if upgrade required
 *   }
 * ----------------------------------------------------------------- */
const UPDATE_MANIFEST_URL = 'https://evzero.org/spice/latest.json';

ipcMain.handle('check-updates', async () => {
  try {
    const res = await fetch(UPDATE_MANIFEST_URL, { cache: 'no-store' });
    if (!res.ok) {
      log('check-updates: HTTP', res.status);
      return { ok: false, error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    log('check-updates: latest =', data.version);
    return {
      ok: true,
      currentVersion: app.getVersion(),
      latest: data,
    };
  } catch (err) {
    log('check-updates failed:', err.message);
    return { ok: false, error: err.message || 'network error' };
  }
});

ipcMain.on('set-input-hooks-enabled', (_e, enabled) => {
  store.set('settings.inputHooksEnabled', !!enabled);
  if (enabled) {
    startGlobalInputHooks();
  } else {
    stopGlobalInputHooks();
  }
  broadcastState();
});

/* ────────────── App lifecycle ────────────── */

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) createManagerWindow();
    else { mainWindow.show(); mainWindow.focus(); }
  });

  app.whenReady().then(() => {
    initLogger();
    // Safety reset every launch — live overlay always starts click-through.
    store.set('overlay.locked', true);

    createManagerWindow();
    createTray();
    registerGlobalShortcuts();
    startGlobalInputHooks();
    applyLoginItem(store.get('settings.startup'));

    // Honour persisted overlay-enabled state on launch (in click-through
    // mode by virtue of the safety reset above).
    if (store.get('overlay.enabled')) {
      showOverlay();
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createManagerWindow();
    });
  });

  app.on('window-all-closed', (e) => {
    e?.preventDefault?.();
  });

  app.on('before-quit', () => { isQuitting = true; stopGlobalInputHooks(); });
  app.on('will-quit', () => { try { globalShortcut.unregisterAll(); } catch {} });
}
