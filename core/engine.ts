import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import type { AppSnapshot, LogRecord, OperationResult, SpotifyInstallation, ThemeRecord, BackupRecord, MarketplaceItem } from '../shared/types.js';
import { detectSpotifyInstallations } from './spotify/detect.js';
import { BackupService } from './backups/service.js';
import { ThemeService } from './themes/service.js';
import { ProfileService } from './profiles/service.js';
import { ItemService, type ItemKind } from './items/service.js';
import { getMarketplaceSources } from './marketplace/service.js';

export class TuneForgeEngine {
  readonly dataDirectory: string;
  readonly configPath: string;
  private readonly backupService: BackupService;
  private readonly themeService: ThemeService;
  private readonly profileService: ProfileService;
  private readonly itemService: ItemService;
  private installations: SpotifyInstallation[] = [];
  private activeSpotifyId: string | null = null;
  private logs: LogRecord[] = [];

  constructor(baseDirectory: string, private readonly appVersion: string, private readonly openPath: (target: string) => Promise<string> = async () => '') {
    this.dataDirectory = path.join(baseDirectory, 'TuneForge');
    this.configPath = path.join(this.dataDirectory, 'config-xpui.ini');
    this.backupService = new BackupService(path.join(this.dataDirectory, 'Backups'));
    this.themeService = new ThemeService(path.join(this.dataDirectory, 'Themes'), this.configPath);
    this.profileService = new ProfileService(path.join(this.dataDirectory, 'Profiles'));
    this.itemService = new ItemService(this.dataDirectory);
  }

  async init(): Promise<void> {
    await fs.mkdir(this.dataDirectory, { recursive: true });
    await this.themeService.init();
    await fs.mkdir(path.join(this.dataDirectory, 'Logs'), { recursive: true });
    this.log('success', 'Engine', 'TuneForge core initialized.');
    this.installations = await detectSpotifyInstallations();
    if (this.installations.length) this.activeSpotifyId = this.installations[0].id;
    this.log('info', 'Spotify detection', `${this.installations.length} Spotify installation(s) detected.`);
  }

  private log(level: LogRecord['level'], component: string, message: string, details?: string): void {
    const record: LogRecord = { id: crypto.randomUUID(), time: new Date().toISOString(), level, component, message, details };
    this.logs.unshift(record);
    this.logs = this.logs.slice(0, 500);
    void fs.appendFile(path.join(this.dataDirectory, 'Logs', 'tuneforge.log'), `${JSON.stringify(record)}\n`).catch(() => undefined);
  }

  private activeInstallation(): SpotifyInstallation | null {
    return this.installations.find(item => item.id === this.activeSpotifyId) ?? this.installations[0] ?? null;
  }

  async snapshot(): Promise<AppSnapshot> {
    const [backups, themes, extensions, apps, snippets, config] = await Promise.all([
      this.backupService.list(), this.themeService.list(), this.itemService.list('extensions'),
      this.itemService.list('custom-apps'), this.itemService.list('snippets'), fs.readFile(this.configPath, 'utf8'),
    ]);
    const activeTheme = /^current_theme\s*=\s*(.+)$/m.exec(config)?.[1]?.trim() || null;
    return {
      appVersion: this.appVersion, dataDirectory: this.dataDirectory, spotify: this.installations,
      activeSpotifyId: this.activeSpotifyId, backups, themes, activeTheme,
      extensionCount: extensions.length, customAppCount: apps.length, snippetCount: snippets.length,
      compatibility: 'unknown', logs: this.logs.slice(0, 80),
    };
  }

  async detect(): Promise<SpotifyInstallation[]> {
    this.installations = await detectSpotifyInstallations();
    if (!this.installations.some(item => item.id === this.activeSpotifyId)) this.activeSpotifyId = this.installations[0]?.id ?? null;
    this.log('info', 'Spotify detection', `Detection complete: ${this.installations.length} installation(s).`);
    return this.installations;
  }

  setActiveSpotify(id: string): OperationResult {
    if (!this.installations.some(item => item.id === id)) return { ok: false, message: 'That Spotify installation is no longer available.' };
    this.activeSpotifyId = id;
    this.log('success', 'Spotify', 'Active Spotify installation changed.');
    return { ok: true, message: 'Active Spotify installation updated.' };
  }

  async createBackup(): Promise<OperationResult<BackupRecord>> {
    const installation = this.activeInstallation();
    if (!installation) return { ok: false, message: 'No Spotify installation detected.' };
    try {
      const backup = await this.backupService.create(installation);
      this.log('success', 'Backups', `Created and verified backup ${backup.id}.`);
      return { ok: true, message: 'Backup created and verified.', data: backup };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.log('error', 'Backups', 'Backup creation failed.', message);
      return { ok: false, message };
    }
  }
  async verifyBackup(id: string): Promise<OperationResult<BackupRecord>> {
    try { const record = await this.backupService.verify(id); this.log('success', 'Backups', `${id} verified.`); return { ok: true, message: 'Backup integrity verified.', data: record }; }
    catch (error) { const message = error instanceof Error ? error.message : String(error); this.log('error', 'Backups', `Verification failed for ${id}.`, message); return { ok: false, message }; }
  }
  async restoreBackup(id: string): Promise<OperationResult> {
    const installation = this.activeInstallation();
    if (!installation) return { ok: false, message: 'No Spotify installation detected.' };
    if (installation.running) return { ok: false, message: 'Close Spotify completely before restoring its files.' };
    try { await this.backupService.restore(id, installation); this.log('success', 'Restore', `Restored ${id} to ${installation.path}.`); return { ok: true, message: 'Spotify Apps directory restored from the verified backup.' }; }
    catch (error) { const message = error instanceof Error ? error.message : String(error); this.log('error', 'Restore', 'Restore failed.', message); return { ok: false, message }; }
  }

