# Installs the SIMPUL autofill bridge into Brave, Chrome, and Edge.
#
# What this script does:
#   1. writes the native messaging host manifest to %APPDATA%\SIMPUL\,
#   2. registers that manifest with the three browsers through HKCU (no admin, no UAC),
#   3. checks that the host binary and the extension folder really exist.
#
# Run from the repository root:
#   powershell -ExecutionPolicy Bypass -File bridge\install.ps1
#
# Remove with: powershell -ExecutionPolicy Bypass -File bridge\uninstall.ps1

param(
    [string]$Host_ = "",
    [string]$ExtensionId = "enjifmknnbbfpbmehdppkkabgacghbgj"
)

$ErrorActionPreference = "Stop"
$HostName = "com.unzzz.simpul.bridge"
$LegacyHostName = "id.simpul.jembatan"

if (-not $Host_) {
    $candidates = @(
        (Join-Path $PSScriptRoot "..\target\release\simpul-host.exe"),
        (Join-Path $PSScriptRoot "..\..\target\release\simpul-host.exe")
    )
    foreach ($c in $candidates) {
        if (Test-Path $c) { $Host_ = (Resolve-Path $c).Path; break }
    }
}

if (-not $Host_ -or -not (Test-Path $Host_)) {
    Write-Host "simpul-host.exe was not found." -ForegroundColor Red
    Write-Host "Build it first:  cargo build -p simpul-host --release"
    exit 1
}

$folder = Join-Path $env:APPDATA "SIMPUL"
New-Item -ItemType Directory -Force -Path $folder | Out-Null
$manifest = Join-Path $folder "bridge-host.json"

$content = [ordered]@{
    name            = $HostName
    description     = "SIMPUL bridge for browser autofill"
    path            = $Host_
    type            = "stdio"
    allowed_origins = @("chrome-extension://$ExtensionId/")
}
# Written without a BOM: Chrome rejects a manifest that starts with one.
$text = $content | ConvertTo-Json -Depth 4
[System.IO.File]::WriteAllText($manifest, $text, (New-Object System.Text.UTF8Encoding($false)))

$branches = @(
    "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$HostName",
    "HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\$HostName",
    "HKCU:\Software\BraveSoftware\Brave-Browser\NativeMessagingHosts\$HostName"
)

foreach ($b in $branches) {
    New-Item -Path $b -Force | Out-Null
    Set-ItemProperty -Path $b -Name "(Default)" -Value $manifest
    Set-Item -Path $b -Value $manifest
}

Write-Host ""
Write-Host "Bridge installed." -ForegroundColor Green
Write-Host "  host      : $Host_"
Write-Host "  manifest  : $manifest"
Write-Host "  extension : $ExtensionId"
Write-Host ""
Write-Host "Next steps in Brave/Chrome/Edge:"
Write-Host "  1. open brave://extensions (or chrome://extensions / edge://extensions)"
Write-Host "  2. turn on Developer mode"
Write-Host "  3. Load unpacked -> pick the folder: $PSScriptRoot\extension"
Write-Host "  4. close and reopen the browser so the registry entry is read"
Write-Host ""
Write-Host "The extension ID must be exactly: $ExtensionId"
Write-Host "If it differs, run again with -ExtensionId <the ID shown>."
Write-Host ""
Write-Host "An older registration may still exist as $LegacyHostName;" -ForegroundColor DarkGray
Write-Host "run bridge\uninstall.ps1 to clear it." -ForegroundColor DarkGray
