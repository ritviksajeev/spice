const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  // Window controls
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close:    () => ipcRenderer.send('window-close'),   // hides to tray
  hide:     () => ipcRenderer.send('window-hide'),
  show:     () => ipcRenderer.send('window-show'),
  quit:     () => ipcRenderer.send('quit-app'),

  // State persistence (electron-store-backed)
  getInitialState: () => ipcRenderer.invoke('get-initial-state'),
  saveState: (partial) => ipcRenderer.send('save-state', partial),
  onStateChanged: (cb) => {
    const handler = (_e, state) => cb(state);
    ipcRenderer.on('state-changed', handler);
    return () => ipcRenderer.removeListener('state-changed', handler);
  },

  // Display management
  getDisplays: () => ipcRenderer.invoke('get-displays'),
  setOverlayDisplay: (displayId) => ipcRenderer.send('set-overlay-display', displayId),

  // Overlay window control
  setOverlayEnabled: (enabled) => ipcRenderer.send('set-overlay-enabled', enabled),
  setOverlayLocked: (locked) => ipcRenderer.send('set-overlay-locked', locked),
  overlayShow: () => ipcRenderer.send('overlay-show'),
  overlayHide: () => ipcRenderer.send('overlay-hide'),

  // OS integration
  setLaunchOnStartup: (enabled) => ipcRenderer.send('set-launch-on-startup', enabled),
  openExternal: (url) => ipcRenderer.send('open-external', url),

  // Auth + preview window sizing
  loginComplete: () => ipcRenderer.send('login-complete'),
  enterPreviewFullscreen: () => ipcRenderer.send('enter-preview-fullscreen'),
  exitPreviewFullscreen:  () => ipcRenderer.send('exit-preview-fullscreen'),

  // Update check (manifest poll — manual + auto on launch)
  checkUpdates: () => ipcRenderer.invoke('check-updates'),

  // Optional global input hooks (off by default, opt-in via Settings).
  setInputHooksEnabled: (enabled) => ipcRenderer.send('set-input-hooks-enabled', enabled),
  onGlobalKey: (cb) => {
    const h = (_e, p) => cb(p);
    ipcRenderer.on('global-key', h);
    return () => ipcRenderer.removeListener('global-key', h);
  },
  onGlobalMouse: (cb) => {
    const h = (_e, p) => cb(p);
    ipcRenderer.on('global-mouse', h);
    return () => ipcRenderer.removeListener('global-mouse', h);
  },
  onGlobalScroll: (cb) => {
    const h = (_e, p) => cb(p);
    ipcRenderer.on('global-scroll', h);
    return () => ipcRenderer.removeListener('global-scroll', h);
  },

  platform: process.platform,
  isElectron: true,
});
