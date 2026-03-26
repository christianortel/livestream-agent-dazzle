import {
  Bot,
  Copy,
  Download,
  FileStack,
  Play,
  RefreshCcw,
  Rss,
  Search,
  Youtube,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useCompanionHealth } from "@/hooks/use-companion-health";
import { runIngestionJob } from "@/lib/companion";
import { importGeneratedBundleIntoVault } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import {
  buildPipelineCommand,
  createIngestionJob,
  createIngestionJobsFromSweep,
  exportIngestionJob,
  loadGeneratedBundles,
  pipelineSweepPresets,
  pipelineTemplates,
} from "@/lib/pipelines";
import { copyToClipboard, downloadJson, formatDate } from "@/lib/utils";
import type { GeneratedImportBundle, ImportPayload, IngestionAdapter, IngestionJob } from "@/types/models";

const adapterIcons: Record<IngestionAdapter, typeof Search> = {
  pubmed: Search,
  reddit: Rss,
  wordpress: FileStack,
  "youtube-transcripts": Youtube,
  "workspace-files": Bot,
};

function adapterLabel(adapter: IngestionAdapter) {
  switch (adapter) {
    case "pubmed":
      return "PubMed";
    case "reddit":
      return "Reddit";
    case "wordpress":
      return "Site archive";
    case "youtube-transcripts":
      return "YouTube transcripts";
    case "workspace-files":
      return "Workspace files";
  }
}

async function importPayload(payload: ImportPayload) {
  await Promise.all([
    ...(payload.sourceCitations ?? []).map((item) => db.importedSourceCitations.put(item)),
    ...(payload.articles ?? []).map((item) => db.importedArticles.put(item)),
    ...(payload.documents ?? []).map((item) => db.importedDocuments.put(item)),
    ...(payload.transcripts ?? []).map((item) => db.importedTranscripts.put(item)),
    ...(payload.sources ?? []).map((item) => db.customSources.put(item)),
    ...(payload.notes ?? []).map((item) => db.notes.put(item)),
    ...(payload.favorites ?? []).map((item) => db.favorites.put(item)),
    ...(payload.ingestionJobs ?? []).map((item) => db.ingestionJobs.put(item)),
  ]);
}

