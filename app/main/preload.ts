import { contextBridge, ipcRenderer } from 'electron';
import type { TuneForgeBridge } from '../../shared/types.js';
import type { ItemKind } from '../../core/items/service.js';

const bridge: TuneForgeBridge = {
  getSnapshot: () => ipcRenderer.invoke('app:snapshot'),
  detectSpotify: () => ipcRenderer.invoke('spotify:detect'),
  setActiveSpotify: (id) => ipcRenderer.invoke('spotify:set-active', id),
  createBackup: () => ipcRenderer.invoke('backups:create'),
  verifyBackup: (id) => ipcRenderer.invoke('backups:verify', id),
  restoreBackup: (id) => ipcRenderer.invoke('backups:restore', id),
  listThemes: () => ipcRenderer.invoke('themes:list'),
  importTheme: () => ipcRenderer.invoke('themes:import'),
  createStarterTheme: () => ipcRenderer.invoke('themes:create-starter'),
  activateTheme: (name, scheme) => ipcRenderer.invoke('themes:activate', name, scheme),
  openDataDirectory: () => ipcRenderer.invoke('app:open-data'),
  openSpotify: () => ipcRenderer.invoke('spotify:open'),
  listMarketplace: () => ipcRenderer.invoke('marketplace:list'),
  refreshMarketplace: () => ipcRenderer.invoke('marketplace:list'),
  getConfig: () => ipcRenderer.invoke('config:get'),
  saveConfig: (contents) => ipcRenderer.invoke('config:save', contents),
  getLogs: () => ipcRenderer.invoke('logs:get'),
  getInstalledItems: (kind: ItemKind) => ipcRenderer.invoke('items:list', kind),
  importItem: (kind: ItemKind) => ipcRenderer.invoke('items:import', kind),
  toggleItem: (kind: ItemKind, name, enabled) => ipcRenderer.invoke('items:toggle', kind, name, enabled),
  removeItem: (kind: ItemKind, name) => ipcRenderer.invoke('items:remove', kind, name),
  createProfile: (name) => ipcRenderer.invoke('profiles:create', name),
};

contextBridge.exposeInMainWorld('tuneforge', bridge);
contextBridge.exposeInMainWorld('tuneforgeExternal', {
  open: (url: string) => ipcRenderer.invoke('external:open', url),
});
