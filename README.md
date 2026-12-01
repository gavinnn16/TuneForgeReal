# TuneForge

An independent desktop customization manager for Spotify. This repository starts a new implementation; it does not bundle, shell out to, or depend on an installed Spicetify copy.

> **Development checkpoint 01 — foundation, not feature parity.** The application has an Electron/React shell and shared TypeScript services for local management. Spotify client patching, Spotify-side API injection, Marketplace package installation and extension execution are intentionally not represented as complete.

## Stack

- Electron + React + TypeScript + Vite (`electron-vite`)
- Node.js core services shared by the desktop app and CLI
- Vitest for automated service tests
- Windows-first Spotify installation detection, with initial macOS/Linux path candidates

The first checkpoint uses TypeScript for the shared core rather than splitting logic between Go and Node. That keeps the CLI and desktop application on one implementation while the engine's interfaces are still evolving.

## For normal Windows users

You do **not** need to install Node.js, npm, Python, Git, or any developer tools to use the finished TuneForge desktop app. The Windows installer bundles Electron and the application.

See [Install TuneForge on Windows](./docs/INSTALL-WINDOWS.md) for how the standalone `.exe` installer is built and obtained. The source ZIP is not itself an installer.

## Developer requirements

- Node.js 22+
- npm
- Windows 10/11 for the primary target

## Run from source (developers only)

```bash
npm install
npm run dev
```

## Build and test (developers only)

```bash
npm run typecheck
npm test
npm run build
npm run package:win
```

The GitHub Actions workflow at `.github/workflows/build-windows.yml` performs the Windows x64 build on a hosted Windows runner and uploads the installer as an artifact. This avoids requiring Node.js on the end user's computer.

## CLI

```bash
npm run cli -- help
npm run cli -- status
npm run cli -- detect
npm run cli -- themes
npm run cli -- theme:new
npm run cli -- backup
npm run cli -- profile:create Minimal
npm run cli -- config
npm run cli -- logs
```

The CLI imports the same `TuneForgeEngine` and the same service modules as the desktop application. More commands will be added as their underlying operations are implemented.

## Current functional scope

| Area | Current state |
|---|---|
| Electron shell | Working foundation; secure BrowserWindow configuration |
| Spotify detection | Common install paths; executable/version/process metadata best-effort |
| Backup | Copies Spotify `Apps` directory and writes SHA-256 manifest |
| Backup verification | Re-hashes every file and checks size |
| Restore | Restores verified snapshot to the same detected installation path; refuses while Spotify is running |
| Theme storage | Folder import, basic structure validation, Carbon starter theme, local theme selection |
| INI configuration | Parse/stringify and editor; unknown keys retained by parser |
| Extension/custom app/snippet storage | Local import, list, enable metadata, remove; no Spotify runtime execution |
| Profiles | Create blank profile records |
| Marketplace | Real upstream repository links only; no fabricated catalog or package installer |
| CLI | Status, detection, backups, themes, profiles, config and log commands |
| Spotify patching | Not implemented; no claims of apply/refresh parity |
| Spicetify API wrapper | Not implemented; needs tested Spotify-side adapter |
| Windows installer | Windows NSIS packaging configured; hosted build workflow added; installer not yet produced or tested |
| Automated tests | Unit tests authored; hosted Windows workflow runs them before packaging |

## Data location

TuneForge uses a `TuneForge` directory under the OS application-data root. In Windows this is normally `%APPDATA%\\TuneForge`. The desktop Settings page has an **Open data folder** action.

```text
TuneForge/
  Backups/
  Themes/
  Extensions/
  CustomApps/
  Snippets/
  Profiles/
  Logs/
  config-xpui.ini
  item-registry.json
```

## Safety model

- Renderer Node integration is disabled.
- Context isolation and sandboxing are enabled.
- Renderer actions go through a small preload API.
- Marketplace source cards currently open upstream GitHub repositories; package code is not downloaded or executed.
- Imported JavaScript extensions are stored as files only.
- Backup restore is path-bound and requires the matching Spotify installation to be closed.
- Spotify patching is disabled until version-specific signatures and rollback tests exist.

## Important limitation

Spotify's client internals change frequently. A detected version is not the same as a supported version. TuneForge currently reports compatibility as **unknown** and does not inject themes, extensions or custom apps into Spotify. Do not manually change Spotify client files based on this checkpoint.

## Project map

```text
app/
  main/                 Electron main process and secure preload bridge
  renderer/src/         React desktop UI
core/
  backups/              Snapshot, SHA-256 verification and restore
  config/               INI parser and color.ini parser
  filesystem/           Path/name safety helpers
  items/                Local extension/custom app/snippet storage
  marketplace/          Upstream source index
  profiles/             Profile metadata
  spotify/              Installation detection
  themes/               Theme folder management
  engine.ts             Shared service coordinator
cli/                    Thin CLI entry point using the shared core
shared/                 IPC and domain types
tests/                  Vitest service tests
docs/                   Research notes, design, status and install guide
.github/workflows/      Hosted Windows installer build
```

## Identity

TuneForge is an independent project and is not affiliated with, endorsed by, or sponsored by Spotify or Spicetify. Respect third-party licenses, attribution and terms when importing community projects.
