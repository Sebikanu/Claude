import { app, BrowserWindow, Menu, shell } from 'electron';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const _require = createRequire(import.meta.url);
const __filename_es = fileURLToPath(import.meta.url);
const __dirname_es = path.dirname(__filename_es);

const PORT = 3001;
let mainWindow: BrowserWindow | null = null;

function getServerPath(): string {
  if (app.isPackaged) {
    return path.join(
      process.resourcesPath,
      'app.asar.unpacked',
      'server-dist',
      'index.cjs'
    );
  }
  return path.join(__dirname_es, '..', 'server-dist', 'index.cjs');
}

function getDistPath(): string {
  if (app.isPackaged) {
    // dist/ lives inside app.asar; Electron patches fs to read asar files
    return path.join(app.getAppPath(), 'dist');
  }
  return path.join(__dirname_es, '..', 'dist');
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
    title: 'BetriebsPrüfer',
    show: false,
    backgroundColor: '#f0f2f5',
  });

  mainWindow.loadURL(`http://localhost:${PORT}`);

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    mainWindow?.focus();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Open external links in the default browser, not in Electron
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith('http://localhost:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  if (app.isPackaged) {
    Menu.setApplicationMenu(null);
  }
}

app.whenReady().then(() => {
  // Set environment variables BEFORE the server module loads the database
  process.env.USER_DATA_PATH = app.getPath('userData');
  process.env.DIST_PATH = getDistPath();
  process.env.PORT = String(PORT);
  process.env.NODE_ENV = app.isPackaged ? 'production' : 'development';

  // Synchronous CJS require — runs AFTER env vars are set above
  _require(getServerPath());

  // Give Express a moment to bind the port before opening the window
  setTimeout(createWindow, 500);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
