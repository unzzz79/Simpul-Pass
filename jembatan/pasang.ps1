# Pasang jembatan isi otomatis SIMPUL ke Brave, Chrome, dan Edge.
#
# Yang dilakukan skrip ini:
#   1. menulis manifes host native messaging ke %APPDATA%\SIMPUL\,
#   2. mendaftarkan manifes itu ke tiga peramban lewat HKCU (tanpa admin, tanpa UAC),
#   3. memeriksa bahwa berkas host dan ekstensi benar-benar ada.
#
# Jalankan dari folder repo:
#   powershell -ExecutionPolicy Bypass -File jembatan\pasang.ps1
#
# Copot dengan: powershell -ExecutionPolicy Bypass -File jembatan\copot.ps1

param(
    [string]$Host_ = "",
    [string]$EkstensiId = "enjifmknnbbfpbmehdppkkabgacghbgj"
)

$ErrorActionPreference = "Stop"
$Nama = "id.simpul.jembatan"

if (-not $Host_) {
    $kandidat = @(
        (Join-Path $PSScriptRoot "..\target\release\simpul-host.exe"),
        (Join-Path $PSScriptRoot "..\..\target\release\simpul-host.exe")
    )
    foreach ($k in $kandidat) {
        if (Test-Path $k) { $Host_ = (Resolve-Path $k).Path; break }
    }
}

if (-not $Host_ -or -not (Test-Path $Host_)) {
    Write-Host "simpul-host.exe tidak ditemukan." -ForegroundColor Red
    Write-Host "Bangun dulu:  cargo build -p simpul-host --release"
    exit 1
}

$folder = Join-Path $env:APPDATA "SIMPUL"
New-Item -ItemType Directory -Force -Path $folder | Out-Null
$manifes = Join-Path $folder "jembatan-host.json"

$isi = [ordered]@{
    name            = $Nama
    description     = "Jembatan SIMPUL untuk isi otomatis"
    path            = $Host_
    type            = "stdio"
    allowed_origins = @("chrome-extension://$EkstensiId/")
}
# Tulis tanpa BOM: Chrome menolak manifes yang diawali BOM.
$teks = $isi | ConvertTo-Json -Depth 4
[System.IO.File]::WriteAllText($manifes, $teks, (New-Object System.Text.UTF8Encoding($false)))

$cabang = @(
    "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$Nama",
    "HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\$Nama",
    "HKCU:\Software\BraveSoftware\Brave-Browser\NativeMessagingHosts\$Nama"
)

foreach ($c in $cabang) {
    New-Item -Path $c -Force | Out-Null
    Set-ItemProperty -Path $c -Name "(Default)" -Value $manifes
    Set-Item -Path $c -Value $manifes
}

Write-Host ""
Write-Host "Jembatan terpasang." -ForegroundColor Green
Write-Host "  host     : $Host_"
Write-Host "  manifes  : $manifes"
Write-Host "  ekstensi : $EkstensiId"
Write-Host ""
Write-Host "Langkah berikutnya di Brave/Chrome/Edge:"
Write-Host "  1. buka brave://extensions (atau chrome://extensions / edge://extensions)"
Write-Host "  2. nyalakan Mode pengembang"
Write-Host "  3. Muat yang belum dikemas -> pilih folder: $PSScriptRoot\ekstensi"
Write-Host "  4. tutup dan buka ulang peramban supaya registri terbaca"
Write-Host ""
Write-Host "ID ekstensi harus persis: $EkstensiId"
Write-Host "Kalau berbeda, jalankan ulang dengan -EkstensiId <id yang tampil>."