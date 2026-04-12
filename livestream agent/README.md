# Open Face for Dazzle

Full-screen reactive Dazzle avatar for live entertainer-style streams on Kick. The stage now uses a friendlier mascot-style scene with a WebGL renderer hook, lightweight facial overlays, mood states, captions, and a `240` second inactivity sleep cycle.

## Files

- `index.html` - full-screen face stage markup
- `styles.css` - face geometry, overlay styling, emotion themes
- `app.js` - runtime state, inactivity timer, event handling
- `avatar-scene.js` - friendly WebGL scene renderer for the mascot head
- `agent-bridge.mjs` - local operator/agent bridge
- `smoke.spec.js` - local browser validation
- `run-stage.cmd` - starts or syncs the Dazzle stage
- `run-agent.cmd` - starts the local agent bridge
- `run-supervisor.cmd` - starts the supervised local stack (companion + bridge)
- `run-webhook-tunnel.cmd` - starts the public webhook tunnel by itself
- `soak-check.mjs` - controlled stability validation against the live health/state APIs
- `webhook-tunnel.mjs` - supervised public callback tunnel for Kick webhooks

## Operator Dashboard

The main app now exposes an internal control surface at:

```text
/internal/stream-bot
```

That page tracks:

- official Kick OAuth readiness
- webhook subscription status
- runtime snapshots and recent events
- operator commands and command queue
- migration gaps for voice, moderation, and the final avatar stack

## Run with Dazzle

```powershell
.\run-stage.cmd
```

## Run the Agent Bridge

```powershell
.\run-agent.cmd
```

Default launcher mode is daemon/background-safe.

- `run-agent.cmd` starts the Kick reader in daemon mode
- Use `--interactive` if you want the terminal REPL as well
- Daemon mode is the correct mode for passive live chat intake
- Running `node agent-bridge.mjs` directly in a real terminal auto-attaches the REPL unless you pass `--daemon`
- Monitor activity in:
  - `agent-bridge-live.log`
  - `agent-bridge-live.err.log`

## Run the Supervised Stack

```powershell
.\run-supervisor.cmd
```

Recommended for real stream sessions.

- Starts both the companion server and the bridge under one supervisor
- Starts the webhook tunnel too
- Restarts any child automatically if it exits
- Publishes child PIDs, restart counts, and service status into the shared stream-bot state
- Writes supervised logs to:
  - `logs\companion-supervised.log`
  - `logs\companion-supervised.err.log`
  - `logs\bridge-supervised.log`
  - `logs\bridge-supervised.err.log`
  - `logs\tunnel-supervised.log`
  - `logs\tunnel-supervised.err.log`

The bridge accepts input like:

```text
viewer42: roast my terrible opinion
```

Live chat behavior:

- By default the bridge connects to Kick chat for `christosterone`
- Real viewer messages wake the avatar, update the latest-intake overlay, and trigger an on-screen reply
- Explicit emotion requests like "show angry face" or "do the sad face" now linger before settling back to idle
- The bridge now keeps lightweight viewer memory in `viewer-memory.json` so repeat chatters can get callbacks
- Recurring bits like verdict mode, confessional mode, and periodic broadcast interruptions can trigger automatically
- The bridge now supports explicit show modes: `host`, `judge`, `confessional`, `villain`, `news-anchor`, `apology`, and `game-host`
- Persistent game state now lives in the shared SQLite store, including active round, leaderboard, and recent winners
- A proactive idle-filler scheduler can speak when chat goes quiet; operator controls can arm or pause it
- Anti-spam now rate-limits duplicate messages, reply-hogging, and burst spam so one viewer cannot hijack the stream
- Autopilot can now start a game, revive a stale round, or close a dead round without operator intervention
- Operator crowd control now supports blacklist, whitelist, per-viewer cooldown multipliers, and a hard emergency stop
- Input and output moderation blocks self-harm prompts, explicit sexual content, violent threats, and slurs before they become stream replies
- The bridge now mirrors runtime snapshots and commands into the shared SQLite-backed stream-bot store used by the internal dashboard
- Stage-side browser voice is now supported through the Dazzle renderer with persisted rate, pitch, volume, preferred-voice settings, and replace/enqueue delivery modes
- Override the watched channel with `KICK_CHANNEL` or `--kick-channel`
- Disable Kick chat reading with `--no-kick-read`
- Start an operator REPL explicitly with:

