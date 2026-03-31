# Open Face for Dazzle

Full-screen reactive Dazzle avatar for live entertainer-style streams on Kick. The purple face fills the entire stage, wakes on chat activity, reacts with moods and captions, and returns to sleep after `240` seconds of inactivity.

## Files

- `index.html` - full-screen face stage markup
- `styles.css` - face geometry, overlay styling, emotion themes
- `app.js` - runtime state, inactivity timer, event handling
- `agent-bridge.mjs` - local operator/agent bridge
- `smoke.spec.js` - local browser validation
- `run-stage.cmd` - starts or syncs the Dazzle stage
- `run-agent.cmd` - starts the local agent bridge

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
- `/status <label> | <detail>`
- `/chat <user> | <message>`

Provider behavior:

- Uses OpenAI mode when `OPENAI_API_KEY` is available
- Uses `STREAM_AGENT_MODEL` if set, otherwise `OPENAI_MODEL`, otherwise `gpt-4.1-mini`
- Falls back to mock replies automatically if the OpenAI request fails
- The built-in persona is a sharp, darkly funny live host rather than a coding assistant

Important limitation:

- The bridge can now read Kick chat and respond on-screen
- It still cannot post the reply text back into Kick chat because the current Dazzle setup uses a custom RTMP destination and `dazzle s chat send` requires a native connected account

## Local Smoke Test

```powershell
npx playwright test smoke.spec.js --reporter=line --workers=1
```

This verifies:

- full-screen face layout
- sleeping default state
- chat wake-up behavior
- mood rendering
- latest viewer-intake overlay behavior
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
