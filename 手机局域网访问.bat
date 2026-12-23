@echo off
setlocal
set "APP_DIR=C:\Users\l\Documents\ChatGPT\lyx's Maths"
if not exist "%APP_DIR%\serve.ps1" set "APP_DIR=%~dp0"
for %%I in ("%APP_DIR%") do set "APP_DIR=%%~fI"
set "DESKTOP_COPY=%USERPROFILE%\Desktop\lyx's Maths"
if /I "%APP_DIR%"=="%DESKTOP_COPY%" goto sync_done
if not exist "%DESKTOP_COPY%\index.html" goto sync_done
robocopy "%APP_DIR%" "%DESKTOP_COPY%" /E /IS /IT /XF *.bat AGENTS.md /R:1 /W:1 /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 goto sync_failed
echo Desktop copy synced.
goto sync_done
:sync_failed
echo [Warning] Desktop copy sync failed. The latest workspace version will still be used.
:sync_done
cd /d "%APP_DIR%"
echo Starting LAN server for phone access...
echo If Windows Firewall asks, allow access on private networks.
if /I "%MATHPASS_NO_BROWSER%"=="1" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%APP_DIR%\serve.ps1" -Port 8765 -Lan -NoBrowser
) else (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%APP_DIR%\serve.ps1" -Port 8765 -Lan
)
