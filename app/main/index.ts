import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { TuneForgeEngine } from '../../core/engine.js';
import type { ItemKind } from '../../core/items/service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let mainWindow: BrowserWindow | null = null;
let engine: TuneForgeEngine;

function registerIpc(): void {
  ipcMain.handle('app:snapshot', () => engine.snapshot());
  ipcMain.handle('spotify:detect', () => engine.detect());
  ipcMain.handle('spotify:set-active', (_event, id: string) => engine.setActiveSpotify(id));
  ipcMain.handle('spotify:open', () => engine.openSpotify());
  ipcMain.handle('backups:create', () => engine.createBackup());
  ipcMain.handle('backups:verify', (_event, id: string) => engine.verifyBackup(id));
  ipcMain.handle('backups:restore', (_event, id: string) => engine.restoreBackup(id));
  ipcMain.handle('themes:list', () => engine.listThemes());
  ipcMain.handle('themes:create-starter', () => engine.createStarterTheme());
  ipcMain.handle('themes:activate', (_event, name: string, scheme?: string) => engine.activateTheme(name, scheme));
  ipcMain.handle('themes:import', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, { title: 'Import a Spotify theme folder', properties: ['openDirectory'] });
    if (result.canceled || !result.filePaths[0]) return { ok: false, message: 'Import cancelled.' };
    return engine.importTheme(result.filePaths[0]);
  });
  ipcMain.handle('app:open-data', () => engine.openDataDirectory());
  ipcMain.handle('marketplace:list', () => engine.marketplace());
  ipcMain.handle('config:get', () => engine.getConfig());
  ipcMain.handle('config:save', (_event, contents: string) => engine.saveConfig(contents));
  ipcMain.handle('logs:get', () => engine.getLogs());
  ipcMain.handle('items:list', (_event, kind: ItemKind) => engine.getInstalledItems(kind));
  ipcMain.handle('items:import', async (_event, kind: ItemKind) => {
    const filters = kind === 'extensions' ? [{ name: 'JavaScript extension', extensions: ['js'] }]
      : kind === 'snippets' ? [{ name: 'CSS snippet', extensions: ['css'] }]
        : [{ name: 'Custom app folder', extensions: [''] }];
    const result = await dialog.showOpenDialog(mainWindow!, {
      title: kind === 'extensions' ? 'Import extension' : kind === 'snippets' ? 'Import CSS snippet' : 'Import custom app folder',
      properties: kind === 'custom-apps' ? ['openDirectory'] : ['openFile'], filters: kind === 'custom-apps' ? undefined : filters,
    });
    if (result.canceled || !result.filePaths[0]) return { ok: false, message: 'Import cancelled.' };
    return engine.importItem(kind, result.filePaths[0]);
  });
  ipcMain.handle('items:toggle', (_event, kind: ItemKind, name: string, enabled: boolean) => engine.toggleItem(kind, name, enabled));
  ipcMain.handle('items:remove', (_event, kind: ItemKind, name: string) => engine.removeItem(kind, name));
  ipcMain.handle('profiles:create', (_event, name: string) => engine.createProfile(name));
  ipcMain.handle('external:open', async (_event, url: string) => {
    const parsed = new URL(url);
    if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error('Only web URLs can be opened.');
    await shell.openExternal(url);
  });
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 1120,
    minHeight: 720,
    backgroundColor: '#090a0c',
    title: 'TuneForge',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.resolve(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  if (process.env.ELECTRON_RENDERER_URL) {
    void mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void mainWindow.loadFile(path.resolve(__dirname, '../renderer/index.html'));
  }
  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(async () => {
  app.setAppUserModelId('dev.tuneforge.desktop');
  app.setName('TuneForge');
  engine = new TuneForgeEngine(app.getPath('appData'), app.getVersion(), (target) => shell.openPath(target));
  await engine.init();
  registerIpc();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('web-contents-created', (_event, contents) => {
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', (event, url) => {
    const devUrl = process.env.ELECTRON_RENDERER_URL;
    const packagedUrl = pathToFileURL(path.resolve(__dirname, '../renderer/index.html')).href;
    let sameDevOrigin = false;
    try { sameDevOrigin = Boolean(devUrl) && new URL(url).origin === new URL(devUrl!).origin; } catch { sameDevOrigin = false; }
    if (sameDevOrigin || url === packagedUrl) return;
    event.preventDefault();
  });
  contents.on('will-attach-webview', event => event.preventDefault());
});
