@echo off
REM Klik dua kali berkas ini untuk mendaftarkan jembatan isi otomatis SIMPUL.
REM Tidak butuh admin: semua yang ditulis hanya untuk pengguna ini (HKCU).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1"
echo.
pause