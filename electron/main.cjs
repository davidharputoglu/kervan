// Processus principal Electron pour Kervan (Windows / Linux).
// Charge l'application web compilée dans dist/ et l'affiche dans une fenêtre native.
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

const APP_ID = 'com.kervan.game';
app.setAppUserModelId(APP_ID);

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  let win = null;

  function createWindow() {
    win = new BrowserWindow({
      width: 1440,
      height: 900,
      minWidth: 1024,
      minHeight: 680,
      backgroundColor: '#06222c',
      show: false,
      title: 'Kervan',
      icon: path.join(__dirname, 'icon.png'),
      autoHideMenuBar: true,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        spellcheck: false,
      },
    });

    Menu.setApplicationMenu(null);

    win.once('ready-to-show', () => {
      win.show();
    });
    win.on('closed', () => {
      win = null;
    });

    // F11 : plein écran · F12 : outils de développement
    win.webContents.on('before-input-event', (event, input) => {
      if (input.type !== 'keyDown') return;
      if (input.key === 'F11') {
        win.setFullScreen(!win.isFullScreen());
        event.preventDefault();
      } else if (input.key === 'F12') {
        win.webContents.toggleDevTools();
        event.preventDefault();
      }
    });

    // Les liens externes s'ouvrent dans le navigateur du système.
    win.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https?:/i.test(url)) shell.openExternal(url);
      return { action: 'deny' };
    });
    win.webContents.on('will-navigate', (event, url) => {
      if (url !== win.webContents.getURL()) {
        event.preventDefault();
        if (/^https?:/i.test(url)) shell.openExternal(url);
      }
    });

    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  app.whenReady().then(() => {
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
