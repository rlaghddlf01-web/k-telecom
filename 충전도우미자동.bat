@echo off
chcp 65001 >nul
cd /d "%~dp0recharge-helper"
".venv\Scripts\python.exe" helper.py --auto
echo.
pause
