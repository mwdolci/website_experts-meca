@echo off
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 (python generate_ics.py) else (py -3 generate_ics.py)
if errorlevel 1 echo Erreur de generation.
pause
