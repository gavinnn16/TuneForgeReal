# TuneForge CLI

TuneForge is an independent Windows-first command-line project. This is an early development build, not a finished Spicetify replacement.

## Install on Windows

1. Open this repository's **Actions** tab.
2. Open the latest successful **Build TuneForge CLI (Windows)** run.
3. Download the `TuneForge-CLI-Windows-x64` artifact ZIP and extract it.
4. Open PowerShell in the extracted folder and run ` .\install.ps1` (without the leading space).
5. Open a NEW Command Prompt and run `tuneforge help`.

The repository is private, so you must already have access to it to download the artifact. The local installer does not download or execute scripts from the internet. It checks the executable against the included SHA-256 checksum before copying it into your per-user Programs folder and adding that folder to your user PATH.

## Commands in this initial build

```text
tuneforge help
tuneforge version
tuneforge status
tuneforge detect
tuneforge doctor
tuneforge backup create
tuneforge backup list
tuneforge backup verify <backup-id>
tuneforge themes list
tuneforge theme create Carbon
tuneforge config path
```

## Important limits

- This build does not patch Spotify or inject themes, extensions, or custom apps.
- `apply`, `restore`, and self-update are intentionally disabled rather than pretending to work.
- Backup creation requires Spotify to be closed.
- SHA-256 detects file mismatch or corruption; it is not a publisher signature. This executable is not Authenticode-signed yet.
- No Spotify client files are modified by status, detect, doctor, theme creation, or config commands.
- The app stores settings and backups in the OS user config folder (normally under `%APPDATA%\TuneForge` on Windows).

## Developer build

Requires Go 1.23+:

```powershell
gofmt -w .\cmd
go test ./...
go vet ./...
go build -trimpath -o .\tuneforge.exe .\cmd\tuneforge
```

The GitHub Actions workflow builds a Windows x64 executable on a hosted runner. End users do not need Go, Node.js, Python, or developer tools.

TuneForge is independent and is not affiliated with Spotify or Spicetify.
