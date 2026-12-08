@echo off
setlocal
cd /d "%~dp0\.."
node ".vscode\dev-launcher.mjs" --detach --open-if-running
endlocal
