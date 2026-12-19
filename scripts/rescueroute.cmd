@echo off
where py.exe >nul 2>&1
if errorlevel 1 (
  echo Install Python 3.14 or 3.12 with the Python launcher for Windows.
  exit /b 1
)
py -3.14 -c "import sys" >nul 2>&1
if errorlevel 1 (
  py -3.12 "%~dp0launcher.py" %*
) else (
  py -3.14 "%~dp0launcher.py" %*
)
exit /b %errorlevel%
