# Removes the SIMPUL autofill bridge registration.
# The extension itself is removed from the browser's extensions page.
#
# Run from the repository root:
#   powershell -ExecutionPolicy Bypass -File bridge\uninstall.ps1

$names = @("com.unzzz.simpul.bridge", "id.simpul.jembatan")

foreach ($name in $names) {
    $branches = @(
        "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$name",
        "HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\$name",
        "HKCU:\Software\BraveSoftware\Brave-Browser\NativeMessagingHosts\$name"
    )

    foreach ($b in $branches) {
        if (Test-Path $b) {
            Remove-Item -Path $b -Recurse -Force
            Write-Host "removed: $b"
        }
    }
}

$manifests = @(
    (Join-Path $env:APPDATA "SIMPUL\bridge-host.json"),
    (Join-Path $env:APPDATA "SIMPUL\jembatan-host.json")
)

foreach ($m in $manifests) {
    if (Test-Path $m) {
        Remove-Item $m -Force
        Write-Host "removed: $m"
    }
}

Write-Host "Bridge removed." -ForegroundColor Green