export function IngestionPipelinePanel({ jobs }: { jobs: IngestionJob[] }) {
  const [drafts, setDrafts] = useState<Record<string, { query: string; target: string; limit: number; sourceId?: string }>>(
    () =>
      Object.fromEntries(
        pipelineTemplates.map((template) => [
          template.id,
          {
            query: "",
            target: template.defaultTarget,
            limit: template.defaultLimit,
            sourceId: template.sourceId,
          },
        ]),
      ),
  );
  const [bundles, setBundles] = useState<GeneratedImportBundle[]>([]);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [activeSweepId, setActiveSweepId] = useState<string | null>(null);
  const [bundleQuery, setBundleQuery] = useState("");
  const [bundleAdapter, setBundleAdapter] = useState<IngestionAdapter | "">("");
  const [bundleStatus, setBundleStatus] = useState<"all" | "loaded" | "new" | "covered">("all");
  const [bundleKind, setBundleKind] = useState<"all" | "packs" | "sweeps">("all");
  const [packQuery, setPackQuery] = useState("");
  const [packStatus, setPackStatus] = useState<"all" | "loaded" | "new">("all");
  const [packTag, setPackTag] = useState("");
  const [packSource, setPackSource] = useState("");
  const [loadedBundleIds, setLoadedBundleIds] = useState<string[]>([]);
  const { health, isAvailable, isLoading } = useCompanionHealth();

  useEffect(() => {
    void loadGeneratedBundles().then(setBundles).catch(() => setBundles([]));
    void db.settings.get("loadedGeneratedBundleIds").then((setting) => {
      setLoadedBundleIds(Array.isArray(setting?.value) ? (setting.value as string[]) : []);
    });
  }, []);

  const sortedJobs = useMemo(
    () => [...jobs].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)),
    [jobs],
  );

  const curatedPacks = useMemo(
    () =>
      bundles
        .filter((bundle) => bundle.adapter === "workspace-files" && String(bundle.query ?? "").startsWith("curated-pack"))
        .sort((left, right) => {
          const leftRecommended = left.query === "curated-pack" ? 1 : 0;
          const rightRecommended = right.query === "curated-pack" ? 1 : 0;
          if (leftRecommended !== rightRecommended) return rightRecommended - leftRecommended;
          return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
        }),
    [bundles],
  );
  const recommendedPack = curatedPacks[0];
  const topicalPacks = curatedPacks.slice(1);
  const coveredBundleIds = useMemo(
    () =>
      new Set(
        curatedPacks
          .filter((bundle) => loadedBundleIds.includes(bundle.id))
          .flatMap((bundle) => bundle.packSummary?.bundleIds ?? []),
      ),
    [curatedPacks, loadedBundleIds],
  );
  const curatedPackStats = useMemo(
    () => ({
      total: curatedPacks.length,
      loaded: curatedPacks.filter((bundle) => loadedBundleIds.includes(bundle.id)).length,
      new: curatedPacks.filter((bundle) => !loadedBundleIds.includes(bundle.id)).length,
      articles: curatedPacks.reduce((sum, bundle) => sum + bundle.recordCounts.articles, 0),
      citations: curatedPacks.reduce((sum, bundle) => sum + (bundle.recordCounts.sourceCitations ?? 0), 0),
    }),
    [curatedPacks, loadedBundleIds],
  );
  const packTagOptions = useMemo(
    () =>
      [...new Set(topicalPacks.flatMap((bundle) => bundle.packSummary?.tags ?? []))]
        .filter(Boolean)
        .sort((left, right) => left.localeCompare(right)),
    [topicalPacks],
  );
  const packSourceOptions = useMemo(
    () =>
      [
        ...new Map(
          topicalPacks
            .flatMap((bundle) => bundle.packSummary?.sourceBreakdown ?? [])
            .map((item) => [item.sourceId, { sourceId: item.sourceId, label: item.label }]),
        ).values(),
      ].sort((left, right) => left.label.localeCompare(right.label)),
    [topicalPacks],
  );
  const filteredTopicalPacks = useMemo(() => {
    const normalizedQuery = packQuery.trim().toLowerCase();
    return topicalPacks.filter((pack) => {
      const isLoaded = loadedBundleIds.includes(pack.id);
      const matchesStatus = packStatus === "all" || (packStatus === "loaded" ? isLoaded : !isLoaded);
      const matchesTag = !packTag || (pack.packSummary?.tags ?? []).includes(packTag);
      const matchesSource =
        !packSource || (pack.packSummary?.sourceBreakdown ?? []).some((item) => item.sourceId === packSource);
      const matchesQuery =
        !normalizedQuery ||
        `${pack.label} ${pack.packSummary?.description ?? ""} ${(pack.packSummary?.tags ?? []).join(" ")}`
          .toLowerCase()
          .includes(normalizedQuery);
      return matchesStatus && matchesTag && matchesSource && matchesQuery;
    });
  }, [loadedBundleIds, packQuery, packSource, packStatus, packTag, topicalPacks]);
  const filteredPackStats = useMemo(
    () => ({
      total: filteredTopicalPacks.length,
      loaded: filteredTopicalPacks.filter((pack) => loadedBundleIds.includes(pack.id)).length,
      new: filteredTopicalPacks.filter((pack) => !loadedBundleIds.includes(pack.id)).length,
      articles: filteredTopicalPacks.reduce((sum, pack) => sum + pack.recordCounts.articles, 0),
      citations: filteredTopicalPacks.reduce((sum, pack) => sum + (pack.recordCounts.sourceCitations ?? 0), 0),
    }),
    [filteredTopicalPacks, loadedBundleIds],
  );
  const filteredBundles = useMemo(() => {
    const normalizedQuery = bundleQuery.trim().toLowerCase();
    return [...bundles]
      .filter((bundle) => {
        const isLoaded = loadedBundleIds.includes(bundle.id);
        const isCovered = !isLoaded && coveredBundleIds.has(bundle.id);
        return (
          (!bundleAdapter || bundle.adapter === bundleAdapter) &&
          (bundleKind === "all" ||
            (bundleKind === "packs" && String(bundle.query ?? "").startsWith("curated-pack")) ||
            (bundleKind === "sweeps" && !String(bundle.query ?? "").startsWith("curated-pack"))) &&
          (bundleStatus === "all" ||
            (bundleStatus === "loaded" && isLoaded) ||
            (bundleStatus === "covered" && isCovered) ||
            (bundleStatus === "new" && !isLoaded && !isCovered)) &&
          (!normalizedQuery ||
            `${bundle.label} ${bundle.query ?? ""} ${bundle.sourceId ?? ""}`.toLowerCase().includes(normalizedQuery))
        );
      })
      .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime());
  }, [bundleAdapter, bundleKind, bundleQuery, bundleStatus, bundles, coveredBundleIds, loadedBundleIds]);

  const bundleStats = useMemo(
    () => ({
      articles: filteredBundles.reduce((sum, bundle) => sum + bundle.recordCounts.articles, 0),
      documents: filteredBundles.reduce((sum, bundle) => sum + bundle.recordCounts.documents, 0),
      transcripts: filteredBundles.reduce((sum, bundle) => sum + bundle.recordCounts.transcripts, 0),
      citations: filteredBundles.reduce((sum, bundle) => sum + (bundle.recordCounts.sourceCitations ?? 0), 0),
    }),
    [filteredBundles],
  );

  async function saveJob(templateId: string) {
    const template = pipelineTemplates.find((entry) => entry.id === templateId);
    if (!template) return;
    const draft = drafts[template.id];
    if (!draft?.query.trim()) return;
    const job = createIngestionJob(template, draft);
    await db.ingestionJobs.put(job);
  }

  async function copyJobCommand(job: IngestionJob) {
    await copyToClipboard(buildPipelineCommand(job));
  }

  async function saveSweep(presetId: string) {
    const preset = pipelineSweepPresets.find((entry) => entry.id === presetId);
    if (!preset) return;
    const sweepJobs = createIngestionJobsFromSweep(preset);
    if (!sweepJobs.length) return;
    await db.ingestionJobs.bulkPut(sweepJobs);
  }

  async function copySweepCommands(presetId: string) {
    const preset = pipelineSweepPresets.find((entry) => entry.id === presetId);
    if (!preset) return;
    const commands = createIngestionJobsFromSweep(preset).map((job) => buildPipelineCommand(job));
    await copyToClipboard(commands.join("\n"));
  }

  function exportSweep(presetId: string) {
    const preset = pipelineSweepPresets.find((entry) => entry.id === presetId);
    if (!preset) return;
    const jobs = createIngestionJobsFromSweep(preset);
    downloadJson(`${preset.id}.jobs.json`, jobs);
  }

  async function runJob(job: IngestionJob) {
    setActiveRunId(job.id);
    try {
      await runAndPersistJob(job);
    } catch {
    } finally {
      setActiveRunId(null);
    }
  }

  async function runAndPersistJob(job: IngestionJob) {
    await db.ingestionJobs.put({
      ...job,
      status: "running",
      updatedAt: new Date().toISOString(),
    });

    try {
      const result = await runIngestionJob(job);
      await importPayload(result.payload as ImportPayload);
      await loadGeneratedBundles().then(setBundles);
      await db.ingestionJobs.put({
        ...job,
        status: "completed",
        lastRunAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    } catch {
      await db.ingestionJobs.put({
        ...job,
        status: "failed",
        updatedAt: new Date().toISOString(),
      });
      throw new Error(`Failed to run job ${job.name}`);
    }
  }

  async function runSweep(presetId: string) {
    const preset = pipelineSweepPresets.find((entry) => entry.id === presetId);
    if (!preset) return;
    const sweepJobs = createIngestionJobsFromSweep(preset);
    if (!sweepJobs.length) return;

    setActiveSweepId(preset.id);
    try {
      await db.ingestionJobs.bulkPut(sweepJobs);
      for (const job of sweepJobs) {
        setActiveRunId(job.id);
        await runAndPersistJob(job);
      }
    } finally {
      setActiveRunId(null);
      setActiveSweepId(null);
    }
  }

  async function importBundleGroup(items: GeneratedImportBundle[]) {
    for (const bundle of items) {
      await importBundle(bundle);
    }
  }

  async function syncLoadedBundleIds(nextIds: string[]) {
    setLoadedBundleIds(nextIds);
    await db.settings.put({
      key: "loadedGeneratedBundleIds",
      value: nextIds,
      updatedAt: new Date().toISOString(),
    });
  }

  async function importBundle(bundle: GeneratedImportBundle) {
    const nextIds = await importGeneratedBundleIntoVault(bundle);
    await syncLoadedBundleIds(nextIds);
  }

  return (
    <div className="space-y-6">
      <section className="panel overflow-hidden p-0">
        <div className="border-b border-white/10 bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.16),_transparent_48%),linear-gradient(135deg,rgba(15,23,42,0.96),rgba(2,6,23,0.9))] p-6">
          <div className="eyebrow">Ingestion architecture</div>
          <div className="mt-3 max-w-4xl space-y-3">
            <h2 className="text-2xl font-semibold text-white">Remote sources run through pipeline jobs, not browser paste fields</h2>
            <p className="text-sm leading-7 text-slate-300">
              The browser UI is the public site. Remote collection belongs in a local pipeline runner so you can query PubMed, subreddit archives, site article libraries, and YouTube captions without pretending the app should scrape the web by hand.
            </p>
            <div className="flex flex-wrap gap-3 pt-2 text-xs uppercase tracking-[0.18em]">
              <div className={`rounded-full px-3 py-1 ${isAvailable ? "bg-emerald-400/10 text-emerald-200" : "bg-amber-400/10 text-amber-200"}`}>
                {isLoading
                  ? "Checking companion"
                  : isAvailable
                    ? `Companion live • ${health?.provider.mode ?? "mock"}`
                    : "Companion offline"}
              </div>
              <div className="rounded-full bg-white/5 px-3 py-1 text-slate-400">
                {health?.tools.ytDlp ? "yt-dlp detected" : "yt-dlp not detected"}
              </div>
            </div>
          </div>
        </div>
        <div className="border-b border-white/10 bg-slate-950/40 p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <div className="eyebrow">Sweep packs</div>
              <h3 className="mt-2 text-xl font-semibold text-white">Launch common research collections as job sets</h3>
              <p className="mt-3 text-sm leading-7 text-slate-300">
                These collections create multiple pipeline jobs at once, so you can queue a literature and archive sweep around a topic instead of building each run manually.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-4 xl:grid-cols-3">
            {pipelineSweepPresets.map((preset) => (
              <div className="rounded-[1.4rem] border border-white/10 bg-slate-950/60 p-5" key={preset.id}>
                    <div className="space-y-2">
                      <div className="text-sm font-semibold text-white">{preset.label}</div>
                      <p className="text-sm leading-6 text-slate-300">{preset.description}</p>
                      <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                        {preset.items.length} jobs
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button onClick={() => void saveSweep(preset.id)} size="sm" variant="secondary">
                    Save sweep
                  </Button>
                  <Button
                    disabled={!isAvailable || Boolean(activeRunId) || Boolean(activeSweepId)}
                    onClick={() => void runSweep(preset.id)}
                    size="sm"
                  >
                    <Play className="mr-2 h-4 w-4" />
                    {activeSweepId === preset.id ? "Running sweep" : "Run sweep"}
                  </Button>
                  <Button onClick={() => void copySweepCommands(preset.id)} size="sm" variant="subtle">
                    <Copy className="mr-2 h-4 w-4" />
                    Copy commands
                  </Button>
                  <Button onClick={() => exportSweep(preset.id)} size="sm" variant="ghost">
                    <Download className="mr-2 h-4 w-4" />
                    Job pack
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="grid gap-5 p-6 xl:grid-cols-2">
          {pipelineTemplates.map((template) => {
            const Icon = adapterIcons[template.adapter];
            const draft = drafts[template.id];

            return (
              <div className="rounded-[1.6rem] border border-white/10 bg-slate-950/40 p-5" key={template.id}>
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 text-white">
                      <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-2 text-cyan-200">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold">{template.label}</h3>
                        <p className="text-xs uppercase tracking-[0.22em] text-slate-500">
                          {adapterLabel(template.adapter)}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm leading-6 text-slate-300">{template.description}</p>
                  </div>
                  <div className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-emerald-200">
                    Pipeline ready
                  </div>
                </div>

                <div className="mt-5 grid gap-3">
                  <label className="space-y-2">
                    <span className="text-xs uppercase tracking-[0.18em] text-slate-500">{template.inputLabel}</span>
                    <input
                      className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 text-sm text-white"
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [template.id]: { ...current[template.id], query: event.target.value },
                        }))
                      }
                      placeholder={template.inputPlaceholder}
                      value={draft.query}
                    />
                  </label>
                  <div className="grid gap-3 md:grid-cols-[1.4fr_0.6fr]">
                    <label className="space-y-2">
                      <span className="text-xs uppercase tracking-[0.18em] text-slate-500">{template.targetLabel}</span>
                      <input
                        className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 text-sm text-white"
                        onChange={(event) =>
                          setDrafts((current) => ({
                            ...current,
                            [template.id]: { ...current[template.id], target: event.target.value },
                          }))
                        }
                        placeholder={template.targetPlaceholder}
                        value={draft.target}
                      />
                    </label>
                    <label className="space-y-2">
                      <span className="text-xs uppercase tracking-[0.18em] text-slate-500">Limit</span>
                      <input
                        className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 text-sm text-white"
                        min={1}
                        onChange={(event) =>
                          setDrafts((current) => ({
                            ...current,
                            [template.id]: {
                              ...current[template.id],
                              limit: Number(event.target.value || template.defaultLimit),
                            },
                          }))
                        }
                        type="number"
                        value={draft.limit}
                      />
                    </label>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-6 text-slate-400">{template.helperText}</p>
                {template.notes ? (
                  <p className="mt-2 text-xs uppercase tracking-[0.18em] text-amber-200/90">{template.notes}</p>
                ) : null}
                {template.presets?.length ? (
                  <div className="mt-4 space-y-2">
                    <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                      Quick presets
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {template.presets.map((preset) => (
                        <button
                          className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300 transition hover:border-cyan-400/30 hover:bg-cyan-400/10 hover:text-cyan-100"
                          key={preset.label}
                          onClick={() =>
                            setDrafts((current) => ({
                              ...current,
                              [template.id]: {
                                query: preset.query,
                                target: preset.target ?? template.defaultTarget,
                                limit: preset.limit ?? template.defaultLimit,
                                sourceId: preset.sourceId ?? template.sourceId,
                              },
                            }))
                          }
                          type="button"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="mt-5 flex flex-wrap gap-3">
                  <Button onClick={() => void saveJob(template.id)} variant="secondary">
                    Save job
                  </Button>
                  <Button
                    disabled={!isAvailable || !draft.query.trim() || Boolean(activeRunId)}
                    onClick={() =>
                      void runJob(
                        createIngestionJob(template, drafts[template.id]),
                      )
                    }
                  >
                    <Play className="mr-2 h-4 w-4" />
                    Run now
                  </Button>
                  <Button
                    onClick={() => {
                      const job = createIngestionJob(template, drafts[template.id]);
                      void copyToClipboard(buildPipelineCommand(job));
                    }}
                    variant="subtle"
                  >
                    Copy command
                  </Button>
                  <Button
                    onClick={() => exportIngestionJob(createIngestionJob(template, drafts[template.id]))}
                    variant="ghost"
                  >
                    Download job spec
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="panel space-y-4 p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">Saved jobs</div>
              <h3 className="mt-2 text-xl font-semibold text-white">Queue up recurring import runs</h3>
            </div>
          </div>
          {sortedJobs.length ? (
            <div className="space-y-3">
              {sortedJobs.map((job) => (
                <div className="rounded-[1.4rem] border border-white/10 bg-slate-950/40 p-4" key={job.id}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-white">{job.name}</div>
                      <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                        {adapterLabel(job.adapter)} • {job.status}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button onClick={() => void copyJobCommand(job)} size="sm" variant="secondary">
                        <Copy className="mr-2 h-4 w-4" />
                        Copy command
                      </Button>
                      <Button
                        disabled={!isAvailable || Boolean(activeRunId)}
                        onClick={() => void runJob(job)}
                        size="sm"
                      >
                        <Play className="mr-2 h-4 w-4" />
                        Run now
                      </Button>
                      <Button onClick={() => exportIngestionJob(job)} size="sm" variant="subtle">
                        <Download className="mr-2 h-4 w-4" />
                        Job spec
                      </Button>
                    </div>
                  </div>
                  <div className="mt-3 text-sm text-slate-300">
                    {job.query ? `Query: ${job.query}` : "No query set"}
                    {job.target ? ` • Target: ${job.target}` : ""}
                    {job.sourceId ? ` • Source: ${job.sourceId}` : ""}
                  </div>
                  <div className="mt-2 text-xs text-slate-500">
                    Updated {formatDate(job.updatedAt)}
                    {job.lastRunAt ? ` • Last run ${formatDate(job.lastRunAt)}` : ""}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-[1.4rem] border border-dashed border-white/10 bg-slate-950/30 p-5 text-sm leading-6 text-slate-400">
              Save a PubMed, Reddit, MPMD, Vigorous Steve, or YouTube job above. If the companion server is running, you can launch imports directly from the UI. Otherwise the copy-command fallback still works.
            </div>
          )}
        </section>

        <section className="panel space-y-4 p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">Generated bundles</div>
              <h3 className="mt-2 text-xl font-semibold text-white">Load pipeline output into the site index</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={!filteredBundles.some((bundle) => !loadedBundleIds.includes(bundle.id) && !coveredBundleIds.has(bundle.id))}
                onClick={() =>
                  void importBundleGroup(
                    filteredBundles.filter((bundle) => !loadedBundleIds.includes(bundle.id) && !coveredBundleIds.has(bundle.id)),
                  )
                }
                size="sm"
              >
                Load visible new
              </Button>
              <Button onClick={() => void loadGeneratedBundles().then(setBundles)} size="sm" variant="subtle">
                <RefreshCcw className="mr-2 h-4 w-4" />
                Refresh
              </Button>
            </div>
          </div>
          {curatedPacks.length ? (
            <div className="rounded-[1.5rem] border border-white/10 bg-slate-950/35 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="eyebrow">Curated research collections</div>
                  <h4 className="mt-2 text-lg font-semibold text-white">Import the site by theme instead of raw sweep output</h4>
                  <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
                    These collections consolidate successful live sweeps into topical intake bundles so you can load fertility, bloodwork, hair, cognition, recovery, or longevity coverage directly.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    disabled={!curatedPacks.some((bundle) => !loadedBundleIds.includes(bundle.id))}
                    onClick={() => void importBundleGroup(curatedPacks.filter((bundle) => !loadedBundleIds.includes(bundle.id)))}
                    size="sm"
                  >
                    Load all new collections
                  </Button>
                  <Button
                    onClick={() => {
                      setBundleKind("packs");
                      setBundleStatus("new");
                      setBundleAdapter("workspace-files");
                      setBundleQuery("");
                      setPackQuery("");
                      setPackStatus("all");
                      setPackTag("");
                      setPackSource("");
                    }}
                    size="sm"
                    variant="subtle"
                  >
                    Focus collection queue
                  </Button>
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                <div className="rounded-[1.1rem] border border-white/10 bg-slate-950/40 p-4">
                  <div className="eyebrow">Collections</div>
                  <div className="mt-2 text-2xl font-semibold text-white">{curatedPackStats.total}</div>
                </div>
                <div className="rounded-[1.1rem] border border-white/10 bg-slate-950/40 p-4">
                  <div className="eyebrow">New</div>
                  <div className="mt-2 text-2xl font-semibold text-white">{curatedPackStats.new}</div>
                </div>
                <div className="rounded-[1.1rem] border border-white/10 bg-slate-950/40 p-4">
                  <div className="eyebrow">Loaded</div>
                  <div className="mt-2 text-2xl font-semibold text-white">{curatedPackStats.loaded}</div>
                </div>
                <div className="rounded-[1.1rem] border border-white/10 bg-slate-950/40 p-4">
                  <div className="eyebrow">Articles</div>
                  <div className="mt-2 text-2xl font-semibold text-white">{curatedPackStats.articles}</div>
                </div>
                <div className="rounded-[1.1rem] border border-white/10 bg-slate-950/40 p-4">
                  <div className="eyebrow">Citations</div>
                  <div className="mt-2 text-2xl font-semibold text-white">{curatedPackStats.citations}</div>
                </div>
              </div>
            </div>
          ) : null}
          {recommendedPack ? (
            <div className="rounded-[1.5rem] border border-cyan-400/20 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.16),transparent_48%),rgba(8,15,30,0.92)] p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <div className="eyebrow">Recommended collection</div>
                  <div className="mt-2 text-lg font-semibold text-white">{recommendedPack.label}</div>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    {recommendedPack.packSummary?.description ??
                      "This curated bundle rolls up the strongest non-empty live sweeps into one import target so you can bring a meaningful external corpus into the site index immediately."}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {loadedBundleIds.includes(recommendedPack.id) ? (
                      <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-emerald-100">
                        Loaded into site index
                      </span>
                    ) : (
                      <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-cyan-100">
                        New curated collection
                      </span>
                    )}
                    {(recommendedPack.packSummary?.tags ?? []).map((tag) => (
                      <span
                        className="rounded-full border border-white/10 bg-slate-950/40 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-slate-300"
                        key={`${recommendedPack.id}-${tag}`}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => void importBundle(recommendedPack)}>
                    Load recommended collection
                  </Button>
                  <Button
                    onClick={() => {
                      setBundleStatus("new");
                      setBundleAdapter("workspace-files");
                      setBundleKind("packs");
                      setBundleQuery(recommendedPack.label);
                    }}
                    variant="subtle"
                  >
                    Focus in queue
                  </Button>
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/40 p-4">
                  <div className="eyebrow">Articles</div>
                  <div className="mt-2 text-2xl font-semibold text-white">{recommendedPack.recordCounts.articles}</div>
                </div>
                <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/40 p-4">
                  <div className="eyebrow">Transcripts</div>
                  <div className="mt-2 text-2xl font-semibold text-white">{recommendedPack.recordCounts.transcripts}</div>
                </div>
                <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/40 p-4">
                  <div className="eyebrow">Citations</div>
                  <div className="mt-2 text-2xl font-semibold text-white">{recommendedPack.recordCounts.sourceCitations ?? 0}</div>
                </div>
                <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/40 p-4">
                  <div className="eyebrow">Covered sweeps</div>
                  <div className="mt-2 text-2xl font-semibold text-white">{recommendedPack.packSummary?.bundleCount ?? 0}</div>
                </div>
              </div>
              {recommendedPack.packSummary?.sourceBreakdown?.length ? (
                <div className="mt-4 rounded-[1.2rem] border border-white/10 bg-slate-950/40 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="eyebrow">Source mix</div>
                      <div className="mt-1 text-sm text-slate-300">
                        Built from {recommendedPack.packSummary.bundleCount} successful live bundles.
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 md:grid-cols-3">
                    {recommendedPack.packSummary.sourceBreakdown.map((item) => (
                      <div className="rounded-[1rem] border border-white/10 bg-white/[0.03] p-4" key={item.sourceId}>
                        <div className="text-sm font-semibold text-white">{item.label}</div>
                        <div className="mt-3 flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.18em] text-slate-400">
                          <span>{item.articles} articles</span>
                          <span>{item.sourceCitations} citations</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
              {topicalPacks.length > 0 ? (
                <div className="mt-4 rounded-[1.2rem] border border-white/10 bg-slate-950/40 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="eyebrow">More research collections</div>
                      <div className="mt-1 text-sm text-slate-300">
                        Search and filter topical collections by theme, source mix, and load state.
                      </div>
                    </div>
                    <Button
                      onClick={() => {
                        setPackQuery("");
                        setPackStatus("all");
                        setPackTag("");
                        setPackSource("");
                      }}
                      size="sm"
                      variant="subtle"
                    >
                      Clear collection filters
                    </Button>
                  </div>
                  <div className="mt-4 grid gap-3 xl:grid-cols-[1.3fr_0.8fr_0.8fr_0.8fr]">
                    <input
                      className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 text-sm text-white"
                      onChange={(event) => setPackQuery(event.target.value)}
                      placeholder="Search topical collections"
                      value={packQuery}
                    />
                    <select
                      className="h-11 rounded-2xl border border-white/10 bg-slate-950/60 px-4 text-sm text-white"
                      onChange={(event) => setPackStatus(event.target.value as "all" | "loaded" | "new")}
                      value={packStatus}
                    >
                      <option value="all">All states</option>
                      <option value="new">New only</option>
                      <option value="loaded">Loaded only</option>
                    </select>
                    <select
                      className="h-11 rounded-2xl border border-white/10 bg-slate-950/60 px-4 text-sm text-white"
                      onChange={(event) => setPackTag(event.target.value)}
                      value={packTag}
                    >
                      <option value="">All themes</option>
                      {packTagOptions.map((tag) => (
                        <option key={tag} value={tag}>
                          {tag}
                        </option>
                      ))}
                    </select>
                    <select
                      className="h-11 rounded-2xl border border-white/10 bg-slate-950/60 px-4 text-sm text-white"
                      onChange={(event) => setPackSource(event.target.value)}
                      value={packSource}
                    >
                      <option value="">All source mixes</option>
                      {packSourceOptions.map((source) => (
                        <option key={source.sourceId} value={source.sourceId}>
                          {source.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                    <div className="rounded-[1.1rem] border border-white/10 bg-slate-950/40 p-4">
                      <div className="eyebrow">Visible collections</div>
                      <div className="mt-2 text-2xl font-semibold text-white">{filteredPackStats.total}</div>
                    </div>
                    <div className="rounded-[1.1rem] border border-white/10 bg-slate-950/40 p-4">
                      <div className="eyebrow">Visible new</div>
                      <div className="mt-2 text-2xl font-semibold text-white">{filteredPackStats.new}</div>
                    </div>
                    <div className="rounded-[1.1rem] border border-white/10 bg-slate-950/40 p-4">
                      <div className="eyebrow">Visible loaded</div>
                      <div className="mt-2 text-2xl font-semibold text-white">{filteredPackStats.loaded}</div>
                    </div>
                    <div className="rounded-[1.1rem] border border-white/10 bg-slate-950/40 p-4">
                      <div className="eyebrow">Visible articles</div>
                      <div className="mt-2 text-2xl font-semibold text-white">{filteredPackStats.articles}</div>
                    </div>
                    <div className="rounded-[1.1rem] border border-white/10 bg-slate-950/40 p-4">
                      <div className="eyebrow">Visible citations</div>
                      <div className="mt-2 text-2xl font-semibold text-white">{filteredPackStats.citations}</div>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    {filteredTopicalPacks.map((pack) => (
                      <div className="rounded-[1rem] border border-white/10 bg-white/[0.03] p-4" key={pack.id}>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-sm font-semibold text-white">{pack.label}</div>
                            <p className="mt-2 text-sm leading-6 text-slate-300">
                              {pack.packSummary?.description ?? "Curated topical intake bundle."}
                            </p>
                            <div className="mt-3">
                              {loadedBundleIds.includes(pack.id) ? (
                                <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-emerald-100">
                                  Loaded
                                </span>
                              ) : (
                                <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-cyan-100">
                                  New collection
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-col gap-2">
                            <Button onClick={() => void importBundle(pack)} size="sm">
                              Load
                            </Button>
                            <Button
                              onClick={() => {
                                setBundleKind("packs");
                                setBundleStatus("new");
                                setBundleAdapter("workspace-files");
                                setBundleQuery(pack.label);
                              }}
                              size="sm"
                              variant="subtle"
                            >
                              Focus
                            </Button>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.18em] text-slate-400">
                          <span>{pack.recordCounts.articles} articles</span>
                          <span>{pack.recordCounts.sourceCitations ?? 0} citations</span>
                          <span>{pack.packSummary?.bundleCount ?? 0} bundles</span>
                        </div>
                        {(pack.packSummary?.tags ?? []).length ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {pack.packSummary?.tags?.map((tag) => (
                              <span
                                className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-cyan-100"
                                key={`${pack.id}-tag-${tag}`}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        ) : null}
                        {pack.packSummary?.sourceBreakdown?.length ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {pack.packSummary.sourceBreakdown.map((item) => (
                              <span
                                className="rounded-full border border-white/10 bg-slate-950/40 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-slate-300"
                                key={`${pack.id}-${item.sourceId}`}
                              >
                                {item.label} {item.articles}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                  {!filteredTopicalPacks.length ? (
                    <div className="mt-4 rounded-[1rem] border border-dashed border-white/10 bg-slate-950/40 p-4 text-sm text-slate-400">
                      No topical collections match the current gallery filters.
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
          {bundles.length ? (
            <div className="space-y-3">
              <div className="grid gap-3 md:grid-cols-[1.2fr_0.8fr]">
                <input
                  className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 text-sm text-white"
                  onChange={(event) => setBundleQuery(event.target.value)}
                  placeholder="Search generated bundles"
                  value={bundleQuery}
                />
                <div className="grid gap-3 md:grid-cols-3">
                  <select
                    className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 text-sm text-white"
                    onChange={(event) => setBundleAdapter(event.target.value as IngestionAdapter | "")}
                    value={bundleAdapter}
                  >
                    <option value="">All adapters</option>
                    <option value="pubmed">PubMed</option>
                    <option value="reddit">Reddit</option>
                    <option value="wordpress">Site archive</option>
                    <option value="youtube-transcripts">YouTube transcripts</option>
                    <option value="workspace-files">Workspace files</option>
                  </select>
                  <select
                    className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 text-sm text-white"
                    onChange={(event) => setBundleKind(event.target.value as "all" | "packs" | "sweeps")}
                    value={bundleKind}
                  >
                    <option value="all">All bundle kinds</option>
                    <option value="packs">Curated collections</option>
                    <option value="sweeps">Raw sweeps</option>
                  </select>
                  <select
                    className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 text-sm text-white"
                    onChange={(event) => setBundleStatus(event.target.value as "all" | "loaded" | "new" | "covered")}
                    value={bundleStatus}
                  >
                    <option value="all">All bundle states</option>
                    <option value="new">New only</option>
                    <option value="loaded">Loaded only</option>
                    <option value="covered">Covered by loaded collection</option>
                  </select>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
                <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/40 p-4">
                  <div className="eyebrow">Visible bundles</div>
                  <div className="mt-2 text-2xl font-semibold text-white">{filteredBundles.length}</div>
                </div>
                <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/40 p-4">
                  <div className="eyebrow">Curated collections</div>
                  <div className="mt-2 text-2xl font-semibold text-white">
                    {filteredBundles.filter((bundle) => String(bundle.query ?? "").startsWith("curated-pack")).length}
                  </div>
                </div>
                <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/40 p-4">
                  <div className="eyebrow">Loaded</div>
                  <div className="mt-2 text-2xl font-semibold text-white">
                    {filteredBundles.filter((bundle) => loadedBundleIds.includes(bundle.id)).length}
                  </div>
                </div>
                <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/40 p-4">
                  <div className="eyebrow">Covered</div>
                  <div className="mt-2 text-2xl font-semibold text-white">
                    {filteredBundles.filter((bundle) => !loadedBundleIds.includes(bundle.id) && coveredBundleIds.has(bundle.id)).length}
                  </div>
                </div>
                <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/40 p-4">
                  <div className="eyebrow">Citations</div>
                  <div className="mt-2 text-2xl font-semibold text-white">{bundleStats.citations}</div>
                </div>
                <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/40 p-4">
                  <div className="eyebrow">Articles</div>
                  <div className="mt-2 text-2xl font-semibold text-white">{bundleStats.articles}</div>
                </div>
              </div>
              {filteredBundles.map((bundle) => (
                <div className="rounded-[1.4rem] border border-white/10 bg-slate-950/40 p-4" key={bundle.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-white">{bundle.label}</div>
                      <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                        {adapterLabel(bundle.adapter)}
                      </div>
                      {loadedBundleIds.includes(bundle.id) ? (
                        <div className="mt-2 inline-flex rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-emerald-100">
                          Loaded into site index
                        </div>
                      ) : coveredBundleIds.has(bundle.id) ? (
                        <div className="mt-2 inline-flex rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-amber-100">
                          Covered by loaded collection
                        </div>
                      ) : (
                        <div className="mt-2 inline-flex rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-cyan-100">
                          New bundle
                        </div>
                      )}
                    </div>
                    <Button onClick={() => void importBundle(bundle)} size="sm">
                      Load bundle
                    </Button>
                  </div>
                  <div className="mt-3 text-sm text-slate-300">
                    {bundle.query ? `Query: ${bundle.query}` : "No query metadata"}
                  </div>
                  <div className="mt-2 text-xs text-slate-500">
                    {bundle.recordCounts.articles} articles • {bundle.recordCounts.documents} documents •{" "}
                    {bundle.recordCounts.transcripts} transcripts • {bundle.recordCounts.sourceCitations ?? 0} citations •{" "}
                    {formatDate(bundle.createdAt)}
                  </div>
                </div>
              ))}
              {!filteredBundles.length ? (
                <div className="rounded-[1.4rem] border border-dashed border-white/10 bg-slate-950/30 p-5 text-sm leading-6 text-slate-400">
                  No generated bundles matched the current filter.
                </div>
              ) : null}
            </div>
          ) : (
            <div className="rounded-[1.4rem] border border-dashed border-white/10 bg-slate-950/30 p-5 text-sm leading-6 text-slate-400">
              No generated pipeline bundles yet. Start the companion with <code className="text-cyan-200">npm run server</code> and run a job from the UI, or use the fallback command path.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
