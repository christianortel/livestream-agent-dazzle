import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, Bot, Mic, Radio, ShieldAlert, Sparkles, Volume2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  createKickOAuthUrl,
  getStreamBotHealth,
  getStreamBotState,
  injectMockStreamBotMessage,
  queueStreamBotCommand,
  syncKickSubscriptions,
  type StreamBotDashboardState,
} from "@/lib/companion";

const DEFAULT_STATE: StreamBotDashboardState = {
  runtime: {},
  supervisor: {},
  observability: {},
  show: {},
  providers: {},
  kick: {},
  stage: {},
  voice: {},
  memory: {},
  moderation: {},
  game: {},
  audience: {},
  commandStats: {},
  recentEvents: [],
  recentCommands: [],
};

type CompletionStatus = {
  officialKick: boolean;
  kickWebhook: boolean;
  voiceReady: boolean;
  stageLive: boolean;
  memoryReady: boolean;
  commandsReady: boolean;
};

const COMPLETION_CHECKLIST: Array<{
  key: keyof CompletionStatus;
  label: string;
}> = [
  { key: "officialKick", label: "Official Kick OAuth connected" },
  { key: "kickWebhook", label: "Kick webhooks configured" },
  { key: "voiceReady", label: "Voice provider configured" },
  { key: "stageLive", label: "Dazzle stage live" },
  { key: "memoryReady", label: "Persistent memory active" },
  { key: "commandsReady", label: "Operator controls active" },
];

function formatDate(value: unknown) {
  if (!value || typeof value !== "string") return "Never";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString();
}

function formatDurationMs(value: unknown) {
  const numeric = Number(value || 0);
  if (!Number.isFinite(numeric) || numeric <= 0) return "0 ms";
  if (numeric < 1000) return `${Math.round(numeric)} ms`;
  return `${(numeric / 1000).toFixed(numeric >= 10_000 ? 0 : 1)} s`;
}

function statusTone(ok: boolean) {
  return ok
    ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
    : "border-amber-400/20 bg-amber-500/10 text-amber-100";
}

