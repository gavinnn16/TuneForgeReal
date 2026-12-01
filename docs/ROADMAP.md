# Development checklist

## Checkpoint 01 — foundation
- [x] Electron + React + TypeScript shell
- [x] Context isolation, sandbox and narrow IPC bridge
- [x] Shared engine shape for desktop and CLI
- [x] Basic Spotify install detection
- [x] Apps-directory backup with SHA-256 manifest
- [x] Backup verification and guarded restore
- [x] Basic INI parser/stringifier
- [x] Theme folder import and starter theme
- [x] Local item storage for extensions, custom apps and CSS snippets
- [x] Blank profile record creation
- [x] Initial source-based Marketplace page without invented packages
- [x] CLI foundation and service tests
- [ ] Install dependencies, run typecheck/tests/build on Windows

## Checkpoint 02 — completeness of local managers
- [ ] Full file-based theme editor and color scheme editor
- [ ] Theme ZIP import/export and safe package validation
- [ ] Profile list, edit, activate, export and import
- [ ] Item enable state UI and dependency metadata
- [ ] CSS snippet composition and conflict analysis
- [ ] Persistent log viewer with file-backed history
- [ ] Manual Spotify path selection and robust Store package detection

## Checkpoint 03 — upstream research adapters
- [ ] Complete CLI command/flag source inventory
- [ ] Complete config option schema and backward compatibility tests
- [ ] Marketplace catalog/index source mapping
- [ ] Built-in extensions and custom-app catalog mapping
- [ ] API wrapper method/signature/event inventory
- [ ] Spotify version fixtures for supported distributions

## Checkpoint 04 — Spotify client integration
- [ ] Patch manifest schema and dry-run validator
- [ ] Version-specific read-only compatibility scanner
- [ ] Exact-match patch operations and idempotence checks
- [ ] Atomic patching, rollback and recovery tests
- [ ] CSS/theme injection adapter
- [ ] Theme JavaScript execution boundary
- [ ] Extension compatibility shim and feature detection
- [ ] Custom app integration
- [ ] Refresh/watch and developer diagnostics

## Checkpoint 05 — distribution
- [ ] Complete shared CLI command set
- [ ] Windows installer tested on clean Windows 10/11 machines
- [ ] Upgrade/rollback flow
- [ ] Code signing and release checksums
- [ ] Automated tests on each supported Spotify build
