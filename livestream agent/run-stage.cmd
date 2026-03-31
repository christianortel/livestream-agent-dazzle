@echo off
setlocal

set "DAZZLE_BIN=C:\Users\chris\AppData\Local\dazzle\dazzle.exe"
set "STAGE_NAME=signal-desk"

if not exist "%DAZZLE_BIN%" (
  echo Dazzle CLI not found at "%DAZZLE_BIN%".
  echo Install it with: irm https://dazzle.fm/install.ps1 ^| iex
  exit /b 1
)

echo Checking Dazzle authentication...
"%DAZZLE_BIN%" whoami >nul 2>&1
if errorlevel 1 (
  echo Dazzle is not authenticated in this shell.
  echo Run: "%DAZZLE_BIN%" login
  echo Or set DAZZLE_API_KEY before running this script.
  exit /b 1
)

echo Ensuring stage "%STAGE_NAME%" exists...
"%DAZZLE_BIN%" -s "%STAGE_NAME%" s st >nul 2>&1
if errorlevel 1 (
  "%DAZZLE_BIN%" s new "%STAGE_NAME%"
  if errorlevel 1 exit /b 1
)

echo Bringing stage up...
"%DAZZLE_BIN%" -s "%STAGE_NAME%" s up
if errorlevel 1 exit /b 1

echo Syncing current directory with watch enabled...
"%DAZZLE_BIN%" -s "%STAGE_NAME%" s sync . --watch
exit /b %errorlevel%
