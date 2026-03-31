@echo off
setlocal

set "NODE_BIN=node"
set "BRIDGE=%~dp0agent-bridge.mjs"
set "STAGE_NAME=signal-desk"
if "%KICK_CHANNEL%"=="" set "KICK_CHANNEL=christosterone"

if "%STREAM_AGENT_MODEL%"=="" set "STREAM_AGENT_MODEL=gpt-4.1-mini"

%NODE_BIN% "%BRIDGE%" --stage "%STAGE_NAME%" --kick-channel "%KICK_CHANNEL%" --daemon %*
