@echo off
setlocal

set "NODE_BIN=node"
set "SUPERVISOR=%~dp0stream-supervisor.mjs"
if "%KICK_CHANNEL%"=="" set "KICK_CHANNEL=christosterone"

%NODE_BIN% "%SUPERVISOR%" --kick-channel "%KICK_CHANNEL%" %*
