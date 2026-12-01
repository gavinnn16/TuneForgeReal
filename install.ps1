[CmdletBinding()]
param([switch]$Uninstall)

$ErrorActionPreference = 'Stop'
$InstallDir = Join-Path $env:LOCALAPPDATA 'Programs\TuneForge'
$ExeName = 'tuneforge.exe'

if ($Uninstall) {
    $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
    if ($userPath) {
        $parts = $userPath -split ';' | Where-Object { $_ -and $_.TrimEnd('\') -ine $InstallDir.TrimEnd('\') }
        [Environment]::SetEnvironmentVariable('Path', ($parts -join ';'), 'User')
    }
    if (Test-Path -LiteralPath $InstallDir) { Remove-Item -LiteralPath $InstallDir -Recurse -Force }
    Write-Host 'TuneForge CLI removed. Your settings and backups were left untouched.' -ForegroundColor Green
    exit 0
}

$SourceExe = Join-Path $PSScriptRoot $ExeName
$ChecksumFile = Join-Path $PSScriptRoot 'SHA256SUMS.txt'
if (-not (Test-Path -LiteralPath $SourceExe -PathType Leaf)) { throw "Missing $ExeName. Extract the complete release ZIP first." }
if (-not (Test-Path -LiteralPath $ChecksumFile -PathType Leaf)) { throw 'Missing SHA256SUMS.txt. Refusing to install an unverifiable package.' }

$line = Get-Content -LiteralPath $ChecksumFile | Where-Object { $_ -match '\s+tuneforge\.exe$' } | Select-Object -First 1
$match = [regex]::Match([string]$line, '^([A-Fa-f0-9]{64})\s+tuneforge\.exe$')
if (-not $match.Success) { throw 'Invalid SHA-256 entry. Nothing was installed.' }
$expected = $match.Groups[1].Value.ToLowerInvariant()
$actual = (Get-FileHash -LiteralPath $SourceExe -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actual -ne $expected) { throw 'SHA-256 verification failed. Nothing was installed.' }

New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
Copy-Item -LiteralPath $SourceExe -Destination (Join-Path $InstallDir $ExeName) -Force
$userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
$parts = @()
if ($userPath) { $parts = @($userPath -split ';' | Where-Object { $_ }) }
if (-not ($parts | Where-Object { $_.TrimEnd('\') -ieq $InstallDir.TrimEnd('\') })) {
    $parts += $InstallDir
    [Environment]::SetEnvironmentVariable('Path', ($parts -join ';'), 'User')
}
Write-Host 'TuneForge CLI installed successfully.' -ForegroundColor Green
Write-Host 'Open a NEW Command Prompt and run: tuneforge help'
Write-Host 'No Spotify files were modified.'
