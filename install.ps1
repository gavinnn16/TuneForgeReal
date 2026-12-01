[CmdletBinding()]
param([switch]$Uninstall)

$ErrorActionPreference = 'Stop'
$Repo = 'gavinnn16/TuneForgeReal'
$InstallDir = Join-Path $env:LOCALAPPDATA 'Programs\TuneForge'
$ExeName = 'tuneforge.exe'

if ($Uninstall) {
    $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
    if ($userPath) {
        $parts = @($userPath -split ';' | Where-Object { $_ -and $_.TrimEnd('\') -ine $InstallDir.TrimEnd('\') })
        [Environment]::SetEnvironmentVariable('Path', ($parts -join ';'), 'User')
    }
    if (Test-Path -LiteralPath $InstallDir) {
        Remove-Item -LiteralPath $InstallDir -Recurse -Force
    }
    Write-Host 'TuneForge CLI removed. Your backups, themes, and settings were left untouched.' -ForegroundColor Green
    exit 0
}

Write-Host 'TuneForge installer' -ForegroundColor Cyan
Write-Host 'Fetching the latest published TuneForge release...'

$Headers = @{ 'Accept' = 'application/vnd.github+json'; 'User-Agent' = 'TuneForge-Installer' }
$ReleaseUri = "https://api.github.com/repos/$Repo/releases/latest"
try {
    $Release = Invoke-RestMethod -Uri $ReleaseUri -Headers $Headers
} catch {
    throw "Could not read the latest GitHub Release. The repository may be private, or no release has been published. Details: $($_.Exception.Message)"
}

$ExeAsset = $Release.assets | Where-Object { $_.name -eq $ExeName } | Select-Object -First 1
$HashAsset = $Release.assets | Where-Object { $_.name -eq 'SHA256SUMS.txt' } | Select-Object -First 1
if (-not $ExeAsset -or -not $HashAsset) {
    throw "Release $($Release.tag_name) is missing tuneforge.exe or SHA256SUMS.txt. Nothing was installed."
}

$TempDir = Join-Path ([IO.Path]::GetTempPath()) ("TuneForge-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $TempDir -Force | Out-Null
try {
    $DownloadedExe = Join-Path $TempDir $ExeName
    $DownloadedHashes = Join-Path $TempDir 'SHA256SUMS.txt'
    Invoke-WebRequest -Uri $ExeAsset.browser_download_url -Headers $Headers -OutFile $DownloadedExe
    Invoke-WebRequest -Uri $HashAsset.browser_download_url -Headers $Headers -OutFile $DownloadedHashes

    $line = Get-Content -LiteralPath $DownloadedHashes | Where-Object { $_ -match '\s+tuneforge\.exe$' } | Select-Object -First 1
    $match = [regex]::Match([string]$line, '^([A-Fa-f0-9]{64})\s+tuneforge\.exe$')
    if (-not $match.Success) { throw 'Release checksum file does not contain a valid tuneforge.exe SHA-256 entry.' }
    $ExpectedHash = $match.Groups[1].Value.ToLowerInvariant()
    $ActualHash = (Get-FileHash -LiteralPath $DownloadedExe -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($ActualHash -ne $ExpectedHash) {
        throw 'SHA-256 verification failed. The downloaded executable does not match the release checksum. Nothing was installed.'
    }

    New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
    Copy-Item -LiteralPath $DownloadedExe -Destination (Join-Path $InstallDir $ExeName) -Force

    $CurrentPath = [Environment]::GetEnvironmentVariable('Path', 'User')
    $PathParts = @()
    if ($CurrentPath) { $PathParts = @($CurrentPath -split ';' | Where-Object { $_ }) }
    if (-not ($PathParts | Where-Object { $_.TrimEnd('\') -ieq $InstallDir.TrimEnd('\') })) {
        $PathParts += $InstallDir
        [Environment]::SetEnvironmentVariable('Path', ($PathParts -join ';'), 'User')
    }

    Write-Host "Installed TuneForge $($Release.tag_name)." -ForegroundColor Green
    Write-Host 'Open a NEW Command Prompt and run: tuneforge help'
    Write-Host 'The executable checksum matched the checksum published with this release.'
    Write-Host 'No Spotify files were modified.'
} finally {
    if (Test-Path -LiteralPath $TempDir) {
        Remove-Item -LiteralPath $TempDir -Recurse -Force -ErrorAction SilentlyContinue
    }
}
