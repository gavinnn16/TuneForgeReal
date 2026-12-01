import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { BackupService } from '../core/backups/service.js';
import type { SpotifyInstallation } from '../shared/types.js';

const temporary: string[] = [];
async function makeFixture() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'tuneforge-test-'));
  temporary.push(root);
  await fs.mkdir(path.join(root, 'Spotify', 'Apps'), { recursive: true });
  await fs.writeFile(path.join(root, 'Spotify', 'Apps', 'xpui.spa'), 'vanilla-client-fixture');
  const installation: SpotifyInstallation = { id: 'fixture', path: path.join(root, 'Spotify'), executable: path.join(root, 'Spotify', 'Spotify.exe'), version: 'test-version', type: 'custom', running: false, detectedAt: new Date().toISOString(), exists: true };
  return { root, installation, service: new BackupService(path.join(root, 'Backups')) };
}

afterEach(async () => { await Promise.all(temporary.splice(0).map(root => fs.rm(root, { recursive: true, force: true }))); });

describe('backup service', () => {
  it('creates and verifies an integrity manifest', async () => {
    const fixture = await makeFixture();
    const record = await fixture.service.create(fixture.installation);
    expect(record.itemCount).toBe(1);
    expect((await fixture.service.verify(record.id)).verified).toBe(true);
  });
  it('restores the Apps folder from a verified backup', async () => {
    const fixture = await makeFixture();
    const record = await fixture.service.create(fixture.installation);
    await fs.writeFile(path.join(fixture.installation.path, 'Apps', 'xpui.spa'), 'modified');
    await fixture.service.restore(record.id, fixture.installation);
    expect(await fs.readFile(path.join(fixture.installation.path, 'Apps', 'xpui.spa'), 'utf8')).toBe('vanilla-client-fixture');
  });
});