```powershell
.\run-agent.cmd --interactive
```

Operator commands:

- `/help`
- `/quit`
- `/reset`
- `/amnesia`
- `/say <text>`
- `/mood <idle|thinking|talking|sleeping|excited|angry|sad>`
- `/mode <host|judge|confessional|villain|news-anchor|apology|game-host>`
- `/intensity <controlled|edgy|very-edgy|chaos>`
- `/proactive <on|off>`
- `/antispam <on|off>`
- `/autopilot`
- `/voice <on|off>`
- `/voice-provider <browser-stage|cartesia-bytes>`
- `/voice-mode <replace|enqueue>`
- `/voice-name <preferred voice name>`
- `/voice-rate <0.6-1.8>`
- `/voice-pitch <0.5-1.7>`
- `/voice-volume <0-1>`
- `/voice-preview <text>`
- `/voice-stop`
- `/block <user> [reason]`
- `/allow <user> [note]`
- `/cooldown <user> <multiplier>`
- `/clear-user <user>`
- `/stop <reason>`
- `/resume-live`
- `/game <name> | <prompt>`
- `/point <user> [points]`
- `/winner <user>`
- `/status <label> | <detail>`
- `/chat <user> | <message>`

Game behavior:

- `start-game` now resets and persists a real leaderboard instead of only changing overlay text
- `award-point` increments the selected viewer score and updates the on-stream scoreboard
- `end-game` records the winner in recent history so the operator dashboard can show the last rounds
- Presets currently exist for `Guilty or Based`, `Rate the Take`, `Confessional`, `Cursed Poll`, `Debate`, and `Audience Dare`

Audience control:

- Duplicate messages from the same user inside the duplicate window are dropped
- Users who already got a reply must wait through a reply cooldown before they can trigger another bot response
- Burst spam from one user is dropped once they exceed the short-window cap
- Blocked viewers are dropped before reply generation
- Trusted viewers bypass anti-spam cooldown/burst gating, but they still go through safety moderation
- Per-viewer cooldown multipliers let the operator make one chatter wait longer between bot replies
- Emergency stop hard-pauses viewer-triggered replies, voice previews, and autopilot until `resume-live`
- Crowd-control and autopilot counters are now exposed in the internal dashboard
- Runtime health now tracks command-poll freshness, stale claimed commands, queue depth, and heartbeat age through `/api/stream-bot/health`
- Stale claimed operator commands are automatically re-queued on the next healthy poll cycle instead of staying stuck forever after a bridge stall or restart
- The shared `observability` snapshot now retains runtime samples, supervisor samples, and recent soak reports for the operator dashboard
- The supervised stack now keeps a public webhook tunnel alive and surfaces the live callback URL through Kick integration status

Provider behavior:

- Uses OpenAI mode when `OPENAI_API_KEY` is available
- Uses `STREAM_AGENT_MODEL` if set, otherwise `OPENAI_MODEL`, otherwise `gpt-4.1-mini`
- Falls back to mock replies automatically if the OpenAI request fails
- The built-in persona is a sharp, darkly funny live host rather than a coding assistant
- Voice currently uses the browser speech engine inside the Dazzle stage (`browser-stage`)
- Browser-stage voice now supports `replace` for immediate interrupt and `enqueue` for queued playback behind the active utterance
- Provider-hosted voice abstraction now exists for `cartesia-bytes`; when `CARTESIA_API_KEY` is missing or synthesis fails, the bridge falls back to `browser-stage`
- Cartesia defaults use `sonic-2` plus the official quickstart sample voice ID unless `CARTESIA_MODEL_ID` or `CARTESIA_VOICE_ID` are set

Important limitation:

