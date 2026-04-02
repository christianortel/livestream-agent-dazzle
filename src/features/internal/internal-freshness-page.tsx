import { Link } from "react-router-dom";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCreatorRefreshPlan } from "@/hooks/use-creator-refresh-plan";
import { useVaultData } from "@/hooks/use-vault-data";
import {
  getCreatorRefreshActionSummary,
  getCreatorRefreshCadenceSummary,
  getLinkedContentCounts,
  getSourceFreshnessSummary,
  getSourceImportSummary,
  PUBLIC_CREATOR_SOURCE_IDS,
} from "@/lib/catalog";

function formatFreshnessLabel(value?: string) {
  if (!value) return "No refresh recorded";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "No refresh recorded";
  return parsed.toLocaleDateString();
}

function getAgeInDays(value?: string) {
  if (!value) return Number.POSITIVE_INFINITY;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return Number.POSITIVE_INFINITY;
  const diff = Date.now() - parsed.getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

export function InternalFreshnessPage() {
  const data = useVaultData();
  const scheduledPlan = useCreatorRefreshPlan();

  const creatorSources = PUBLIC_CREATOR_SOURCE_IDS
    .map((sourceId) => {
      const source = data.sources.find((item) => item.id === sourceId);
      if (!source) return null;

      const freshness = getSourceFreshnessSummary(data, sourceId);
      const cadence = getCreatorRefreshCadenceSummary(data, sourceId);
      const action = getCreatorRefreshActionSummary(data, sourceId);
      const importSummary = getSourceImportSummary(data, sourceId);
      const counts = getLinkedContentCounts(data, sourceId);
      const freshnessAnchor = freshness.latestImportedAt ?? freshness.latestUpdatedAt;
      const ageInDays = getAgeInDays(freshnessAnchor);

      return {
        source,
        freshness,
        cadence,
        action,
        importSummary,
        counts,
        ageInDays,
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .sort((left, right) => {
      const rightFresh = right.freshness.latestImportedAt ?? right.freshness.latestUpdatedAt ?? "";
      const leftFresh = left.freshness.latestImportedAt ?? left.freshness.latestUpdatedAt ?? "";
      if (rightFresh !== leftFresh) return rightFresh.localeCompare(leftFresh);
      return right.freshness.linkedRecords - left.freshness.linkedRecords;
    });

  const refreshQueue = [...creatorSources]
    .sort((left, right) => right.cadence.queueScore - left.cadence.queueScore)
    .slice(0, 8);

  const lowImportHighLinkedSources = [...creatorSources]
    .filter((item) => item.freshness.linkedRecords >= 4 && item.freshness.importedRecords <= 1)
    .sort((left, right) => {
      if (right.freshness.linkedRecords !== left.freshness.linkedRecords) {
        return right.freshness.linkedRecords - left.freshness.linkedRecords;
      }
      return right.counts.compounds - left.counts.compounds;
    })
    .slice(0, 8);

  const staleSources = [...creatorSources]
    .sort((left, right) => right.ageInDays - left.ageInDays)
    .slice(0, 8);

  const recentlyRefreshed = creatorSources.slice(0, 8);
  const overdueSources = creatorSources.filter((item) => item.cadence.dueStatus === "overdue");
  const dueSoonSources = creatorSources.filter((item) => item.cadence.dueStatus === "due-soon");
  const healthySources = creatorSources.filter((item) => item.cadence.dueStatus === "healthy");
  const actionSummaries = [...creatorSources].reduce<
    Array<{
      label: ReturnType<typeof getCreatorRefreshActionSummary>["label"];
      count: number;
      highUrgency: number;
      detail: string;
    }>
  >((acc, item) => {
    const current = acc.find((entry) => entry.label === item.action.label);
    if (current) {
      current.count += 1;
      if (item.action.urgency === "high") current.highUrgency += 1;
      return acc;
    }
    acc.push({
      label: item.action.label,
      count: 1,
      highUrgency: item.action.urgency === "high" ? 1 : 0,
      detail: item.action.detail,
    });
    return acc;
  }, [])
    .sort((left, right) => {
      if (right.highUrgency !== left.highUrgency) return right.highUrgency - left.highUrgency;
      if (right.count !== left.count) return right.count - left.count;
      return left.label.localeCompare(right.label);
    })
    .slice(0, 6);

  const staleThreshold = 45;
  const staleCount = creatorSources.filter((item) => item.ageInDays >= staleThreshold).length;
  const importedLaneCount = creatorSources.filter((item) => item.freshness.importedRecords > 0).length;

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: "Internal", href: "/internal" }, { label: "Freshness review" }]} />

      <section className="panel space-y-5 p-6">
        <div className="eyebrow">Creator freshness review</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <h1 className="text-4xl font-semibold text-white">Freshness and backlog review</h1>
            <p className="text-sm leading-7 text-slate-300">
              This internal view keeps creator lanes sortable by real freshness so backlog work is
              driven by what is stale, thin, or only lightly imported instead of static priority
              order alone.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/internal">
              <Button variant="ghost">Back to internal hub</Button>
            </Link>
            <Link to="/research?view=creator-insights">
              <Button variant="secondary">Open creator insights</Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Tracked creator lanes</div>
          <div className="text-2xl font-semibold text-white">{creatorSources.length}</div>
          <div className="text-sm text-slate-400">Named creator sources in the current public research map</div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Imported lanes</div>
          <div className="text-2xl font-semibold text-white">{importedLaneCount}</div>
          <div className="text-sm text-slate-400">Sources with at least one imported creator-backed record</div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Stale lanes</div>
          <div className="text-2xl font-semibold text-white">{staleCount}</div>
          <div className="text-sm text-slate-400">Sources older than {staleThreshold} days by last refresh signal</div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Due this week</div>
          <div className="text-2xl font-semibold text-white">{overdueSources.length + dueSoonSources.length}</div>
          <div className="text-sm text-slate-400">Creator lanes that should be reviewed now or within the next 7 days</div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Thin import depth</div>
          <div className="text-2xl font-semibold text-white">{lowImportHighLinkedSources.length}</div>
          <div className="text-sm text-slate-400">Lanes with real linked reading already present but weak imported depth</div>
        </Card>
      </section>

      {scheduledPlan.enabled && scheduledPlan.items.length ? (
        <section className="panel space-y-4 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="eyebrow">Automated creator refresh schedule</div>
              <h2 className="text-2xl font-semibold text-white">Daily scheduled batch</h2>
              <p className="mt-2 max-w-4xl text-sm leading-7 text-slate-300">
                The background scheduler now writes a durable creator refresh batch every day, so
                the next sweep no longer depends on memory or manual queue rebuilding.
              </p>
            </div>
            <div className="grid gap-2 text-sm text-slate-300 sm:text-right">
              <div>
                Last automated run: <span className="text-white">{formatFreshnessLabel(scheduledPlan.generatedAt ?? undefined)}</span>
              </div>
              <div>
                Next scheduled run: <span className="text-white">{formatFreshnessLabel(scheduledPlan.nextScheduledRunAt ?? undefined)}</span>
              </div>
            </div>
          </div>
          <div className="grid gap-4 xl:grid-cols-3">
            {scheduledPlan.items.map((item) => (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={item.presetId}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="eyebrow">
                      {item.dueStatus === "unscheduled"
                        ? "First scheduled pass"
                        : item.dueStatus === "due-now"
                          ? `Due now${item.daysOverdue ? ` · ${item.daysOverdue}d overdue` : ""}`
                          : "Queued on cadence"}
                    </div>
                    <h3 className="text-lg font-semibold text-white">{item.label}</h3>
                  </div>
                  <div className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-slate-300">
                    {item.cadenceDays}d cadence
                  </div>
                </div>
                <div className="mt-3 text-sm leading-7 text-slate-300">{item.description}</div>
                <div className="mt-4 text-sm text-slate-400">
                  Targets: <span className="text-white">{item.sourceNames.join(", ")}</span>
                </div>
                <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-3 text-sm text-slate-300">
                  <div className="eyebrow">Runbook</div>
                  <div className="mt-1 font-medium text-white">{item.runbookLabel}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="grid gap-6 xl:grid-cols-2">
        <Card className="space-y-4 p-5">
          <div>
            <div className="eyebrow">Needs refresh</div>
            <h2 className="text-2xl font-semibold text-white">Oldest creator lanes first</h2>
          </div>
          <div className="space-y-3">
            {staleSources.map(({ source, freshness, counts, ageInDays }) => (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={`stale-${source.id}`}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="eyebrow">{ageInDays === Number.POSITIVE_INFINITY ? "No refresh signal" : `${ageInDays} days old`}</div>
                    <h3 className="text-lg font-semibold text-white">{source.name}</h3>
                  </div>
                  <div className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-slate-300">
                    {source.type.replace(/-/g, " ")}
                  </div>
                </div>
                <div className="mt-3 text-sm leading-7 text-slate-300">{source.shortDescription}</div>
                <div className="mt-4 grid gap-3 text-sm text-slate-400 sm:grid-cols-2">
                  <div>Latest imported: <span className="text-white">{formatFreshnessLabel(freshness.latestImportedAt)}</span></div>
                  <div>Latest update: <span className="text-white">{formatFreshnessLabel(freshness.latestUpdatedAt)}</span></div>
                  <div>Linked records: <span className="text-white">{freshness.linkedRecords}</span></div>
                  <div>Compounds linked: <span className="text-white">{counts.compounds}</span></div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div>
            <div className="eyebrow">Recently refreshed</div>
            <h2 className="text-2xl font-semibold text-white">Strongest current creator lanes</h2>
          </div>
          <div className="space-y-3">
            {recentlyRefreshed.map(({ source, freshness, importSummary, counts }) => (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={`fresh-${source.id}`}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="eyebrow">
                      {freshness.latestImportedAt ? "Recently imported" : "Linked and current"}
                    </div>
                    <h3 className="text-lg font-semibold text-white">{source.name}</h3>
                  </div>
                  <div className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-cyan-100">
                    {formatFreshnessLabel(freshness.latestImportedAt ?? freshness.latestUpdatedAt)}
                  </div>
                </div>
                <div className="mt-3 text-sm leading-7 text-slate-300">{source.shortDescription}</div>
                <div className="mt-4 grid gap-3 text-sm text-slate-400 sm:grid-cols-2">
                  <div>Imported records: <span className="text-white">{freshness.importedRecords}</span></div>
                  <div>Citation chunks: <span className="text-white">{importSummary.citationChunks}</span></div>
                  <div>Linked records: <span className="text-white">{freshness.linkedRecords}</span></div>
                  <div>Compounds linked: <span className="text-white">{counts.compounds}</span></div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {lowImportHighLinkedSources.length ? (
        <section className="panel space-y-4 p-6">
          <div>
            <div className="eyebrow">Import depth gaps</div>
            <h2 className="text-2xl font-semibold text-white">Linked reading is ahead of imported depth</h2>
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            {lowImportHighLinkedSources.map(({ source, freshness, counts, cadence, action }) => (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={`thin-import-${source.id}`}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="eyebrow">
                      {cadence.dueStatus === "overdue"
                        ? "Overdue import depth"
                        : cadence.dueStatus === "due-soon"
                          ? "Import follow-up due soon"
                          : "Import depth still thin"}
                    </div>
                    <h3 className="text-lg font-semibold text-white">{source.name}</h3>
                  </div>
                  <div className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-slate-300">
                    {source.type.replace(/-/g, " ")}
                  </div>
                </div>
                <div className="mt-3 text-sm leading-7 text-slate-300">{source.shortDescription}</div>
                <div className="mt-4 grid gap-3 text-sm text-slate-400 sm:grid-cols-2">
                  <div>Imported records: <span className="text-white">{freshness.importedRecords}</span></div>
                  <div>Linked records: <span className="text-white">{freshness.linkedRecords}</span></div>
                  <div>Compounds linked: <span className="text-white">{counts.compounds}</span></div>
                  <div>Next review: <span className="text-white">{formatFreshnessLabel(cadence.nextReviewAt)}</span></div>
                </div>
                <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-3 text-sm text-slate-300">
                  <div className="eyebrow">
                    {action.urgency === "high"
                      ? "Best next pass now"
                      : action.urgency === "medium"
                        ? "Best next pass soon"
                        : "Current next pass"}
                  </div>
                  <div className="mt-1 font-medium text-white">{action.label}</div>
                  <div className="mt-1 leading-6 text-slate-400">{action.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="grid gap-6 xl:grid-cols-3">
        <Card className="space-y-4 p-5">
          <div>
            <div className="eyebrow">Cadence queue</div>
            <h2 className="text-2xl font-semibold text-white">Refresh next</h2>
          </div>
          <div className="space-y-3">
            {refreshQueue.map(({ source, cadence, freshness, action }) => (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={`queue-${source.id}`}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="eyebrow">
                      {cadence.dueStatus === "overdue"
                        ? "Overdue"
                        : cadence.dueStatus === "due-soon"
                          ? "Due soon"
                          : cadence.dueStatus === "unscheduled"
                            ? "No cadence anchor"
                            : "Healthy cadence"}
                    </div>
                    <h3 className="text-lg font-semibold text-white">{source.name}</h3>
                  </div>
                  <div className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-slate-300">
                    {cadence.cadenceDays}d cadence
                  </div>
                </div>
                <div className="mt-4 grid gap-3 text-sm text-slate-400">
                  <div>Last anchor: <span className="text-white">{formatFreshnessLabel(cadence.lastAnchor)}</span></div>
                  <div>Next review: <span className="text-white">{formatFreshnessLabel(cadence.nextReviewAt)}</span></div>
                  <div>Imported records: <span className="text-white">{freshness.importedRecords}</span></div>
                </div>
                <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-3 text-sm text-slate-300">
                  <div className="eyebrow">
                    {action.urgency === "high"
                      ? "Best next pass now"
                      : action.urgency === "medium"
                        ? "Best next pass soon"
                        : "Current next pass"}
                  </div>
                  <div className="mt-1 font-medium text-white">{action.label}</div>
                  <div className="mt-1 leading-6 text-slate-400">{action.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div>
            <div className="eyebrow">Due states</div>
            <h2 className="text-2xl font-semibold text-white">Cadence health</h2>
          </div>
          <div className="space-y-3 text-sm text-slate-300">
            <div className="rounded-2xl border border-rose-400/20 bg-rose-400/10 p-4">
              <div className="eyebrow text-rose-100">Overdue now</div>
              <div className="mt-1 text-2xl font-semibold text-white">{overdueSources.length}</div>
              <div className="mt-2 text-slate-300">Lanes past their current review window.</div>
            </div>
            <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-4">
              <div className="eyebrow text-amber-100">Due soon</div>
              <div className="mt-1 text-2xl font-semibold text-white">{dueSoonSources.length}</div>
              <div className="mt-2 text-slate-300">Lanes that should refresh within the next 7 days.</div>
            </div>
            <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4">
              <div className="eyebrow text-emerald-100">Healthy cadence</div>
              <div className="mt-1 text-2xl font-semibold text-white">{healthySources.length}</div>
              <div className="mt-2 text-slate-300">Lanes still inside their current review interval.</div>
            </div>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div>
            <div className="eyebrow">Cadence rules</div>
            <h2 className="text-2xl font-semibold text-white">How the queue is built</h2>
          </div>
          <div className="space-y-3 text-sm leading-7 text-slate-300">
            <p>
              Featured and thinly imported creator lanes review faster than mature archives so the queue keeps public research depth moving instead of over-refreshing already strong sources.
            </p>
            <p>
              Current cadence windows tighten when a lane has no imported records yet, and they tighten again when a lane already drives a larger linked reading footprint.
            </p>
            <p>
              The daily background scheduler now writes the next creator refresh batch automatically, while this page stays useful for auditing why lanes are due and which follow-up type is safest.
            </p>
            <p>
              Lanes with strong linked reading but thin imported depth are now called out separately so the queue can prioritize real content-deepening work instead of looking only at age.
            </p>
          </div>
        </Card>
      </section>

      <section className="panel space-y-4 p-6">
        <div>
          <div className="eyebrow">Best safe next passes</div>
          <h2 className="text-2xl font-semibold text-white">Action matrix for the current creator queue</h2>
        </div>
        <div className="grid gap-4 xl:grid-cols-3">
          {actionSummaries.map((entry) => (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={`action-${entry.label}`}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="eyebrow">
                    {entry.highUrgency ? `${entry.highUrgency} urgent lane${entry.highUrgency === 1 ? "" : "s"}` : "No urgent lanes"}
                  </div>
                  <h3 className="text-lg font-semibold text-white">{entry.label}</h3>
                </div>
                <div className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-slate-300">
                  {entry.count} lane{entry.count === 1 ? "" : "s"}
                </div>
              </div>
              <div className="mt-3 text-sm leading-7 text-slate-300">{entry.detail}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
