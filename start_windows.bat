@echo off
setlocal
cd /d "%~dp0"
title Hazard Atlas 3D
if exist ".venv\Scripts\python.exe" goto dependencies
where py >nul 2>nul
if errorlevel 1 goto usepython
py -3 -m venv .venv
if errorlevel 1 goto failed
goto dependencies
:usepython
python -m venv .venv
if errorlevel 1 goto failed
:dependencies
".venv\Scripts\python.exe" -c "import numpy" >nul 2>nul
if not errorlevel 1 goto launch
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto failed
:launch
".venv\Scripts\python.exe" main.py
pause
exit /b
:failed
echo.
echo Setup failed. Install Python 3.10 or newer from python.org.
echo Enable 'Add Python to PATH', then run this file again.
echo Internet is needed only for the first NumPy installation.
pause
