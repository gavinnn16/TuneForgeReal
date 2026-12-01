export type CompatibilityState = 'compatible' | 'partial' | 'unsupported' | 'unknown' | 'update-required';

export interface SpotifyInstallation {
  id: string;
  path: string;
  executable: string;
  version: string | null;
  type: 'standard' | 'store' | 'custom' | 'unknown';
  running: boolean;
  detectedAt: string;
  exists: boolean;
}

export interface BackupRecord {
  id: string;
  createdAt: string;
  spotifyPath: string;
  spotifyVersion: string | null;
  bytes: number;
  itemCount: number;
  verified: boolean;
  location: string;
}

export interface ThemeRecord {
  name: string;
  path: string;
  hasColorIni: boolean;
  hasUserCss: boolean;
  hasThemeJs: boolean;
  schemes: string[];
  active: boolean;
}

export interface LogRecord {
  id: string;
  time: string;
  level: 'info' | 'success' | 'warning' | 'error';
  component: string;
  message: string;
  details?: string;
}

export interface AppSnapshot {
  appVersion: string;
  dataDirectory: string;
  spotify: SpotifyInstallation[];
  activeSpotifyId: string | null;
  backups: BackupRecord[];
  themes: ThemeRecord[];
  activeTheme: string | null;
  extensionCount: number;
  customAppCount: number;
  snippetCount: number;
  compatibility: CompatibilityState;
  logs: LogRecord[];
}

export interface OperationResult<T = undefined> {
  ok: boolean;
  message: string;
  data?: T;
}

export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: 'theme' | 'extension' | 'custom-app' | 'snippet' | 'source';
  repository: string;
  url: string;
  source: 'spicetify-official' | 'community';
  stars?: number;
}

export interface TuneForgeBridge {
  getSnapshot(): Promise<AppSnapshot>;
  detectSpotify(): Promise<SpotifyInstallation[]>;
  setActiveSpotify(id: string): Promise<OperationResult>;
  createBackup(): Promise<OperationResult<BackupRecord>>;
  verifyBackup(id: string): Promise<OperationResult<BackupRecord>>;
  restoreBackup(id: string): Promise<OperationResult>;
  listThemes(): Promise<ThemeRecord[]>;
  importTheme(): Promise<OperationResult<ThemeRecord>>;
  createStarterTheme(): Promise<OperationResult<ThemeRecord>>;
  activateTheme(name: string, scheme?: string): Promise<OperationResult>;
  openDataDirectory(): Promise<void>;
  openSpotify(): Promise<OperationResult>;
  listMarketplace(): Promise<OperationResult<MarketplaceItem[]>>;
  refreshMarketplace(): Promise<OperationResult<MarketplaceItem[]>>;
  getConfig(): Promise<string>;
  saveConfig(contents: string): Promise<OperationResult>;
  getLogs(): Promise<LogRecord[]>;
  getInstalledItems(kind: 'extensions' | 'custom-apps' | 'snippets'): Promise<string[]>;
  importItem(kind: 'extensions' | 'custom-apps' | 'snippets'): Promise<OperationResult<string>>;
  toggleItem(kind: 'extensions' | 'custom-apps' | 'snippets', name: string, enabled: boolean): Promise<OperationResult>;
  removeItem(kind: 'extensions' | 'custom-apps' | 'snippets', name: string): Promise<OperationResult>;
  createProfile(name: string): Promise<OperationResult>;
}
