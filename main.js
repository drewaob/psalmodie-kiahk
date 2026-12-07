const { app, BrowserWindow, screen, ipcMain } = require('electron');
const path = require('path');

let control = null;
const views = {};

function createControl() {
  control = new BrowserWindow({
    width: 1360, height: 860, minWidth: 1000, minHeight: 640,
    title: 'DCO - Live', backgroundColor: '#14171c', icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, backgroundThrottling: false },
  });
  control.setMenuBarVisibility(false);
  control.loadFile(path.join(__dirname, 'web', 'index.html'));
  control.on('closed', () => { control = null; app.quit(); });
}

ipcMain.handle('displays', () => {
  const primary = screen.getPrimaryDisplay().id;
  return screen.getAllDisplays().map((d, i) => ({
    id: d.id, primary: d.id === primary,
    label: `Écran ${i + 1} (${d.size.width}×${d.size.height})${d.id === primary ? ' – principal' : ''}`,
  }));
});

ipcMain.handle('openView', (_e, { m, display, fullscreen }) => {
  if (views[m] && !views[m].isDestroyed()) views[m].close();
  const d = screen.getAllDisplays().find(x => x.id === display) || screen.getPrimaryDisplay();
  const b = d.bounds;
  const w = new BrowserWindow({
    x: b.x + (fullscreen ? 0 : 60), y: b.y + (fullscreen ? 0 : 60),
    width: fullscreen ? b.width : 1280, height: fullscreen ? b.height : 720, useContentSize: true,
    frame: !fullscreen, fullscreen: !!fullscreen, autoHideMenuBar: true,
    backgroundColor: m === 'live' ? '#008c01' : '#000000',
    title: m === 'live' ? 'Psalmodie – LIVE sous-titres' : 'Psalmodie – Projecteur',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, backgroundThrottling: false },
  });
  w.setMenuBarVisibility(false);
  w.loadFile(path.join(__dirname, 'web', 'view.html'), { query: { m } });
  // F11 / Echap : plein écran
  w.webContents.on('before-input-event', (ev, input) => {
    if (input.type === 'keyDown' && input.key === 'Escape' && w.isFullScreen()) { w.setFullScreen(false); }
  });
  views[m] = w;
  w.on('closed', () => { delete views[m]; });
});

app.whenReady().then(createControl);
app.on('window-all-closed', () => app.quit());
