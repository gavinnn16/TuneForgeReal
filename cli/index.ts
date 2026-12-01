#!/usr/bin/env node
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { TuneForgeEngine } from '../core/engine.js';

function appDataPath(): string {
  if (process.platform === 'win32') return process.env.APPDATA ?? path.join(os.homedir(), 'AppData', 'Roaming');
  if (process.platform === 'darwin') return path.join(os.homedir(), 'Library', 'Application Support');
  return process.env.XDG_CONFIG_HOME ?? path.join(os.homedir(), '.config');
}

const engine = new TuneForgeEngine(appDataPath(), '0.1.0');

function help(): void {
  console.log(`
TuneForge CLI 0.1.0

Usage:
  npm run cli -- <command>

Commands:
  status              Show detected Spotify installs and local library counts
  detect              Scan common Spotify installation locations
  backup              Create a verified snapshot of the selected install's Apps folder
  themes              List locally imported themes
  theme:new           Create the Carbon starter theme
  profile:create NAME Create a blank profile record
  config              Print the local TuneForge INI config path and contents
  logs                Print recent activity logs
  help                Show this help

Notes:
  The CLI shares TuneForge's core services with the Electron desktop app.
  Spotify patching/in-client extension loading is not implemented in this checkpoint.
`);
}

async function main(): Promise<void> {
  await engine.init();
  const command = process.argv[2] ?? 'help';
  if (command === 'help' || command === '--help' || command === '-h') return help();
  if (command === 'status') {
    const state = await engine.snapshot();
    console.log(JSON.stringify({ version: state.appVersion, spotify: state.spotify, themes: state.themes.length, backups: state.backups.length, extensions: state.extensionCount, customApps: state.customAppCount, snippets: state.snippetCount, dataDirectory: state.dataDirectory }, null, 2));
    return;
  }
  if (command === 'detect') {
    console.table((await engine.detect()).map(item => ({ type: item.type, version: item.version ?? 'unknown', running: item.running, path: item.path })));
    return;
  }
  if (command === 'backup') {
    const result = await engine.createBackup();
    console.log(result.message);
    if (result.data) console.log(JSON.stringify(result.data, null, 2));
    if (!result.ok) process.exitCode = 1;
    return;
  }
  if (command === 'themes') {
    console.table((await engine.listThemes()).map(theme => ({ name: theme.name, colorIni: theme.hasColorIni, userCss: theme.hasUserCss, themeJs: theme.hasThemeJs, active: theme.active })));
    return;
  }
  if (command === 'theme:new') {
    const result = await engine.createStarterTheme();
    console.log(result.message);
    if (!result.ok) process.exitCode = 1;
    return;
  }
  if (command === 'profile:create') {
    const name = process.argv.slice(3).join(' ').trim();
    if (!name) throw new Error('Usage: profile:create NAME');
    const result = await engine.createProfile(name);
    console.log(result.message);
    if (!result.ok) process.exitCode = 1;
    return;
  }
  if (command === 'config') {
    const contents = await engine.getConfig();
    console.log(`Config: ${path.join(appDataPath(), 'TuneForge', 'config-xpui.ini')}\n`);
    console.log(contents);
    return;
  }
  if (command === 'logs') {
    console.table((await engine.getLogs()).map(log => ({ time: log.time, level: log.level, component: log.component, message: log.message })));
    return;
  }
  throw new Error(`Unknown command: ${command}. Run "npm run cli -- help" for usage.`);
}

main().catch(async error => {
  if (process.stdin.isTTY) {
    const rl = readline.createInterface({ input, output });
    await rl.close();
  }
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
