import { Bot, History, Plus, Send, ShieldCheck, SlidersHorizontal, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useCompanionHealth } from "@/hooks/use-companion-health";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { synthesizeAssistantAnswer } from "@/lib/companion";
import { db } from "@/lib/db";
import { retrieveGroundedAnswer } from "@/lib/retrieval";
import { formatCitationPageRange, uid } from "@/lib/utils";
import type {
  AnswerStyle,
  Article,
  ChatMessage,
  ChatScope,
  ChatSession,
  Document,
  PeptideCompound,
  SourceCitation,
  Source,
  Transcript,
  UserNote,
} from "@/types/models";

const EVIDENCE_LABELS: Record<string, string> = {
  grounded: "Grounded",
  weak: "Weak evidence",
  insufficient: "Insufficient evidence",
  "synthesized-from-grounded": "Synthesized from grounded passages",
};

const STARTER_PROMPTS = [
  "Compare BPC-157 and TB-500 for recovery research.",
  "What does the research say about semaglutide versus tirzepatide?",
  "Give me a practical overview of enclomiphene and HCG.",
  "Which compounds show up most for growth hormone support?",
];

function groupChatCitations(citations: ChatMessage["citations"]) {
  const grouped = new Map<
    string,
    {
      citation: ChatMessage["citations"][number];
      count: number;
    }
  >();

  for (const citation of citations) {
    const key = [
      citation.entityType,
      citation.entityId,
      citation.label,
      citation.section ?? "",
      citation.page ?? "",
      citation.pageEnd ?? "",
      citation.timestamp ?? "",
      citation.provenance ?? "",
      citation.excerpt,
    ].join("|");
    const existing = grouped.get(key);
    if (existing) existing.count += 1;
    else grouped.set(key, { citation, count: 1 });
  }

  return [...grouped.values()];
}

function getCitationOriginLabel(entityType: ChatMessage["citations"][number]["entityType"]) {
  if (entityType === "article") return "Article";
  if (entityType === "document") return "Guide";
  if (entityType === "transcript") return "Transcript";
  if (entityType === "peptide") return "Compound";
  if (entityType === "note") return "Note";
  return entityType;
}

interface AssistantChatPanelProps {
  peptides: PeptideCompound[];
  articles: Article[];
  documents: Document[];
  transcripts: Transcript[];
  notes: UserNote[];
  sources: Source[];
  sourceCitations: SourceCitation[];
  sessions: ChatSession[];
  messages: ChatMessage[];
  initialScope?: ChatScope;
  selectedSourceId?: string;
  selectedPackId?: string;
}

