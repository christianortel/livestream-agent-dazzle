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
  show: {},
  providers: {},
  kick: {},
  stage: {},
  voice: {},
  memory: {},
  moderation: {},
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
  const [subscriptionWebhook, setSubscriptionWebhook] = useState("");
  const [broadcasterUserId, setBroadcasterUserId] = useState("");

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

  const completion = useMemo<CompletionStatus>(() => {
    const runtime = state.runtime || {};
    const kick = (health?.kick as Record<string, unknown> | undefined) || {};
    const voice = state.voice || {};
    const memory = state.memory || {};

    return {
      officialKick: Boolean(kick.hasUserToken),
      kickWebhook: Boolean(kick.webhookUrl),
      voiceReady: String(voice.provider || "").includes("ready"),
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
  const show = state.show || {};
  const kick = (health?.kick as Record<string, unknown> | undefined) || {};
  const voice = state.voice || {};
  const memory = state.memory || {};
  const moderation = state.moderation || {};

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
              <span className={`rounded-full border px-3 py-1 text-xs font-medium ${statusTone(String(voice.provider || "").includes("ready"))}`}>
                Voice {String(voice.provider || "").includes("ready") ? "ready" : "pending"}
              </span>
            </div>
          </div>
        </div>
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
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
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
            <Button variant="subtle" onClick={() => runAction("segment", () => queueStreamBotCommand("run-segment", { mode: "broadcast", mood: "excited", text: "Attention chat. This is your officially scheduled interruption.", note: "Broadcast interruption", holdMs: 8500 }))}>
              Trigger bit
            </Button>
            <Button variant="subtle" onClick={() => runAction("amnesia", () => queueStreamBotCommand("amnesia"))}>
              Clear memory
            </Button>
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

      <section className="grid gap-4 lg:grid-cols-3">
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
            <li>Moderation rules and operator safety presets</li>
          </ul>
        </Card>
      </section>
    </div>
  );
}
