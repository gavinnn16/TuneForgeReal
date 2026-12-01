# Architecture

## Process boundaries

```text
React renderer
  └─ window.tuneforge (preload bridge only)
       └─ Electron IPC handlers
            └─ TuneForgeEngine
                 ├─ SpotifyDetector
                 ├─ BackupService
                 ├─ ThemeService
                 ├─ ItemService
                 ├─ ProfileService
                 ├─ INI parser
                 └─ Marketplace source adapter

CLI ────────────────────────┘
```

The renderer has no direct filesystem access. IPC methods are explicit and narrow. External URLs are opened by the main process after protocol validation.

## Shared core

`TuneForgeEngine` accepts an application-data root, app version and path-opening function. Electron supplies its application-data path and `shell.openPath`; the CLI supplies the platform's application-data root. Service logic is therefore reusable without importing Electron into the core.

## Backup format

Each snapshot contains:

```text
backup-id/
  Apps/                 copied Spotify Apps directory
  manifest.json         relative path, byte count and SHA-256 per file
  backup.json           install path, version, timestamp and snapshot totals
```

Creation stages into a temporary directory then renames it into place. Verification checks every manifest path, file size and SHA-256 value. Restore verifies first, requires the same install path, swaps the current `Apps` directory through a temporary rollback directory, and restores the previous directory if the swap fails.

## Package trust

Downloaded package installation and package execution are separate capabilities. The current application only stores user-selected local extension, app and CSS files. A future package installer must validate source, structure, path traversal, symlinks, compatibility and permissions before install. A future runtime must treat third-party JavaScript as untrusted code.

## Patch adapter boundary

The patch adapter is intentionally absent. Before implementing it, the project needs fixture-backed version detection, exact source matching, patch manifest schema, dry-run checks, atomic writes, verified original backup, rollback, and tests against disposable fixture directories. It must not mutate a real Spotify install until version compatibility is established.
