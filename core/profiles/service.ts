import fs from 'node:fs/promises';
import path from 'node:path';
import { safeName } from '../filesystem/safe-path.js';

export interface ProfileRecord {
  name: string;
  createdAt: string;
  theme: string | null;
  colorScheme: string | null;
  extensions: string[];
  customApps: string[];
  snippets: string[];
}

export class ProfileService {
  constructor(private readonly root: string) {}
  async list(): Promise<ProfileRecord[]> {
    await fs.mkdir(this.root, { recursive: true });
    const entries = await fs.readdir(this.root, { withFileTypes: true });
    const profiles: ProfileRecord[] = [];
    for (const entry of entries.filter(item => item.isFile() && item.name.endsWith('.json'))) {
      try { profiles.push(JSON.parse(await fs.readFile(path.join(this.root, entry.name), 'utf8')) as ProfileRecord); } catch { /* leave corrupt profile visible to logs only */ }
    }
    return profiles.sort((a, b) => a.name.localeCompare(b.name));
  }
  async create(nameInput: string): Promise<ProfileRecord> {
    await fs.mkdir(this.root, { recursive: true });
    const name = safeName(nameInput);
    const file = path.join(this.root, `${name}.json`);
    try { await fs.access(file); throw new Error(`Profile "${name}" already exists.`); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
    const profile: ProfileRecord = { name, createdAt: new Date().toISOString(), theme: null, colorScheme: null, extensions: [], customApps: [], snippets: [] };
    await fs.writeFile(file, JSON.stringify(profile, null, 2), 'utf8');
    return profile;
  }
}
