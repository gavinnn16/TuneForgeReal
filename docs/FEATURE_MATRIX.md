# TuneForge / Spicetify parity matrix — checkpoint 01

Status meanings:
- **Working** — implemented in this repository and covered by a test or direct smoke test.
- **Partial** — a limited local foundation exists; full upstream behavior is not present.
- **Research required** — exact behavior or live source format has not been established.
- **Not implemented** — no implementation yet.
- **Restricted by Spotify** — must remain subject to account entitlements and Spotify-side enforcement.

| Spicetify area / requirement | TuneForge checkpoint status | Notes |
|---|---|---|
| Electron desktop shell | Working foundation | Main, preload and renderer separation; install/build not yet verified |
| Windows standard install detection | Partial | Common paths and executable metadata |
| Microsoft Store detection | Partial | Common package-data candidate paths only |
| macOS / Linux detection | Partial | Initial candidate paths; not platform-tested |
| Spotify version detection | Partial | Windows file ProductVersion best-effort; other platforms currently unknown |
| Compatibility matrix | Research required | TuneForge reports `unknown`; no client patch support declared |
| Backup | Working | Backs up `Apps` and generates SHA-256 manifest |
| Backup verification | Working | Checks path containment, length and digest |
| Restore | Working | Matching install path only; Spotify must be closed; restores Apps directory |
| Atomic patching | Not implemented | No Spotify files are modified |
| Patch manifests / XPUI find-replace | Research required | Needs version fixtures and exact-match signatures |
| Apply / refresh / watch | Not implemented | No fake success action provided |
| `color.ini` parsing | Partial | INI section/key parser; upstream color variable expansion not implemented |
| Theme folder import | Partial | Folder import with root-file validation and symlink filtering |
| `user.css` / `theme.js` inspection | Partial | File presence is detected; editors/runtime not implemented |
| Theme activation | Partial | Stores local config selection; does not inject into Spotify |
| Theme ZIP import/export | Not implemented | Folder import only |
| CSS editor / live preview | Not implemented | Config editor only in current UI |
| Extension import | Partial | Stores local `.js`; does not execute in Spotify |
| Extension order / dependencies / updates | Not implemented | Local file storage only |
| Spicetify API wrapper | Research required | No `Spicetify.*` runtime shim yet |
| Custom app import | Partial | Validates folder and minimal manifest name/icon fields |
| Custom app injection / sidebar integration | Not implemented | Requires Spotify runtime adapter |
| CSS snippet import | Partial | Stores `.css` locally |
| Marketplace source discovery | Partial | Real upstream repositories linked, not individual package catalog |
| Marketplace package downloads / validation / installs | Not implemented | No package installer or fabricated package inventory |
| Spicetify-compatible config file | Partial | Local INI parser/editor; not connected to Spicetify's config path |
| Spotify CLI launch flags | Research required | No flags manager |
| Profiles | Partial | Blank profile metadata can be created |
| Developer tools / editors | Partial | Architecture and status dashboard only |
| Logs | Partial | Current-session viewer plus JSONL append |
| CLI | Partial | Shared engine wrapper; only initial command set |
| Spotify Free UI enhancements | Restricted by Spotify / not implemented | No premium entitlement, ad or skip restrictions are bypassed |
| Update manager | Not implemented | No update download/install flow |
| Windows installer | Not verified | electron-builder NSIS config included |
| Automated tests | Partial | Unit tests authored; core smoke tests run in the authoring environment |

## Current upstream facts used

- Current release page checked: `v2.46.7`, dated 2026-11-12, with Windows/Microsoft Store compatibility notes through Spotify `1.3.9`.
- Current CLI documentation lists core `backup`, `apply`, `restore`, `update`, `upgrade`, and configuration commands.
- Current Marketplace repository explains that custom apps are browseable there but require manual install in its upstream flow.

See [RESEARCH.md](./RESEARCH.md) for direct source links and unresolved research areas.