  async listThemes(): Promise<ThemeRecord[]> { return this.themeService.list(); }
  async createStarterTheme(): Promise<OperationResult<ThemeRecord>> {
    try { const theme = await this.themeService.createStarter(); this.log('success', 'Themes', 'Created Carbon starter theme.'); return { ok: true, message: 'Carbon starter theme created.', data: theme }; }
    catch (error) { return { ok: false, message: error instanceof Error ? error.message : String(error) }; }
  }
  async importTheme(source: string): Promise<OperationResult<ThemeRecord>> {
    try { const theme = await this.themeService.importFolder(source); this.log('success', 'Themes', `Imported theme ${theme.name}.`); return { ok: true, message: `Imported ${theme.name}.`, data: theme }; }
    catch (error) { return { ok: false, message: error instanceof Error ? error.message : String(error) }; }
  }
  async activateTheme(name: string, scheme?: string): Promise<OperationResult> {
    try { await this.themeService.activate(name, scheme); this.log('success', 'Themes', `Selected ${name}${scheme ? ` / ${scheme}` : ''}.`); return { ok: true, message: 'Theme selection saved in TuneForge configuration. Spotify injection is not enabled in this build.' }; }
    catch (error) { return { ok: false, message: error instanceof Error ? error.message : String(error) }; }
  }

  async openDataDirectory(): Promise<void> { await this.openPath(this.dataDirectory); }
  async openSpotify(): Promise<OperationResult> {
    const installation = this.activeInstallation();
    if (!installation) return { ok: false, message: 'No Spotify installation detected.' };
    const error = await this.openPath(installation.executable);
    if (error) return { ok: false, message: `Could not launch Spotify: ${error}` };
    return { ok: true, message: 'Spotify launch requested.' };
  }
  async marketplace(): Promise<OperationResult<MarketplaceItem[]>> {
    try { return { ok: true, message: 'Showing verified upstream project sources. Individual package ingestion is not yet enabled.', data: await getMarketplaceSources() }; }
    catch (error) { return { ok: false, message: error instanceof Error ? error.message : String(error) }; }
  }
  async getConfig(): Promise<string> { return fs.readFile(this.configPath, 'utf8'); }
  async saveConfig(contents: string): Promise<OperationResult> {
    if (contents.length > 256_000) return { ok: false, message: 'Configuration file is too large.' };
    if (!/^\s*\[[^\]]+\]/m.test(contents)) return { ok: false, message: 'Configuration must contain at least one INI section.' };
    const temp = `${this.configPath}.tmp`;
    try { await fs.writeFile(temp, contents, 'utf8'); await fs.rename(temp, this.configPath); this.log('success', 'Configuration', 'Saved TuneForge INI configuration.'); return { ok: true, message: 'Configuration saved.' }; }
    catch (error) { await fs.rm(temp, { force: true }); return { ok: false, message: error instanceof Error ? error.message : String(error) }; }
  }
  async getLogs(): Promise<LogRecord[]> { return this.logs.slice(0, 300); }
  async getInstalledItems(kind: ItemKind): Promise<string[]> { return this.itemService.list(kind); }
  async importItem(kind: ItemKind, source: string): Promise<OperationResult<string>> {
    try { const name = await this.itemService.import(kind, source); this.log('success', kind, `Imported ${name}.`); return { ok: true, message: `Imported ${name}.`, data: name }; }
    catch (error) { const message = error instanceof Error ? error.message : String(error); this.log('error', kind, 'Import failed.', message); return { ok: false, message }; }
  }
  async toggleItem(kind: ItemKind, name: string, enabled: boolean): Promise<OperationResult> {
    try { await this.itemService.toggle(kind, name, enabled); this.log('success', kind, `${enabled ? 'Enabled' : 'Disabled'} ${name} in TuneForge's local registry.`); return { ok: true, message: `${name} ${enabled ? 'enabled' : 'disabled'} in TuneForge. It will not load inside Spotify until the compatible injection adapter is implemented.` }; }
    catch (error) { return { ok: false, message: error instanceof Error ? error.message : String(error) }; }
  }
  async removeItem(kind: ItemKind, name: string): Promise<OperationResult> {
    try { await this.itemService.remove(kind, name); this.log('success', kind, `Removed ${name}.`); return { ok: true, message: `${name} removed.` }; }
    catch (error) { return { ok: false, message: error instanceof Error ? error.message : String(error) }; }
  }
  async createProfile(name: string): Promise<OperationResult> {
    try { await this.profileService.create(name); this.log('success', 'Profiles', `Created profile ${name}.`); return { ok: true, message: `Profile ${name} created.` }; }
    catch (error) { return { ok: false, message: error instanceof Error ? error.message : String(error) }; }
  }
}
