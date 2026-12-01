import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { SpotifyInstallation } from '../../shared/types.js';
const execFileAsync = promisify(execFile);

async function exists(file: string): Promise<boolean> {
  try { await fs.access(file); return true; } catch { return false; }
}

async function getVersion(executable: string): Promise<string | null> {
  try {
    if (process.platform === 'win32') {
      const escaped = executable.replace(/'/g, "''");
      const script = `(Get-Item -LiteralPath '${escaped}').VersionInfo.ProductVersion`;
      const { stdout } = await execFileAsync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { timeout: 5000, windowsHide: true });
      return stdout.trim() || null;
    }
  } catch { /* version metadata is optional */ }
  return null;
}

async function isRunning(): Promise<boolean> {
  try {
    if (process.platform === 'win32') {
      const { stdout } = await execFileAsync('tasklist.exe', ['/FI', 'IMAGENAME eq Spotify.exe', '/FO', 'CSV', '/NH'], { timeout: 4000, windowsHide: true });
      return /Spotify\.exe/i.test(stdout);
    }
    const { stdout } = await execFileAsync('pgrep', ['-f', 'Spotify'], { timeout: 3000 });
    return Boolean(stdout.trim());
  } catch { return false; }
}

function windowsCandidates(): Array<{ root: string; type: SpotifyInstallation['type'] }> {
  const appData = process.env.APPDATA ?? path.join(os.homedir(), 'AppData', 'Roaming');
  const local = process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local');
  const programFiles = process.env.PROGRAMFILES ?? 'C:\\Program Files';
  const programFilesX86 = process.env['PROGRAMFILES(X86)'] ?? 'C:\\Program Files (x86)';
  return [
    { root: path.join(appData, 'Spotify'), type: 'standard' },
    { root: path.join(local, 'Programs', 'Spotify'), type: 'standard' },
    { root: path.join(programFiles, 'Spotify'), type: 'standard' },
    { root: path.join(programFilesX86, 'Spotify'), type: 'standard' },
    { root: path.join(local, 'Microsoft', 'WindowsApps', 'SpotifyAB.SpotifyMusic_zpdnekdrzrea0'), type: 'store' },
    { root: path.join(local, 'Packages', 'SpotifyAB.SpotifyMusic_zpdnekdrzrea0', 'LocalCache', 'Roaming', 'Spotify'), type: 'store' },
  ];
}

export async function detectSpotifyInstallations(): Promise<SpotifyInstallation[]> {
  const candidates = process.platform === 'win32'
    ? windowsCandidates()
    : process.platform === 'darwin'
      ? [{ root: '/Applications/Spotify.app/Contents', type: 'standard' as const }]
      : [{ root: '/usr/share/spotify', type: 'standard' as const }, { root: path.join(os.homedir(), '.local/share/spotify'), type: 'custom' as const }];

  const running = await isRunning();
  const found: SpotifyInstallation[] = [];
  for (const candidate of candidates) {
    const executable = process.platform === 'darwin'
      ? path.join(candidate.root, 'MacOS', 'Spotify')
      : path.join(candidate.root, 'Spotify.exe');
    const rootExists = await exists(candidate.root);
    const exeExists = await exists(executable);
    if (!rootExists && !exeExists) continue;
    const actualExe = exeExists ? executable : path.join(candidate.root, 'Spotify.exe');
    const version = exeExists ? await getVersion(executable) : null;
    const id = Buffer.from(path.resolve(candidate.root)).toString('base64url').slice(0, 18);
    if (found.some(item => path.resolve(item.path).toLowerCase() === path.resolve(candidate.root).toLowerCase())) continue;
    found.push({ id, path: candidate.root, executable: actualExe, version, type: candidate.type, running, detectedAt: new Date().toISOString(), exists: true });
  }
  return found;
}