export function AssistantChatPanel({
  peptides,
  articles,
  documents,
  transcripts,
  notes,
  sources,
  sourceCitations,
  sessions,
  messages,
  initialScope = "all",
  selectedSourceId,
  selectedPackId,
}: AssistantChatPanelProps) {
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<ChatScope>(selectedSourceId ? "selected-sources" : initialScope);
  const [answerStyle, setAnswerStyle] = useState<AnswerStyle>("strict-source");
  const [selectedSourceIds, setSelectedSourceIds] = useState<string[]>(
    selectedSourceId ? [selectedSourceId] : [],
  );
  const [activePackId, setActivePackId] = useState<string>(selectedPackId ?? "");
  const [activeSessionId, setActiveSessionId] = useState<string | null>(sessions[0]?.id ?? null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAdvancedControls, setShowAdvancedControls] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const { health, isAvailable } = useCompanionHealth();

  useEffect(() => {
    setActivePackId(selectedPackId ?? "");
  }, [selectedPackId]);

  const packOptions = useMemo(
    () =>
      [
        ...new Map(
          [...articles, ...documents, ...transcripts]
            .filter((item) => item.importMeta?.packId && item.importMeta?.packLabel)
            .map((item) => [
              item.importMeta?.packId as string,
              {
                id: item.importMeta?.packId as string,
                label: item.importMeta?.packLabel as string,
              },
            ]),
        ).values(),
      ].sort((left, right) => left.label.localeCompare(right.label)),
    [articles, documents, transcripts],
  );

  useEffect(() => {
    if (sessions.length && !activeSessionId) {
      setActiveSessionId(sessions[0].id);
    }
  }, [activeSessionId, sessions]);

  const sessionMessages = messages.filter((message) => message.sessionId === activeSessionId);
  const activePack = packOptions.find((item) => item.id === activePackId);
  const sourceSelectionNeedsScope =
    selectedSourceIds.length > 0 && scope !== "selected-sources" && answerStyle !== "my-notes-only";

  const activeContextChips = useMemo(() => {
    const chips: string[] = [];
    if (activePack?.label) chips.push(activePack.label);
    if (scope !== "all" && answerStyle !== "my-notes-only") {
      chips.push(scope.replace(/-/g, " "));
    }
    if (scope === "selected-sources" && selectedSourceIds.length) {
      chips.push(`${selectedSourceIds.length} selected sources`);
    }
    if (answerStyle === "synthesized-summary") chips.push("cross-source summary");
    if (answerStyle === "my-notes-only") chips.push("my notes only");
    return chips;
  }, [activePack?.label, answerStyle, scope, selectedSourceIds.length]);

  async function ensureSession() {
    if (activeSessionId) return activeSessionId;
    const now = new Date().toISOString();
    const sessionId = uid("chat");
    await db.chatSessions.add({
      id: sessionId,
      title: "New research thread",
      scope,
      createdAt: now,
      updatedAt: now,
    });
    setActiveSessionId(sessionId);
    return sessionId;
  }

  async function createNewSession() {
    const now = new Date().toISOString();
    const sessionId = uid("chat");
    await db.chatSessions.add({
      id: sessionId,
      title: "New research thread",
      scope,
      createdAt: now,
      updatedAt: now,
    });
    setActiveSessionId(sessionId);
    setQuery("");
  }

  async function submit() {
    if (!query.trim()) return;
    setIsSubmitting(true);
    try {
      const sessionId = await ensureSession();
      const now = new Date().toISOString();

      await db.chatMessages.add({
        id: uid("msg"),
        sessionId,
        role: "user",
        content: query,
        citations: [],
        createdAt: now,
      });

      const localResult = retrieveGroundedAnswer(
        { peptides, articles, documents, transcripts, notes, sources, sourceCitations },
        { query, scope, answerStyle, selectedSourceIds, selectedPackId: activePackId || undefined },
      );

      let result = localResult;

      if (
        isAvailable &&
        answerStyle === "synthesized-summary" &&
        localResult.evidenceStatus !== "insufficient" &&
        localResult.passages?.length
      ) {
        try {
          const synthesized = await synthesizeAssistantAnswer({
            query,
            answerStyle,
            scopeLabel: localResult.scopeLabel,
            searchedCorpora: localResult.searchedCorpora,
            citations: localResult.citations,
            passages: localResult.passages,
          });
          result = {
            ...localResult,
            answer: synthesized.answer,
            provider: synthesized.provider ?? "companion-synthesis",
            evidenceStatus: "synthesized-from-grounded",
            usedCompanionSynthesis: true,
          };
        } catch {
          result = localResult;
        }
      }

      await db.chatMessages.add({
        id: uid("msg"),
        sessionId,
        role: "assistant",
        content: result.answer,
        citations: result.citations,
        meta: {
          confidence: result.confidence,
          evidenceStatus: result.evidenceStatus,
          hitCount: result.hitCount,
          scopeLabel: result.scopeLabel,
          searchedCorpora: result.searchedCorpora,
          selectedPackId: result.selectedPackId,
          selectedSourceIds: result.selectedSourceIds,
          usedCompanionSynthesis: result.usedCompanionSynthesis,
          retrievalWarnings: result.retrievalWarnings,
          provider: result.provider,
        },
        createdAt: new Date().toISOString(),
      });

      await db.chatSessions.update(sessionId, {
        title: query.slice(0, 42),
        scope,
        updatedAt: new Date().toISOString(),
      });

      setQuery("");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="panel overflow-hidden">
        <div className="border-b border-white/10 px-6 py-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-200">
                <Bot className="h-5 w-5" />
              </div>
              <div className="space-y-2">
                <div className="text-lg font-semibold text-white">Performance Research Assistant</div>
                <div className="text-sm text-slate-400">
                  Ask about peptides, PEDs, bloodwork, recovery, training, vendors, and related research.
                </div>
                <div className="flex flex-wrap gap-2">
                  {(activeContextChips.length ? activeContextChips : ["Default research context"]).map((item) => (
                    <div
                      className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-slate-300"
                      key={item}
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                className={`rounded-2xl border px-4 py-2 text-sm transition ${
                  showHistory
                    ? "border-cyan-300/30 bg-cyan-400/10 text-white"
                    : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08] hover:text-white"
                }`}
                onClick={() => setShowHistory((current) => !current)}
                type="button"
              >
                <span className="inline-flex items-center gap-2">
                  <History className="h-4 w-4" />
                  History
                </span>
              </button>
              <button
                className={`rounded-2xl border px-4 py-2 text-sm transition ${
                  showAdvancedControls
                    ? "border-cyan-300/30 bg-cyan-400/10 text-white"
                    : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08] hover:text-white"
                }`}
                onClick={() => setShowAdvancedControls((current) => !current)}
                type="button"
              >
                <span className="inline-flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4" />
                  Advanced
                </span>
              </button>
              <button
                className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
                onClick={() => void createNewSession()}
                type="button"
              >
                <span className="inline-flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  New thread
                </span>
              </button>
            </div>
          </div>

          {sourceSelectionNeedsScope ? (
            <div className="mt-4 rounded-2xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-100">
              Source filters are selected but not active right now.
              <button
                className="ml-2 font-medium text-white underline underline-offset-4"
                onClick={() => setScope("selected-sources")}
                type="button"
              >
                Switch to selected sources
              </button>
            </div>
          ) : null}
        </div>

        {showHistory || showAdvancedControls ? (
          <div className="grid gap-5 border-b border-white/10 bg-white/[0.02] px-6 py-5 xl:grid-cols-2">
            {showHistory ? (
              <div className="space-y-4">
                <div>
                  <div className="eyebrow">History</div>
                  <h3 className="text-lg font-semibold text-white">Local chat threads</h3>
                </div>
                <div className="space-y-2">
                  {sessions.map((session) => (
                    <button
                      className={`block w-full rounded-2xl px-4 py-3 text-left text-sm transition ${
                        session.id === activeSessionId
                          ? "bg-white/10 text-white"
                          : "bg-white/[0.03] text-slate-300 hover:bg-white/10"
                      }`}
                      key={session.id}
                      onClick={() => setActiveSessionId(session.id)}
                      type="button"
                    >
                      <div className="font-medium">{session.title}</div>
                      <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                        {session.scope}
                      </div>
                    </button>
                  ))}
                  {!sessions.length ? (
                    <div className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-slate-400">
                      Your research threads will appear here.
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {showAdvancedControls ? (
              <div className="space-y-4">
                <div>
                  <div className="eyebrow">Advanced controls</div>
                  <h3 className="text-lg font-semibold text-white">Narrow the assistant only when you need to</h3>
                  <p className="mt-2 text-sm leading-7 text-slate-300">
                    Most people can keep the default research context. Use these controls when you want one source group, one imported collection, or stricter evidence behavior.
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Research scope</div>
                    <select
                      className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
                      onChange={(event) => setScope(event.target.value as ChatScope)}
                      value={scope}
                    >
                      <option value="all">All research</option>
                      <option value="peptides">Compounds only</option>
                      <option value="articles">Articles only</option>
                      <option value="documents">Guides only</option>
                      <option value="transcripts">Transcripts only</option>
                      <option value="notes">Notes only</option>
                      <option value="selected-sources">Selected sources only</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Answer style</div>
                    <select
                      className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
                      onChange={(event) => setAnswerStyle(event.target.value as AnswerStyle)}
                      value={answerStyle}
                    >
                      <option value="strict-source">Stay source-grounded</option>
                      <option value="synthesized-summary">Summarize across sources</option>
                      <option value="my-notes-only">My notes only</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2 rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Curated pack</div>
                  <select
                    className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
                    onChange={(event) => setActivePackId(event.target.value)}
                    value={activePackId}
                  >
                    <option value="">All imported collections</option>
                    {packOptions.map((pack) => (
                      <option key={pack.id} value={pack.id}>
                        {pack.label}
                      </option>
                    ))}
                  </select>
                  <div className="text-sm text-slate-400">
                    Use a pack when you want retrieval constrained to one imported research collection.
                  </div>
                </div>

                <div className="space-y-2 rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Selected sources</div>
                  <div className="max-h-48 space-y-2 overflow-y-auto">
                    {sources.map((source) => {
                      const checked = selectedSourceIds.includes(source.id);
                      return (
                        <label className="flex items-center gap-3 text-sm text-slate-300" key={source.id}>
                          <input
                            checked={checked}
                            className="h-4 w-4 rounded border-white/15 bg-slate-950/40"
                            onChange={(event) =>
                              setSelectedSourceIds((current) =>
                                event.target.checked
                                  ? [...current, source.id]
                                  : current.filter((item) => item !== source.id),
                              )
                            }
                            type="checkbox"
                          />
                          {source.name}
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div
                  className={`rounded-2xl border p-4 text-sm ${
                    isAvailable
                      ? "border-emerald-400/15 bg-emerald-400/5 text-emerald-100"
                      : "border-white/10 bg-white/[0.03] text-slate-300"
                  }`}
                >
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-400">AI status</div>
                  <div className="mt-2">
                    {isAvailable
                      ? `Connected companion available. Provider mode: ${health?.provider.mode ?? "mock"}`
                      : "Companion not detected. The assistant will stay fully local until `npm run server` is running."}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="flex min-h-[720px] flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            {sessionMessages.map((message) => (
              <div
                className={`max-w-[88%] rounded-3xl p-4 ${
                  message.role === "user"
                    ? "ml-auto bg-cyan-400/10 text-cyan-50"
                    : "bg-white/[0.04] text-slate-200"
                }`}
                key={message.id}
              >
                <div className="text-sm leading-7">{message.content}</div>
                {message.role === "assistant" && message.meta ? (
                  <>
                    <div className="mt-3 flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.18em] text-slate-400">
                      {message.meta.evidenceStatus ? (
                        <div
                          className={`rounded-full border px-3 py-1 ${
                            message.meta.evidenceStatus === "grounded"
                              ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-100"
                              : message.meta.evidenceStatus === "synthesized-from-grounded"
                                ? "border-cyan-400/20 bg-cyan-400/10 text-cyan-100"
                                : message.meta.evidenceStatus === "weak"
                                  ? "border-amber-400/20 bg-amber-400/10 text-amber-100"
                                  : "border-rose-400/20 bg-rose-400/10 text-rose-100"
                          }`}
                        >
                          {EVIDENCE_LABELS[message.meta.evidenceStatus] ?? message.meta.evidenceStatus}
                        </div>
                      ) : null}
                      {typeof message.meta.hitCount === "number" ? (
                        <div className="rounded-full border border-white/10 px-3 py-1">
                          {message.meta.hitCount} hits
                        </div>
                      ) : null}
                      {message.meta.scopeLabel ? (
                        <div className="rounded-full border border-white/10 px-3 py-1">
                          {message.meta.scopeLabel}
                        </div>
                      ) : null}
                    </div>
                    {message.meta.retrievalWarnings?.length ? (
                      <div className="mt-3 flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.18em] text-amber-100">
                        {message.meta.retrievalWarnings.map((warning) => (
                          <div
                            className="rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1"
                            key={warning}
                          >
                            {warning}
                          </div>
                        ))}
                      </div>
                    ) : null}
                    {message.meta.searchedCorpora?.length ? (
                      <div className="mt-3 flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.18em] text-slate-500">
                        {message.meta.searchedCorpora.map((item) => (
                          <div className="rounded-full border border-white/10 px-3 py-1" key={item}>
                            {item}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </>
                ) : null}
                {message.citations.length ? (
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    {groupChatCitations(message.citations).map(({ citation, count }, index) => (
                      <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3" key={`${citation.entityId}-${index}`}>
                        <div className="text-sm font-semibold text-white">{citation.label}</div>
                        <div className="mt-2 text-sm text-slate-300">{citation.excerpt}</div>
                        {(citation.section || citation.page || citation.timestamp) ? (
                          <div className="mt-2 flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.18em] text-slate-400">
                            {citation.section ? <div className="rounded-full border border-white/10 px-2 py-1">{citation.section}</div> : null}
                            {formatCitationPageRange(citation.page, citation.pageEnd) ? (
                              <div className="rounded-full border border-white/10 px-2 py-1">
                                {formatCitationPageRange(citation.page, citation.pageEnd)}
                              </div>
                            ) : null}
                            {citation.timestamp ? <div className="rounded-full border border-white/10 px-2 py-1">{citation.timestamp}</div> : null}
                          </div>
                        ) : null}
                        <div className="mt-2 flex flex-wrap gap-2 text-xs uppercase tracking-[0.18em]">
                          <div className="text-cyan-300">{getCitationOriginLabel(citation.entityType)}</div>
                          <div className="text-slate-500">
                            {citation.provenance === "fallback-chunk" ? "Fallback passage" : "Citation-backed"}
                          </div>
                          {count > 1 ? <div className="text-slate-500">{count} similar hits</div> : null}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}

            {!sessionMessages.length ? (
              <div className="flex h-full items-center justify-center">
                <div className="max-w-2xl text-center">
                  <div className="eyebrow">Chat-first research</div>
                  <h3 className="mt-3 text-3xl font-semibold text-white">
                    Ask a direct question and let the research come to you.
                  </h3>
                  <p className="mt-4 text-sm leading-7 text-slate-300">
                    Use the assistant to compare compounds, understand bloodwork and recovery topics,
                    connect creator material with studies, and get quicker direction on what to read next.
                  </p>
                  <div className="mt-6 grid gap-3 text-left md:grid-cols-2">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.08]"
                        key={prompt}
                        onClick={() => setQuery(prompt)}
                        type="button"
                      >
                        <span className="inline-flex items-start gap-2">
                          <Sparkles className="mt-0.5 h-4 w-4 text-cyan-300" />
                          <span>{prompt}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="border-t border-white/10 px-5 py-4">
            <div className="mb-3 flex flex-wrap gap-2">
              {STARTER_PROMPTS.slice(0, 3).map((prompt) => (
                <button
                  className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
                  key={prompt}
                  onClick={() => setQuery(prompt)}
                  type="button"
                >
                  {prompt}
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              <Input
                disabled={isSubmitting}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void submit();
                  }
                }}
                placeholder="Ask about peptides, PEDs, bloodwork, training, vendors, or research findings"
                value={query}
              />
              <Button disabled={isSubmitting} onClick={() => void submit()} size="icon">
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
              <div className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-cyan-300" />
                Research-grounded guidance only, not medical advice.
              </div>
              <div>
                {showAdvancedControls
                  ? "Advanced constraints are open."
                  : "Need tighter control? Open Advanced."}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
