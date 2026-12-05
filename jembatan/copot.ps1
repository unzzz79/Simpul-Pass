# Copot pendaftaran jembatan isi otomatis SIMPUL.
# Ekstensinya dicabut sendiri dari halaman ekstensi peramban.

$Nama = "id.simpul.jembatan"
$cabang = @(
    "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$Nama",
    "HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\$Nama",
    "HKCU:\Software\BraveSoftware\Brave-Browser\NativeMessagingHosts\$Nama"
)

foreach ($c in $cabang) {
    if (Test-Path $c) {
        Remove-Item -Path $c -Recurse -Force
        Write-Host "dihapus: $c"
    }
}

$manifes = Join-Path $env:APPDATA "SIMPUL\jembatan-host.json"
if (Test-Path $manifes) {
    Remove-Item $manifes -Force
    Write-Host "dihapus: $manifes"
}

Write-Host "Jembatan dicopot." -ForegroundColor Green