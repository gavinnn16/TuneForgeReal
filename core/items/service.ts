import fs from 'node:fs/promises';
import path from 'node:path';
import { safeName } from '../filesystem/safe-path.js';

export type ItemKind = 'extensions' | 'custom-apps' | 'snippets';

export class ItemService {
  private readonly directories: Record<ItemKind, string>;
  private readonly registryPath: string;
  constructor(root: string) {
    this.directories = {
      extensions: path.join(root, 'Extensions'),
      'custom-apps': path.join(root, 'CustomApps'),
      snippets: path.join(root, 'Snippets'),
    };
    this.registryPath = path.join(root, 'item-registry.json');
  }
  private async registry(): Promise<{ enabled: Record<string, boolean> }> {
    try { return JSON.parse(await fs.readFile(this.registryPath, 'utf8')) as { enabled: Record<string, boolean> }; }
    catch { return { enabled: {} }; }
  }
  async list(kind: ItemKind): Promise<string[]> {
    await fs.mkdir(this.directories[kind], { recursive: true });
    const entries = await fs.readdir(this.directories[kind], { withFileTypes: true });
    return entries.filter(entry => kind === 'custom-apps' ? entry.isDirectory() : entry.isFile()).map(entry => entry.name).sort();
  }
  async import(kind: ItemKind, selectedPath: string): Promise<string> {
    const sourceStat = await fs.lstat(selectedPath);
    if (sourceStat.isSymbolicLink()) throw new Error('Symbolic links cannot be imported.');
    const base = path.basename(selectedPath);
    const name = safeName(kind === 'custom-apps' ? base : path.parse(base).name);
    const destination = path.join(this.directories[kind], kind === 'custom-apps' ? name : `${name}${kind === 'extensions' ? '.js' : '.css'}`);
    if (kind !== 'custom-apps' && path.extname(selectedPath).toLowerCase() !== (kind === 'extensions' ? '.js' : '.css')) {
      throw new Error(`Choose a ${kind === 'extensions' ? '.js' : '.css'} file.`);
    }
    await fs.mkdir(this.directories[kind], { recursive: true });
    try { await fs.access(destination); throw new Error(`${name} is already imported. Remove it before importing a replacement.`); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
    if (kind === 'custom-apps') {
      if (!sourceStat.isDirectory()) throw new Error('Select a custom app folder.');
      const manifest = path.join(selectedPath, 'manifest.json');
      const raw = await fs.readFile(manifest, 'utf8').catch(() => null);
      if (!raw) throw new Error('Custom app folder is missing manifest.json.');
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (typeof parsed.name !== 'string' || typeof parsed.icon !== 'string') throw new Error('manifest.json must include string fields "name" and "icon".');
      await fs.cp(selectedPath, destination, { recursive: true, dereference: false, filter: async p => !(await fs.lstat(p)).isSymbolicLink() });
    } else {
      await fs.copyFile(selectedPath, destination);
    }
    return kind === 'custom-apps' ? name : path.basename(destination);
  }
  async toggle(kind: ItemKind, name: string, enabled: boolean): Promise<void> {
    const installed = await this.list(kind);
    if (!installed.includes(name)) throw new Error(`${name} is not installed.`);
    const reg = await this.registry();
    reg.enabled[`${kind}:${name}`] = enabled;
    await fs.writeFile(this.registryPath, JSON.stringify(reg, null, 2), 'utf8');
  }
  async remove(kind: ItemKind, name: string): Promise<void> {
    const target = path.resolve(this.directories[kind], name);
    if (!target.startsWith(`${path.resolve(this.directories[kind])}${path.sep}`)) throw new Error('Invalid managed item path.');
    await fs.rm(target, { recursive: true, force: true });
    const reg = await this.registry();
    delete reg.enabled[`${kind}:${name}`];
    await fs.writeFile(this.registryPath, JSON.stringify(reg, null, 2), 'utf8');
  }
}
