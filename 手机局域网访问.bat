@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Starting LAN server for phone access...
echo If Windows Firewall asks, allow access on private networks.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Port 8765 -Lan