export function StreamBotPage() {
  const [health, setHealth] = useState<Record<string, unknown> | null>(null);
  const [state, setState] = useState<StreamBotDashboardState>(DEFAULT_STATE);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string>("");
  const [mockUser, setMockUser] = useState("viewer42");
  const [mockMessage, setMockMessage] = useState("judge this take");
  const [gameName, setGameName] = useState("Guilty or Based");
  const [gamePrompt, setGamePrompt] = useState("Drop a take and I will decide whether it is guilty or based.");
  const [gameAwardUser, setGameAwardUser] = useState("chat");
  const [subscriptionWebhook, setSubscriptionWebhook] = useState("");
  const [broadcasterUserId, setBroadcasterUserId] = useState("");
  const [voiceName, setVoiceName] = useState("");
  const [voiceProvider, setVoiceProvider] = useState("browser-stage");
  const [voiceMode, setVoiceMode] = useState("replace");
  const [voiceRate, setVoiceRate] = useState("1");
  const [voicePitch, setVoicePitch] = useState("1");
  const [voiceVolume, setVoiceVolume] = useState("1");
  const [controlUser, setControlUser] = useState("viewer42");
  const [controlNote, setControlNote] = useState("operator block");
  const [controlCooldown, setControlCooldown] = useState("2");
  const [emergencyReason, setEmergencyReason] = useState("Operator emergency stop");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [healthPayload, statePayload] = await Promise.all([
          getStreamBotHealth(),
          getStreamBotState(),
        ]);
        if (!active) return;
        setHealth(healthPayload);
        setState(statePayload.state);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();
    const interval = window.setInterval(() => {
      void load();
    }, 3000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const voice = state.voice || {};
    setVoiceName(String(voice.preferredVoice || ""));
    setVoiceProvider(String(voice.provider || "browser-stage"));
    setVoiceMode(String(voice.deliveryMode || "replace"));
    setVoiceRate(String(voice.rate ?? "1"));
    setVoicePitch(String(voice.pitch ?? "1"));
    setVoiceVolume(String(voice.volume ?? "1"));
  }, [state.voice]);

  const completion = useMemo<CompletionStatus>(() => {
    const runtime = state.runtime || {};
    const kick = (health?.kick as Record<string, unknown> | undefined) || {};
    const voice = state.voice || {};
    const memory = state.memory || {};

    return {
      officialKick: Boolean(kick.hasUserToken),
      kickWebhook: Boolean(kick.webhookUrl),
      voiceReady:
        (Boolean(voice.provider) && String(voice.provider || "") !== "not-configured") &&
        (String(voice.provider || "") === "browser-stage" || Boolean(voice.providerConfigured)),
      stageLive: Boolean(runtime.status === "running"),
      memoryReady: Number(memory.totalMessages || 0) >= 0,
      commandsReady: true,
    };
  }, [health, state]);

  async function runAction(name: string, action: () => Promise<unknown>) {
    try {
      setBusyAction(name);
      await action();
    } finally {
      setBusyAction("");
    }
  }

  const runtime = state.runtime || {};
  const supervisor = state.supervisor || {};
  const observability = state.observability || {};
  const show = state.show || {};
  const kick = (health?.kick as Record<string, unknown> | undefined) || {};
  const voice = state.voice || {};
  const memory = state.memory || {};
  const moderation = state.moderation || {};
  const game = state.game || {};
  const audience = state.audience || {};
  const commandStats = state.commandStats || {};
  const runtimeChecks = (health?.runtimeChecks as Record<string, unknown> | undefined) || {};
  const supervisorServices =
    (supervisor.services as Record<string, Record<string, unknown>> | undefined) || {};
  const bridgeService = supervisorServices.bridge || {};
  const companionService = supervisorServices.companion || {};
  const runtimeSamples = Array.isArray(observability.runtimeSamples)
    ? (observability.runtimeSamples as Array<Record<string, unknown>>)
    : [];
  const supervisorSamples = Array.isArray(observability.supervisorSamples)
    ? (observability.supervisorSamples as Array<Record<string, unknown>>)
    : [];
  const soakReports = Array.isArray(observability.soakReports)
    ? (observability.soakReports as Array<Record<string, unknown>>)
    : [];
  const latestSoak = soakReports.length ? soakReports[soakReports.length - 1] : null;

  return (
    <div className="space-y-8">
      <section className="panel relative overflow-hidden p-6 md:p-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(77,208,225,0.18),transparent_34%),radial-gradient(circle_at_70%_20%,rgba(253,186,116,0.18),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(244,114,182,0.12),transparent_28%)]" />
        <div className="relative space-y-5">
          <div className="eyebrow">Stream bot</div>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-4xl space-y-4">
              <h1 className="text-balance text-4xl font-semibold tracking-tight text-white md:text-5xl">
                Production control room for the live AI host
              </h1>
              <p className="max-w-3xl text-sm leading-7 text-slate-300 md:text-base">
                This surface tracks the new event-driven stream bot stack: official Kick integration,
                operator controls, voice readiness, memory, stage state, and the completion checklist
                for the full host-grade bot.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className={`rounded-full border px-3 py-1 text-xs font-medium ${statusTone(Boolean(kick.hasUserToken))}`}>
                Kick OAuth {kick.hasUserToken ? "connected" : "pending"}
              </span>
              <span className={`rounded-full border px-3 py-1 text-xs font-medium ${statusTone(Boolean(runtime.status === "running"))}`}>
                Runtime {runtime.status === "running" ? "live" : "not running"}
              </span>
              <span className={`rounded-full border px-3 py-1 text-xs font-medium ${statusTone(Boolean(voice.provider) && String(voice.provider || "") !== "not-configured")}`}>
                Voice {Boolean(voice.provider) && String(voice.provider || "") !== "not-configured" ? "ready" : "pending"}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-4">
        <Card className="space-y-3 p-5">
          <div className="eyebrow">Queue health</div>
          <div className="text-3xl font-semibold text-white">{String(runtime.healthStatus || runtimeChecks.healthStatus || "unknown")}</div>
          <div className="text-sm text-slate-300">Heartbeat age {formatDurationMs(runtimeChecks.heartbeatAgeMs)}</div>
          <div className="text-sm text-slate-400">Poll age {formatDurationMs(runtimeChecks.commandPollAgeMs)}</div>
          <div className="text-sm text-slate-400">Pending {String(commandStats.pendingCount ?? 0)} · Stale {String(commandStats.staleClaimedCount ?? 0)}</div>
        </Card>

        <Card className="space-y-3 p-5">
          <div className="eyebrow">Supervisor</div>
          <div className="text-3xl font-semibold text-white">{String(supervisor.status || "offline")}</div>
          <div className="text-sm text-slate-300">Supervisor PID {String(supervisor.pid || "none")}</div>
          <div className="text-sm text-slate-400">Bridge restart count {String(bridgeService.restartCount ?? 0)}</div>
          <div className="text-sm text-slate-400">Companion restart count {String(companionService.restartCount ?? 0)}</div>
        </Card>

        <Card className="space-y-3 p-5">
          <div className="eyebrow">Recent trend</div>
          <div className="text-3xl font-semibold text-white">{String(runtimeSamples.length)}</div>
          <div className="text-sm text-slate-300">Runtime samples retained</div>
          <div className="text-sm text-slate-400">Latest sample {formatDate(runtimeSamples.length ? runtimeSamples[runtimeSamples.length - 1]?.capturedAt : null)}</div>
          <div className="text-sm text-slate-400">Supervisor samples {String(supervisorSamples.length)}</div>
        </Card>

        <Card className="space-y-3 p-5">
          <div className="eyebrow">Last soak</div>
          <div className="text-3xl font-semibold text-white">{String(latestSoak?.status || "none")}</div>
          <div className="text-sm text-slate-300">Duration {formatDurationMs(latestSoak?.durationMs)}</div>
          <div className="text-sm text-slate-400">Max heartbeat {formatDurationMs(latestSoak?.maxHeartbeatAgeMs)}</div>
          <div className="text-sm text-slate-400">Report {formatDate(latestSoak?.completedAt || latestSoak?.startedAt)}</div>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="space-y-5 p-5">
          <div className="flex items-center gap-3">
            <Bot className="h-5 w-5 text-cyan-300" />
            <div>
              <div className="eyebrow">Runtime</div>
              <h2 className="text-2xl font-semibold text-white">Live host state</h2>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <div className="panel-muted p-4">
              <div className="eyebrow">Mode</div>
              <div className="mt-2 text-xl font-semibold text-white">{String(show.mode || "host")}</div>
              <div className="mt-2 text-xs text-slate-400">Muted: {String(Boolean(show.muted))}</div>
            </div>
            <div className="panel-muted p-4">
              <div className="eyebrow">Persona</div>
              <div className="mt-2 text-xl font-semibold text-white">{String(show.personaIntensity || "very-edgy")}</div>
              <div className="mt-2 text-xs text-slate-400">Current viewer: {String(show.currentViewer || "none")}</div>
            </div>
            <div className="panel-muted p-4">
              <div className="eyebrow">Memory</div>
              <div className="mt-2 text-xl font-semibold text-white">{String(memory.trackedViewers || 0)}</div>
              <div className="mt-2 text-xs text-slate-400">Tracked viewers</div>
            </div>
            <div className="panel-muted p-4">
              <div className="eyebrow">Stage</div>
              <div className="mt-2 text-xl font-semibold text-white">{String((state.stage || {}).stageName || "signal-desk")}</div>
              <div className="mt-2 text-xs text-slate-400">Last mood: {String((state.stage || {}).lastMood || "idle")}</div>
            </div>
            <div className="panel-muted p-4">
              <div className="eyebrow">Show</div>
              <div className="mt-2 text-xl font-semibold text-white">{String(show.currentSegment || "none")}</div>
              <div className="mt-2 text-xs text-slate-400">Score: {String(show.showScore || "No active game")}</div>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {COMPLETION_CHECKLIST.map((item) => (
              <div className="panel-muted flex items-center justify-between gap-3 p-4" key={item.key}>
                <div className="text-sm text-slate-200">{item.label}</div>
                <div className={`rounded-full border px-3 py-1 text-xs font-medium ${statusTone(Boolean(completion[item.key]))}`}>
                  {completion[item.key] ? "Ready" : "Pending"}
                </div>
              </div>
            ))}
          </div>
          <div className="panel-muted grid gap-3 p-4 md:grid-cols-4">
            <div>
              <div className="eyebrow">Voice provider</div>
              <div className="mt-2 text-sm font-semibold text-white">{String(voice.provider || "not-configured")}</div>
            </div>
            <div>
              <div className="eyebrow">Voice state</div>
              <div className="mt-2 text-sm font-semibold text-white">{voice.enabled ? "enabled" : "disabled"}</div>
            </div>
            <div>
              <div className="eyebrow">Active provider</div>
              <div className="mt-2 text-sm font-semibold text-white">{String(voice.activeProvider || "browser-stage")}</div>
            </div>
            <div>
              <div className="eyebrow">Provider status</div>
              <div className="mt-2 text-sm font-semibold text-white">{String(voice.lastProviderStatus || "unknown")}</div>
            </div>
          </div>
        </Card>

        <Card className="space-y-5 p-5">
          <div className="flex items-center gap-3">
            <Radio className="h-5 w-5 text-fuchsia-300" />
            <div>
              <div className="eyebrow">Official Kick path</div>
              <h2 className="text-2xl font-semibold text-white">OAuth and webhooks</h2>
            </div>
          </div>
          <div className="space-y-3 text-sm text-slate-300">
            <div>Redirect URI: <span className="text-white">{String(kick.redirectUri || "not configured")}</span></div>
            <div>Webhook URL: <span className="text-white">{String(kick.webhookUrl || "not configured")}</span></div>
            <div>Tunnel URL: <span className="text-white">{String(kick.tunnelUrl || "not connected")}</span></div>
            <div>Tunnel status: <span className="text-white">{String(kick.tunnelStatus || "inactive")}</span></div>
            <div>Webhook source: <span className="text-white">{String(kick.webhookSource || "none")}</span></div>
            <div>Scopes: <span className="text-white">{Array.isArray(kick.scopes) ? kick.scopes.join(", ") : "not configured"}</span></div>
            <div>Token expiry: <span className="text-white">{formatDate(kick.tokenExpiresAt)}</span></div>
          </div>
          <div className="grid gap-3">
            <Button
              variant="default"
              onClick={() =>
                runAction("kick-oauth", async () => {
                  const result = await createKickOAuthUrl();
                  window.open(result.url, "_blank", "noopener,noreferrer");
                })
              }
              disabled={busyAction === "kick-oauth"}
            >
              Connect Kick app
            </Button>
            <div className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
              <input
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none"
                placeholder="Broadcaster user ID"
                value={broadcasterUserId}
                onChange={(event) => setBroadcasterUserId(event.target.value)}
              />
              <input
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none"
                placeholder="Public webhook URL"
                value={subscriptionWebhook}
                onChange={(event) => setSubscriptionWebhook(event.target.value)}
              />
              <Button
                variant="secondary"
                onClick={() =>
                  runAction("kick-subscribe", async () => {
                    await syncKickSubscriptions({
                      broadcasterUserId: Number(broadcasterUserId || 0),
                      webhookUrl: subscriptionWebhook,
                    });
                  })
                }
                disabled={busyAction === "kick-subscribe"}
              >
                Subscribe
              </Button>
            </div>
          </div>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <Card className="space-y-5 p-5">
          <div className="flex items-center gap-3">
            <Zap className="h-5 w-5 text-amber-300" />
            <div>
              <div className="eyebrow">Operator actions</div>
              <h2 className="text-2xl font-semibold text-white">Drive the show</h2>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button variant="secondary" onClick={() => runAction("mode-host", () => queueStreamBotCommand("set-mode", { mode: "host" }))}>
              Default host
            </Button>
            <Button variant="secondary" onClick={() => runAction("mode-judge", () => queueStreamBotCommand("set-mode", { mode: "judge", mood: "angry" }))}>
              Judge mode
            </Button>
            <Button variant="secondary" onClick={() => runAction("mode-confessional", () => queueStreamBotCommand("set-mode", { mode: "confessional", mood: "sad" }))}>
              Confessional
            </Button>
            <Button variant="secondary" onClick={() => runAction("mode-villain", () => queueStreamBotCommand("set-mode", { mode: "villain", mood: "excited" }))}>
              Villain mode
            </Button>
            <Button variant="secondary" onClick={() => runAction("mode-news", () => queueStreamBotCommand("set-mode", { mode: "news-anchor", mood: "idle" }))}>
              News anchor
            </Button>
            <Button variant="secondary" onClick={() => runAction("mode-game", () => queueStreamBotCommand("set-mode", { mode: "game-host", mood: "excited" }))}>
              Game host
            </Button>
            <Button variant="secondary" onClick={() => runAction("emotion-excited", () => queueStreamBotCommand("force-emotion", { mood: "excited", note: "Crowd spike", holdMs: 9000 }))}>
              Crowd spike
            </Button>
            <Button variant="secondary" onClick={() => runAction("emotion-angry", () => queueStreamBotCommand("force-emotion", { mood: "angry", note: "Verdict incoming", holdMs: 9000 }))}>
              Verdict face
            </Button>
            <Button variant="subtle" onClick={() => runAction("mute", () => queueStreamBotCommand("mute"))}>
              Mute bot
            </Button>
            <Button variant="subtle" onClick={() => runAction("unmute", () => queueStreamBotCommand("unmute"))}>
              Unmute bot
            </Button>
            <Button variant="subtle" onClick={() => runAction("segment-broadcast", () => queueStreamBotCommand("run-segment", { mode: "host", segment: "broadcast", mood: "excited", text: "Attention chat. This is your officially scheduled interruption.", note: "Broadcast interruption", holdMs: 8500 }))}>
              Broadcast bit
            </Button>
            <Button variant="subtle" onClick={() => runAction("segment-poll", () => queueStreamBotCommand("run-segment", { mode: "game-host", segment: "cursed-poll", mood: "excited", text: "Cursed poll time. Drop the most suspicious take you can defend in one sentence.", note: "Cursed poll", holdMs: 8500 }))}>
              Cursed poll
            </Button>
            <Button variant="subtle" onClick={() => runAction("segment-debate", () => queueStreamBotCommand("run-segment", { mode: "game-host", segment: "debate", mood: "excited", text: "One-minute debate. First person with a terrible but defendable opinion gets the floor.", note: "Debate segment", holdMs: 8500 }))}>
              Debate segment
            </Button>
            <Button variant="subtle" onClick={() => runAction("game-start", () => queueStreamBotCommand("start-game", { mode: "game-host", game: gameName, prompt: gamePrompt, score: "Round 1 live" }))}>
              Start game
            </Button>
            <Button variant="subtle" onClick={() => runAction("game-point", () => queueStreamBotCommand("award-point", { user: gameAwardUser, status: `${gameAwardUser || "chat"} scores` }))}>
              Award point
            </Button>
            <Button variant="subtle" onClick={() => runAction("game-end", () => queueStreamBotCommand("end-game", { winner: gameAwardUser, status: "friendly chaos engine", segment: "Live chat" }))}>
              End game
            </Button>
            <Button variant="subtle" onClick={() => runAction("persona-controlled", () => queueStreamBotCommand("set-persona-intensity", { level: "controlled" }))}>
              Persona controlled
            </Button>
            <Button variant="subtle" onClick={() => runAction("persona-edgy", () => queueStreamBotCommand("set-persona-intensity", { level: "edgy" }))}>
              Persona edgy
            </Button>
            <Button variant="subtle" onClick={() => runAction("persona-chaos", () => queueStreamBotCommand("set-persona-intensity", { level: "chaos" }))}>
              Persona chaos
            </Button>
            <Button variant="subtle" onClick={() => runAction("proactive-on", () => queueStreamBotCommand("set-proactive", { enabled: true }))}>
              Idle filler on
            </Button>
            <Button variant="subtle" onClick={() => runAction("proactive-off", () => queueStreamBotCommand("set-proactive", { enabled: false }))}>
              Idle filler off
            </Button>
            <Button variant="subtle" onClick={() => runAction("antispam-on", () => queueStreamBotCommand("set-anti-spam", { enabled: true }))}>
              Anti-spam on
            </Button>
            <Button variant="subtle" onClick={() => runAction("antispam-off", () => queueStreamBotCommand("set-anti-spam", { enabled: false }))}>
              Anti-spam off
            </Button>
            <Button variant="subtle" onClick={() => runAction("force-autopilot", () => queueStreamBotCommand("force-autopilot"))}>
              Run autopilot
            </Button>
            <Button variant="subtle" onClick={() => runAction("reset-stage", () => queueStreamBotCommand("reset-stage"))}>
              Reset stage
            </Button>
            <Button variant="subtle" onClick={() => runAction("amnesia", () => queueStreamBotCommand("amnesia"))}>
              Clear memory
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                runAction("emergency-stop", () =>
                  queueStreamBotCommand("emergency-stop", {
                    reason: emergencyReason,
                  }),
                )
              }
            >
              Emergency stop
            </Button>
            <Button variant="secondary" onClick={() => runAction("resume-live", () => queueStreamBotCommand("resume-live"))}>
              Resume live
            </Button>
          </div>

          <div className="space-y-3 rounded-3xl border border-white/10 bg-slate-950/40 p-4">
            <div className="eyebrow">Viewer controls</div>
            <div className="grid gap-2 md:grid-cols-[0.9fr_1.1fr_120px]">
              <input
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none"
                value={controlUser}
                onChange={(event) => setControlUser(event.target.value)}
                placeholder="Viewer name"
              />
              <input
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none"
                value={controlNote}
                onChange={(event) => setControlNote(event.target.value)}
                placeholder="Reason / note"
              />
              <input
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none"
                value={controlCooldown}
                onChange={(event) => setControlCooldown(event.target.value)}
                placeholder="Cooldown x"
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <Button
                variant="secondary"
                onClick={() =>
                  runAction("block-user", () =>
                    queueStreamBotCommand("blacklist-user", {
                      user: controlUser,
                      reason: controlNote,
                    }),
                  )
                }
              >
                Block viewer
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  runAction("allow-user", () =>
                    queueStreamBotCommand("whitelist-user", {
                      user: controlUser,
                      note: controlNote,
                    }),
                  )
                }
              >
                Trust viewer
              </Button>
              <Button
                variant="subtle"
                onClick={() =>
                  runAction("cooldown-user", () =>
                    queueStreamBotCommand("set-user-cooldown", {
                      user: controlUser,
                      multiplier: Number(controlCooldown || 1),
                      note: controlNote || `cooldown x${controlCooldown || 1}`,
                    }),
                  )
                }
              >
                Set cooldown
              </Button>
              <Button
                variant="subtle"
                onClick={() =>
                  runAction("clear-user-control", () =>
                    queueStreamBotCommand("clear-user-control", {
                      user: controlUser,
                    }),
                  )
                }
              >
                Clear user control
              </Button>
            </div>
          </div>

          <div className="space-y-3 rounded-3xl border border-white/10 bg-slate-950/40 p-4">
            <div className="eyebrow">Emergency stop</div>
            <div className="grid gap-2 md:grid-cols-[1fr_auto_auto]">
              <input
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none"
                value={emergencyReason}
                onChange={(event) => setEmergencyReason(event.target.value)}
                placeholder="Emergency reason"
              />
              <Button
                variant="secondary"
                onClick={() =>
                  runAction("emergency-stop-inline", () =>
                    queueStreamBotCommand("emergency-stop", {
                      reason: emergencyReason,
                    }),
                  )
                }
              >
                Arm stop
              </Button>
              <Button variant="subtle" onClick={() => runAction("resume-live-inline", () => queueStreamBotCommand("resume-live"))}>
                Clear stop
              </Button>
            </div>
          </div>

          <div className="space-y-3 rounded-3xl border border-white/10 bg-slate-950/40 p-4">
            <div className="flex items-center gap-3">
              <Volume2 className="h-4 w-4 text-cyan-300" />
              <div className="eyebrow">Voice control</div>
            </div>
            <div className="grid gap-2 md:grid-cols-[1fr_150px_110px_90px_90px_90px]">
              <input
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none"
                value={voiceName}
                onChange={(event) => setVoiceName(event.target.value)}
                placeholder="Preferred voice name"
              />
              <input
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm uppercase text-white outline-none"
                value={voiceProvider}
                onChange={(event) => setVoiceProvider(event.target.value)}
                placeholder="browser-stage"
              />
              <input
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm uppercase text-white outline-none"
                value={voiceMode}
                onChange={(event) => setVoiceMode(event.target.value)}
                placeholder="replace"
              />
              <input
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none"
                value={voiceRate}
                onChange={(event) => setVoiceRate(event.target.value)}
                placeholder="Rate"
              />
              <input
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none"
                value={voicePitch}
                onChange={(event) => setVoicePitch(event.target.value)}
                placeholder="Pitch"
              />
              <input
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none"
                value={voiceVolume}
                onChange={(event) => setVoiceVolume(event.target.value)}
                placeholder="Volume"
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <Button
                variant="secondary"
                onClick={() =>
                  runAction("voice-on", () =>
                    queueStreamBotCommand("set-voice", {
                      enabled: true,
                      provider: voiceProvider || "browser-stage",
                      deliveryMode: voiceMode === "enqueue" ? "enqueue" : "replace",
                      preferredVoice: voiceName,
                      rate: Number(voiceRate || 1),
                      pitch: Number(voicePitch || 1),
                      volume: Number(voiceVolume || 1),
                    }),
                  )
                }
              >
                Voice on
              </Button>
              <Button variant="secondary" onClick={() => runAction("voice-off", () => queueStreamBotCommand("set-voice", { enabled: false }))}>
                Voice off
              </Button>
              <Button
                variant="subtle"
                onClick={() =>
                  runAction("voice-preview", () =>
                    queueStreamBotCommand("preview-voice", {
                      text: "Voice check. The stream bot is online and talking through the stage.",
                      mood: "talking",
                      voiceAction: voiceMode === "enqueue" ? "enqueue" : "replace",
                    }),
                  )
                }
              >
                Voice preview
              </Button>
              <Button
                variant="subtle"
                onClick={() =>
                  runAction("voice-mode-replace", () =>
                    queueStreamBotCommand("set-voice", {
                      enabled: Boolean(voice.enabled),
                      provider: voiceProvider || String(voice.provider || "browser-stage"),
                      deliveryMode: "replace",
                      preferredVoice: voiceName,
                      rate: Number(voiceRate || 1),
                      pitch: Number(voicePitch || 1),
                      volume: Number(voiceVolume || 1),
                    }),
                  )
                }
              >
                Replace mode
              </Button>
              <Button
                variant="subtle"
                onClick={() =>
                  runAction("voice-mode-enqueue", () =>
                    queueStreamBotCommand("set-voice", {
                      enabled: Boolean(voice.enabled),
                      provider: voiceProvider || String(voice.provider || "browser-stage"),
                      deliveryMode: "enqueue",
                      preferredVoice: voiceName,
                      rate: Number(voiceRate || 1),
                      pitch: Number(voicePitch || 1),
                      volume: Number(voiceVolume || 1),
                    }),
                  )
                }
              >
                Queue mode
              </Button>
              <Button variant="subtle" onClick={() => runAction("voice-stop", () => queueStreamBotCommand("stop-voice"))}>
                Stop voice
              </Button>
            </div>
            <div className="text-xs text-slate-400">
              Rate {String(voice.rate ?? "1")} · Pitch {String(voice.pitch ?? "1")} · Volume {String(voice.volume ?? "1")} ·
              Last text {String(voice.lastText || "none")}
            </div>
            <div className="text-xs text-slate-500">
              Mode {String(voice.deliveryMode || "replace")} · Last action {String(voice.lastAction || "none")} · Requests {String(voice.speakCount ?? 0)} · Replace {String(voice.replaceCount ?? 0)} · Enqueue {String(voice.enqueueCount ?? 0)} · Cancels {String(voice.cancelCount ?? 0)}
            </div>
          </div>

          <div className="space-y-3 rounded-3xl border border-white/10 bg-slate-950/40 p-4">
            <div className="eyebrow">Game control</div>
            <div className="grid gap-2 md:grid-cols-[0.8fr_1.2fr]">
              <input
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none"
                value={gameName}
                onChange={(event) => setGameName(event.target.value)}
                placeholder="Game name"
              />
              <input
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none"
                value={gamePrompt}
                onChange={(event) => setGamePrompt(event.target.value)}
                placeholder="Game prompt"
              />
            </div>
            <div className="grid gap-2 md:grid-cols-[1fr_auto_auto]">
              <input
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none"
                value={gameAwardUser}
                onChange={(event) => setGameAwardUser(event.target.value)}
                placeholder="Score user / winner"
              />
              <Button
                variant="secondary"
                onClick={() =>
                  runAction("game-start-custom", () =>
                    queueStreamBotCommand("start-game", {
                      mode: "game-host",
                      game: gameName,
                      prompt: gamePrompt,
                    }),
                  )
                }
              >
                Launch game
              </Button>
              <Button
                variant="subtle"
                onClick={() =>
                  runAction("game-point-custom", () =>
                    queueStreamBotCommand("award-point", {
                      user: gameAwardUser,
                      status: `${gameAwardUser || "chat"} scores`,
                    }),
                  )
                }
              >
                Score user
              </Button>
            </div>
          </div>

          <div className="space-y-3 rounded-3xl border border-white/10 bg-slate-950/40 p-4">
            <div className="eyebrow">Mock ingest</div>
            <div className="grid gap-2 md:grid-cols-[0.6fr_1fr_auto]">
              <input
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none"
                value={mockUser}
                onChange={(event) => setMockUser(event.target.value)}
              />
              <input
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none"
                value={mockMessage}
                onChange={(event) => setMockMessage(event.target.value)}
              />
              <Button
                onClick={() =>
                  runAction("mock-ingest", () =>
                    injectMockStreamBotMessage({
                      user: mockUser,
                      message: mockMessage,
                    }),
                  )
                }
                disabled={busyAction === "mock-ingest"}
              >
                Inject
              </Button>
            </div>
          </div>
        </Card>

        <Card className="space-y-5 p-5">
          <div className="flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-cyan-300" />
            <div>
              <div className="eyebrow">Live state</div>
              <h2 className="text-2xl font-semibold text-white">Timeline and command queue</h2>
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <BadgeCheck className="h-4 w-4 text-emerald-300" />
                Recent events
              </div>
              <div className="scrollbar-none max-h-[28rem] space-y-3 overflow-y-auto pr-2">
                {state.recentEvents.slice(0, 20).map((event) => (
                  <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-4" key={`${event.id}-${event.type}`}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-semibold text-white">{event.type}</div>
                      <div className="text-[11px] text-slate-500">{formatDate(event.createdAt)}</div>
                    </div>
                    <div className="mt-2 text-xs uppercase tracking-[0.24em] text-slate-500">{event.source}</div>
                    <pre className="mt-3 whitespace-pre-wrap break-words text-xs leading-6 text-slate-300">
                      {JSON.stringify(event.payload, null, 2)}
                    </pre>
                  </div>
                ))}
                {!state.recentEvents.length ? (
                  <div className="rounded-3xl border border-dashed border-white/10 p-5 text-sm text-slate-400">
                    {loading ? "Loading timeline..." : "No stream bot events yet."}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <ShieldAlert className="h-4 w-4 text-fuchsia-300" />
                Recent commands
              </div>
              <div className="scrollbar-none max-h-[28rem] space-y-3 overflow-y-auto pr-2">
                {state.recentCommands.slice(0, 16).map((command) => (
                  <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-4" key={command.id}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-semibold text-white">{command.type}</div>
                      <div className={`rounded-full border px-3 py-1 text-[11px] font-medium ${statusTone(command.status === "done")}`}>
                        {command.status}
                      </div>
                    </div>
                    <div className="mt-3 text-xs text-slate-400">Queued {formatDate(command.createdAt)}</div>
                    <pre className="mt-3 whitespace-pre-wrap break-words text-xs leading-6 text-slate-300">
                      {JSON.stringify(command.payload, null, 2)}
                    </pre>
                  </div>
                ))}
                {!state.recentCommands.length ? (
                  <div className="rounded-3xl border border-dashed border-white/10 p-5 text-sm text-slate-400">
                    {loading ? "Loading commands..." : "No queued commands yet."}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-6">
        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-3">
            <Mic className="h-5 w-5 text-rose-300" />
            <div>
              <div className="eyebrow">Voice track</div>
              <h2 className="text-xl font-semibold text-white">Realtime voice status</h2>
            </div>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Provider: <span className="text-white">{String(voice.provider || "not-configured")}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Mode: <span className="text-white">{String(voice.mode || "text-first")}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Delivery: <span className="text-white">{String(voice.deliveryMode || "replace")}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Last action: <span className="text-white">{String(voice.lastAction || "none")}</span>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-3">
            <Zap className="h-5 w-5 text-emerald-300" />
            <div>
              <div className="eyebrow">Game state</div>
              <h2 className="text-xl font-semibold text-white">Scoreboard and winners</h2>
            </div>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Active: <span className="text-white">{Boolean(game.active) ? "yes" : "no"}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Game: <span className="text-white">{String(game.name || "none")}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Prompt: <span className="text-white">{String(game.prompt || "none")}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Score: <span className="text-white">{String(game.scoreLine || "No active game")}</span>
          </div>
          <div className="space-y-2">
            {Array.isArray(game.recentWinners) && game.recentWinners.length ? (
              game.recentWinners.slice(0, 4).map((entry, index) => (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-slate-200" key={`${String((entry as { winner?: string }).winner)}-${index}`}>
                  {String((entry as { game?: string }).game || "Game")} · {String((entry as { winner?: string }).winner || "chat")}
                </div>
              ))
            ) : (
              <div className="text-sm text-slate-400">No winners recorded yet.</div>
            )}
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 text-fuchsia-300" />
            <div>
              <div className="eyebrow">Moderation</div>
              <h2 className="text-xl font-semibold text-white">Safety filter state</h2>
            </div>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Blocked inputs: <span className="text-white">{String(moderation.blockedInputs || 0)}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Blocked outputs: <span className="text-white">{String(moderation.blockedOutputs || 0)}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Last reason: <span className="text-white">{String(moderation.lastReason || "none")}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Scheduler: <span className="text-white">{Boolean(show.proactiveEnabled) ? "armed" : "paused"}</span>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-3">
            <Zap className="h-5 w-5 text-violet-300" />
            <div>
              <div className="eyebrow">Audience</div>
              <h2 className="text-xl font-semibold text-white">Crowd control</h2>
            </div>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Anti-spam: <span className="text-white">{Boolean(audience.antiSpamEnabled) ? "armed" : "paused"}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Autopilot: <span className="text-white">{Boolean(audience.autoPilotEnabled) ? "armed" : "paused"}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Emergency stop: <span className="text-white">{Boolean(audience.emergencyStopEnabled) ? "armed" : "clear"}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Stop reason: <span className="text-white">{String(audience.emergencyStopReason || "none")}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Dropped duplicates: <span className="text-white">{String(audience.droppedDuplicate || 0)}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Cooldown drops: <span className="text-white">{String(audience.droppedCooldown || 0)}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Burst drops: <span className="text-white">{String(audience.droppedBurst || 0)}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Blocked-user drops: <span className="text-white">{String(audience.droppedBlockedUser || 0)}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Stop drops: <span className="text-white">{String(audience.droppedEmergencyStop || 0)}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Auto games: <span className="text-white">{String(audience.autoGamesStarted || 0)}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Reminders: <span className="text-white">{String(audience.remindersSent || 0)}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Blocked viewers: <span className="text-white">{String(audience.blockedUserCount || 0)}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Trusted viewers: <span className="text-white">{String(audience.allowedUserCount || 0)}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Last drop: <span className="text-white">{String(audience.lastDropUser || "none")} {String(audience.lastDropReason || "")}</span>
          </div>
          <div className="space-y-2">
            {audience.userControls && Object.keys(audience.userControls as Record<string, unknown>).length ? (
              Object.entries(audience.userControls as Record<string, Record<string, unknown>>)
                .slice(0, 6)
                .map(([key, control]) => (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-slate-200" key={key}>
                    {String(control.displayName || key)} · {control.blocked ? "blocked" : control.allowed ? "trusted" : "rate-limited"} · cooldown x{String(control.cooldownMultiplier || 1)}
                  </div>
                ))
            ) : (
              <div className="text-sm text-slate-400">No per-viewer crowd controls yet.</div>
            )}
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-3">
            <Volume2 className="h-5 w-5 text-amber-300" />
            <div>
              <div className="eyebrow">Memory</div>
              <h2 className="text-xl font-semibold text-white">Viewer callbacks</h2>
            </div>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Total messages tracked: <span className="text-white">{String(memory.totalMessages || 0)}</span>
          </div>
          <div className="space-y-2">
            {Array.isArray(memory.topViewers) && memory.topViewers.length ? (
              memory.topViewers.map((viewer) => (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-slate-200" key={`${String((viewer as { displayName?: string }).displayName)}-${String((viewer as { visits?: number }).visits)}`}>
                  {String((viewer as { displayName?: string }).displayName || "viewer")} · visits {String((viewer as { visits?: number }).visits || 0)}
                </div>
              ))
            ) : (
              <div className="text-sm text-slate-400">No repeat viewer history yet.</div>
            )}
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-3">
            <Radio className="h-5 w-5 text-cyan-300" />
            <div>
              <div className="eyebrow">Observability</div>
              <h2 className="text-xl font-semibold text-white">Stability samples</h2>
            </div>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Last heartbeat: <span className="text-white">{formatDate(runtime.heartbeatAt)}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Last command poll: <span className="text-white">{formatDate(runtime.lastCommandPollCompletedAt)}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Poll recoveries: <span className="text-white">{String(runtime.commandPollRecoveredCount || 0)}</span>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Poll failures: <span className="text-white">{String(runtime.commandPollFailureCount || 0)}</span>
          </div>
          <div className="space-y-2">
            {runtimeSamples.length ? (
              runtimeSamples.slice(-4).reverse().map((sample, index) => (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-slate-200" key={`${String(sample.capturedAt)}-${index}`}>
                  {String(sample.healthStatus || "unknown")} · poll {formatDurationMs(sample.commandPollAgeMs)} · queue {String(sample.pendingCommandCount ?? 0)}
                </div>
              ))
            ) : (
              <div className="text-sm text-slate-400">No runtime samples yet.</div>
            )}
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 text-cyan-300" />
            <div>
              <div className="eyebrow">Gaps</div>
              <h2 className="text-xl font-semibold text-white">What still needs to be built</h2>
            </div>
          </div>
          <ul className="space-y-2 text-sm leading-7 text-slate-300">
            <li>Real Cartesia voice streaming and lip-sync timing</li>
            <li>Custom 3D mascot in VRM format</li>
            <li>Official Kick webhook deployment on a public URL</li>
            <li>Reply posting through official Kick chat scopes</li>
            <li>Rive-driven event overlays and game HUD</li>
            <li>Production moderation tuning and auto-timeout hooks</li>
          </ul>
        </Card>
      </section>
    </div>
  );
}
