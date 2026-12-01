# Spicetify research baseline

Research checked: 2026-12-01. This is a starting baseline for implementation, not an exhaustive reverse-engineering report.

## Current upstream reference

The Spicetify CLI releases page currently identifies **v2.46.7 (2026-11-12)** as the latest release visible at research time. Its published compatibility notes state Windows/Microsoft Store Spotify 1.2.14 through 1.3.9, with a note that Microsoft Store users may need to re-apply after closing Spotify. Compatibility claims must be rechecked before TuneForge adopts any range.

- Release notes: https://github.com/spicetify/cli/releases
- Official docs: https://spicetify.app/docs/
- CLI commands: https://spicetify.app/docs/cli/commands
- Configuration reference: https://spicetify.app/docs/customization/config-file
- CLI source: https://github.com/spicetify/cli
- Marketplace source: https://github.com/spicetify/marketplace
- Themes repository: https://github.com/spicetify/spicetify-themes
- Docs repository: https://github.com/spicetify/docs

## Verified facts used in this checkpoint

1. The official CLI command reference currently documents core `backup`, `apply`, `restore`, `update` and `upgrade` commands, plus configuration commands such as `config` and `config-dir`.
2. The official configuration reference identifies `config-xpui.ini` and documents Windows `%appdata%\spicetify\config-xpui.ini` and Linux/macOS `~/.config/spicetify/config-xpui.ini` as Spicetify paths.
3. The upstream Marketplace README describes browsing, downloading and installing extensions, themes and CSS snippets; it says custom apps can be browsed but need manual installation in the upstream Marketplace workflow.
4. The CLI documentation navigation exposes API Wrapper documentation for Platform, CosmosAsync, GraphQL, Player, Keyboard, LocalStorage, URI, PopupModal, Panel, AppTitle, ContextMenu, Menu, Topbar, Playbar, queue helpers, colorExtractor, getAudioData, showNotification, getFontStyle, Config, SVGIcons, Queue, ReactComponent, ReactHook and TippyProps.

## Implementation implications

- Theme support must preserve the upstream file convention and optional files rather than assuming each theme contains every file.
- Extensions and custom apps are different package types and need different validators/loaders.
- Upstream Marketplace browsing is not equivalent to custom-app one-click installation.
- Internal Spotify methods and undocumented endpoints must be treated as unstable and feature-detected.
- A successful Spotify installation/version detection does not prove a patch is safe. The current TuneForge compatibility state deliberately remains `unknown`.

## Gaps not resolved yet

- Full current source-level CLI command and flag inventory.
- Exact current `config-xpui.ini` option set and patch identifiers.
- Complete `color.ini` value vocabulary and variable expansion rules.
- Marketplace's live catalog/index schema and package formats.
- Current built-in extension inventory and exact package order semantics.
- Complete Spicetify API wrapper method signatures, event shapes and return types.
- Spotify build-specific file layout and robust XPUI patch signatures for all supported distributions.
- Windows Store package behavior and install/restore edge cases on current builds.

Do not infer or implement these as facts until source inspection and tests support them.

## Toolchain versions checked on 2026-12-01

The project manifest was aligned to current stable versions visible during this build: Electron `45.5.0` (released 2026-11-24), electron-vite `6.0.0`, Vite `8.4.0`, React `19.3.1`, TypeScript `7.0.2`, Vitest `5.1.2`, `@vitejs/plugin-react` `6.3.0`, Lucide React `1.85.0` and electron-builder `26.18.1`. Electron 45 bundles Node `24.22.3`; the project development requirement is Node `22.12+`, which meets Vite 8's current runtime baseline. These package versions are semver ranges in `package.json`, so npm may install newer compatible patch/minor releases.

- Electron stable release table: https://releases.electronjs.org/
- Electron release schedule and bundled Node versions: https://releases.electronjs.org/schedule
- electron-vite: https://www.npmjs.com/package/electron-vite
- Vite: https://www.npmjs.com/package/vite
- React versions: https://react.dev/versions
- TypeScript: https://www.npmjs.com/package/typescript
- Vitest: https://www.npmjs.com/package/vitest
