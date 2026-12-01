# Install TuneForge on Windows (no Node.js required)

The finished TuneForge Windows installer bundles Electron and the application files. A normal user does **not** need to install Node.js, npm, Python, Git, or developer tools.

## Get the installer

The repository includes a GitHub Actions workflow at `.github/workflows/build-windows.yml`.

1. Publish the TuneForge source repository to GitHub.
2. Open the repository's **Actions** tab.
3. Select **Build TuneForge Windows installer**.
4. Choose **Run workflow**.
5. Wait for the workflow to finish. It type-checks the project, runs the automated tests, and builds a Windows x64 NSIS installer.
6. Open the completed workflow run and download the `TuneForge-Windows-x64-Installer` artifact.
7. Extract the artifact and run the `.exe` installer.

No Node.js installation is required on the Windows computer where TuneForge is installed or used. Node.js is installed only on GitHub's temporary Windows build runner to compile and package the application.

## What the build currently means

- The installer is intended for Windows x64.
- The build workflow verifies TypeScript, runs the current tests, and checks that an `.exe` was produced.
- The installer is currently unsigned. Windows SmartScreen may show an unfamiliar-app warning. Do not bypass warnings for installers from sources you do not trust; only use a build from your own verified repository.
- The initial TuneForge checkpoint is a local customization manager. It does not yet patch Spotify, inject themes, execute imported extensions inside Spotify, or provide full Spicetify parity. See `docs/FEATURE_MATRIX.md`.

## Developer-only local build

A developer who already has Node.js 22 and npm installed can use `build-windows.bat` on Windows. This is optional and is not required for end users.
