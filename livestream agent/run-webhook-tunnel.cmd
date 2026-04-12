@echo off
setlocal
cd /d "%~dp0"
node ".\webhook-tunnel.mjs"