- The bridge can now read Kick chat and respond on-screen
- Voice playback now drives stage-side timing plus viseme-style mouth cues for both browser-stage speech and provider audio payloads, but phoneme-accurate visemes and final provider quality are still separate follow-up work
- It still cannot post the reply text back into Kick chat because the current Dazzle setup uses a custom RTMP destination and `dazzle s chat send` requires a native connected account
- Official Kick OAuth, webhook verification, and chat-send scaffolding now exist in the companion server, but they still need real `KICK_CLIENT_ID`, `KICK_CLIENT_SECRET`, `KICK_REDIRECT_URI`, and public webhook deployment to replace the temporary unofficial reader end-to-end
- A supervised tunnel now provides the public webhook deployment piece automatically for local development; the remaining official Kick blocker is app credentials

## Controlled Soak Validation

```powershell
node .\soak-check.mjs
```

This run:

- queues real proof commands through the operator API
- polls `/api/stream-bot/health` and `/api/stream-bot/state`
- fails if the heartbeat goes stale, services stop, or stale claimed commands appear
- writes a JSON report into `logs\`
- stores the latest report in the shared `observability` snapshot for the dashboard

## Local Smoke Test

```powershell
npx playwright test --config .\playwright.stage.config.cjs --reporter=line --workers=1
```

This verifies:

- full-screen mascot layout
- sleeping default state
- chat wake-up behavior
- mood rendering
- latest viewer-intake overlay behavior
- renderer canvas presence
- persistence across reload
- reset behavior

## Supported Live Events

All events below are sent with `dazzle -s signal-desk s ev e <event> '<json>'`.

### `avatar`

```powershell
dazzle -s signal-desk s ev e avatar '{\"mood\":\"excited\",\"expression\":\"excited\",\"note\":\"Crowd is hyped\"}'
```

### `speech`

```powershell
dazzle -s signal-desk s ev e speech '{\"speaker\":\"agent\",\"text\":\"Chat is too quiet. Somebody say something regrettable.\",\"mood\":\"talking\"}'
```

### `chat`

```powershell
dazzle -s signal-desk s ev e chat '{\"user\":\"viewer42\",\"message\":\"Can you make it neon?\",\"chip\":\"Live\"}'
```

### `status`

```powershell
dazzle -s signal-desk s ev e status '{\"label\":\"thinking\",\"detail\":\"Replying live\",\"mood\":\"thinking\",\"note\":\"Reading chat\"}'
```

### `theme`

```powershell
dazzle -s signal-desk s ev e theme '{\"face\":\"#8f92d9\",\"accent\":\"#93ff67\",\"glow\":\"#d3c7ff\",\"ink\":\"#16171d\"}'
```

### `voice`

```powershell
dazzle -s signal-desk s ev e voice '{\"action\":\"configure\",\"enabled\":true,\"provider\":\"browser-stage\",\"deliveryMode\":\"replace\",\"preferredVoice\":\"\",\"rate\":1,\"pitch\":1,\"volume\":1}'
dazzle -s signal-desk s ev e voice '{\"action\":\"replace\",\"requestId\":101,\"text\":\"Voice check from the stage.\",\"provider\":\"browser-stage\",\"rate\":1,\"pitch\":1,\"volume\":1}'
dazzle -s signal-desk s ev e voice '{\"action\":\"enqueue\",\"requestId\":102,\"text\":\"This line waits behind the current one.\",\"provider\":\"browser-stage\",\"rate\":1,\"pitch\":1,\"volume\":1}'
dazzle -s signal-desk s ev e voice '{\"action\":\"configure\",\"enabled\":true,\"provider\":\"cartesia-bytes\",\"fallbackProvider\":\"browser-stage\",\"deliveryMode\":\"replace\",\"preferredVoice\":\"694f9389-aac1-45b6-b726-9d9369183238\",\"rate\":1,\"pitch\":1,\"volume\":1}'
```

### `hydrate`

```powershell
dazzle -s signal-desk s ev e hydrate '{\"speech\":{\"speaker\":\"agent\",\"text\":\"Hydrated state loaded.\"}}'
```

### `reset`

```powershell
dazzle -s signal-desk s ev e reset '{}'
```

## Keyboard Shortcuts

- `1` idle
- `2` thinking
- `3` talking
- `4` sleeping
- `5` excited
- `6` angry
- `7` sad
- `r` reset
