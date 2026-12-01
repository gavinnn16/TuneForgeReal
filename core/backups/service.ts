import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import type { BackupRecord, SpotifyInstallation } from '../../shared/types.js';
import { isPathInside } from '../filesystem/safe-path.js';

const HASH_CHUNK_SIZE = 1024 * 1024;
async function digestFile(file: string): Promise<string> {
  const hash = crypto.createHash('sha256');
  const handle = await fs.open(file, 'r');
  try {
    const buffer = Buffer.alloc(HASH_CHUNK_SIZE);
    let position = 0;
    while (true) {
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, position);
      if (!bytesRead) break;
      hash.update(buffer.subarray(0, bytesRead));
      position += bytesRead;
    }
  } finally { await handle.close(); }
  return hash.digest('hex');
}

async function walk(directory: string): Promise<string[]> {
  const output: string[] = [];
  let entries;
  try { entries = await fs.readdir(directory, { withFileTypes: true }); } catch { return output; }
  for (const entry of entries) {
    const full = path.join(directory, entry.name);
    const info = await fs.lstat(full);
    if (info.isSymbolicLink()) throw new Error(`Backup refused symbolic link: ${full}`);
    if (info.isDirectory()) output.push(...await walk(full));
    else if (info.isFile()) output.push(full);
  }
  return output;
}

export class BackupService {
  constructor(private readonly backupRoot: string) {}

  async list(): Promise<BackupRecord[]> {
    await fs.mkdir(this.backupRoot, { recursive: true });
    const dirs = await fs.readdir(this.backupRoot, { withFileTypes: true });
    const records: BackupRecord[] = [];
    for (const dir of dirs.filter(item => item.isDirectory())) {
      try {
        const meta = JSON.parse(await fs.readFile(path.join(this.backupRoot, dir.name, 'backup.json'), 'utf8')) as BackupRecord;
        records.push({ ...meta, location: path.join(this.backupRoot, dir.name) });
      } catch { /* ignore incomplete directories */ }
    }
    return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async create(installation: SpotifyInstallation): Promise<BackupRecord> {
    if (!installation.exists) throw new Error('Spotify installation is not available.');
    const appsPath = path.join(installation.path, 'Apps');
    const stat = await fs.lstat(appsPath).catch(() => null);
    if (!stat?.isDirectory() || stat.isSymbolicLink()) throw new Error('The Spotify Apps directory was not found. No backup was created.');
    const id = `backup-${new Date().toISOString().replace(/[:.]/g, '-')}-${crypto.randomUUID().slice(0, 8)}`;
    const location = path.join(this.backupRoot, id);
    const staging = `${location}.staging`;
    await fs.mkdir(staging, { recursive: true });
    try {
      await fs.cp(appsPath, path.join(staging, 'Apps'), { recursive: true, errorOnExist: true, force: false, preserveTimestamps: true });
      const files = await walk(path.join(staging, 'Apps'));
      const manifest = [] as Array<{ path: string; sha256: string; bytes: number }>;
      let bytes = 0;
      for (const file of files) {
        const info = await fs.stat(file);
        const digest = await digestFile(file);
        bytes += info.size;
        manifest.push({ path: path.relative(staging, file), sha256: digest, bytes: info.size });
      }
      const record: BackupRecord = {
        id, createdAt: new Date().toISOString(), spotifyPath: installation.path,
        spotifyVersion: installation.version, bytes, itemCount: manifest.length,
        verified: true, location,
      };
      await fs.writeFile(path.join(staging, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
      await fs.writeFile(path.join(staging, 'backup.json'), JSON.stringify(record, null, 2), 'utf8');
      await fs.rename(staging, location);
      return record;
    } catch (error) {
      await fs.rm(staging, { recursive: true, force: true });
      throw error;
    }
  }

  async verify(id: string): Promise<BackupRecord> {
    const location = path.resolve(this.backupRoot, id);
    if (!isPathInside(this.backupRoot, location) || location === path.resolve(this.backupRoot)) throw new Error('Invalid backup identifier.');
    const record = JSON.parse(await fs.readFile(path.join(location, 'backup.json'), 'utf8')) as BackupRecord;
    const manifest = JSON.parse(await fs.readFile(path.join(location, 'manifest.json'), 'utf8')) as Array<{ path: string; sha256: string; bytes: number }>;
    for (const item of manifest) {
      const file = path.resolve(location, item.path);
      if (!isPathInside(location, file) || file === path.resolve(location)) throw new Error('Backup manifest contains an unsafe path.');
      const stat = await fs.stat(file);
      if (stat.size !== item.bytes || await digestFile(file) !== item.sha256) throw new Error(`Backup verification failed: ${item.path}`);
    }
    return { ...record, location, verified: true };
  }

  async restore(id: string, installation: SpotifyInstallation): Promise<void> {
    const record = await this.verify(id);
    if (path.resolve(record.spotifyPath).toLowerCase() !== path.resolve(installation.path).toLowerCase()) {
      throw new Error('This backup belongs to a different Spotify installation.');
    }
    const source = path.join(record.location, 'Apps');
    const destination = path.join(installation.path, 'Apps');
    const temp = `${destination}.tuneforge-restore`;
    const old = `${destination}.tuneforge-before-restore`;
    await fs.rm(temp, { recursive: true, force: true });
    await fs.cp(source, temp, { recursive: true, errorOnExist: true, force: false, preserveTimestamps: true });
    await fs.rm(old, { recursive: true, force: true });
    let movedOld = false;
    try {
      const destinationExists = await fs.access(destination).then(() => true).catch(() => false);
      if (destinationExists) {
        await fs.rename(destination, old);
        movedOld = true;
      }
      await fs.rename(temp, destination);
      await fs.rm(old, { recursive: true, force: true });
    } catch (error) {
      await fs.rm(destination, { recursive: true, force: true });
      if (movedOld) await fs.rename(old, destination).catch(() => undefined);
      await fs.rm(temp, { recursive: true, force: true });
      throw error;
    }
  }
}
