@echo off
chcp 65001 >nul
set "APP_DIR=C:\Users\l\Documents\ChatGPT\lyx's Maths"
if not exist "%APP_DIR%\serve.ps1" set "APP_DIR=%~dp0"
for %%I in ("%APP_DIR%") do set "APP_DIR=%%~fI"
set "DESKTOP_COPY=%USERPROFILE%\Desktop\lyx's Maths"
if /I "%APP_DIR%"=="%DESKTOP_COPY%" goto sync_done
if not exist "%DESKTOP_COPY%\index.html" goto sync_done
robocopy "%APP_DIR%" "%DESKTOP_COPY%" /E /IS /IT /XF *.bat AGENTS.md /R:1 /W:1 /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 goto sync_failed
echo 已自动同步桌面副本。
goto sync_done
:sync_failed
echo [提示] 桌面副本同步失败，本次仍会打开最新版。
:sync_done
cd /d "%APP_DIR%"
echo 正在打开最新版: %APP_DIR%
powershell -NoProfile -ExecutionPolicy Bypass -File "%APP_DIR%\serve.ps1" -Port 8765
