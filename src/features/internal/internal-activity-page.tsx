import { Link } from "react-router-dom";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useVaultData } from "@/hooks/use-vault-data";
import {
  getTrendingPeptides,
  getTrendingPeptideDiagnostics,
  getTrendingPeptideReadinessSummary,
} from "@/lib/catalog";

function formatDateTime(value?: string) {
  if (!value) return "No activity recorded";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "No activity recorded";
  return parsed.toLocaleString();
}

export function InternalActivityPage() {
  const data = useVaultData();

  const trending = getTrendingPeptides(data, 8);
  const trendDiagnostics = getTrendingPeptideDiagnostics(data, 6);
  const readiness = getTrendingPeptideReadinessSummary(data);
  const recentViews = data.recentViews;
  const entityTypeCounts = recentViews.reduce<Record<string, number>>((acc, view) => {
    acc[view.entityType] = (acc[view.entityType] ?? 0) + 1;
    return acc;
  }, {});

  const topEntityTypes = Object.entries(entityTypeCounts)
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, 6);

  const latestViews = recentViews.slice(0, 10);

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: "Internal", href: "/internal" }, { label: "Activity review" }]} />

      <section className="panel space-y-5 p-6">
        <div className="eyebrow">Trend and activity review</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <h1 className="text-4xl font-semibold text-white">Local activity and trend signals</h1>
            <p className="text-sm leading-7 text-slate-300">
              This internal view shows what the merged recent-view model is actually feeding into
              the public trending lanes so trend surfacing can be verified directly instead of being
              inferred from public UI alone.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/internal">
              <Button variant="ghost">Back to internal hub</Button>
            </Link>
            <Link to="/research">
              <Button variant="secondary">Open research</Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Recent views</div>
          <div className="text-2xl font-semibold text-white">{recentViews.length}</div>
          <div className="text-sm text-slate-400">
            Merged recent-view records currently driving activity-sensitive ranking
          </div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Trend mode</div>
          <div className="text-2xl font-semibold text-white">
            {trending.mode === "activity" ? "Activity" : "Fallback"}
          </div>
          <div className="text-sm text-slate-400">
            {trending.mode === "activity"
              ? "Recent browsing is strong enough to drive the public trend lane."
              : "Starter-compound fallback is still carrying the public trend lane."}
          </div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Active compounds</div>
          <div className="text-2xl font-semibold text-white">{trending.activePeptideCount}</div>
          <div className="text-sm text-slate-400">
            Compounds receiving activity weight from recent browsing
          </div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Supporting views</div>
          <div className="text-2xl font-semibold text-white">{trending.recentViewCount}</div>
          <div className="text-sm text-slate-400">
            Recent views contributing to the current trend feed
          </div>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <Card className="space-y-4 p-5">
          <div>
            <div className="eyebrow">Readiness state</div>
            <h2 className="text-2xl font-semibold text-white">
              How close the trend model is to standing on activity
            </h2>
          </div>
          <div className="space-y-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="eyebrow">
                {readiness.readinessState === "activity-ready"
                  ? "Activity-ready"
                  : readiness.readinessState === "near-ready"
                    ? "Near-ready"
                    : "Fallback-heavy"}
              </div>
              <div className="mt-2 text-sm leading-7 text-slate-300">
                {readiness.mode === "activity"
                  ? "Recent-view signal is already strong enough to drive public trend lanes without leaning on fallback-first ranking."
                  : "Recent-view signal still needs more browsing activity before it can consistently outrank fallback starter coverage."}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="eyebrow">Best safe next move</div>
              <div className="mt-2 text-base font-semibold text-white">
                {readiness.recommendedAction}
              </div>
              <div className="mt-2 text-sm leading-7 text-slate-400">
                {readiness.recommendedAction === "No extra readiness work needed"
                  ? "No readiness rescue is needed right now. Treat this as normal local trend maintenance."
                  : readiness.recommendedAction === "Keep collecting mixed browsing signals"
                    ? "The model still needs both more distinct compound activity and more supporting related-page activity."
                    : readiness.recommendedAction === "Add more compound/detail touches"
                      ? "Compound-specific browsing is still too thin relative to related-page support."
                      : "Related-page support is still too thin relative to direct compound activity."}
              </div>
            </div>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div>
            <div className="eyebrow">Threshold gaps</div>
            <h2 className="text-2xl font-semibold text-white">
              What is still missing before fallback pressure drops
            </h2>
          </div>
          <div className="space-y-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="eyebrow">Distinct active compounds</div>
              <div className="mt-1 text-2xl font-semibold text-white">
                {readiness.activePeptideCount} / {readiness.activePeptideTarget}
              </div>
              <div className="mt-2 text-sm text-slate-400">
                {readiness.activePeptideGap
                  ? `${readiness.activePeptideGap} more compound signal${readiness.activePeptideGap === 1 ? "" : "s"} needed`
                  : "Current compound depth clears the activity threshold"}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="eyebrow">Supporting recent views</div>
              <div className="mt-1 text-2xl font-semibold text-white">
                {readiness.recentViewCount} / {readiness.recentViewTarget}
              </div>
              <div className="mt-2 text-sm text-slate-400">
                {readiness.recentViewGap
                  ? `${readiness.recentViewGap} more supporting touch${readiness.recentViewGap === 1 ? "" : "es"} needed`
                  : "Current supporting activity clears the readiness threshold"}
              </div>
            </div>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div>
            <div className="eyebrow">Current mode guardrail</div>
            <h2 className="text-2xl font-semibold text-white">
              Why the public trend feed is in this mode
            </h2>
          </div>
          <div className="space-y-3 text-sm leading-7 text-slate-300">
            <p>
              The trend model switches to activity mode when either the number of active compounds or
              the supporting recent-view count is strong enough to trust current behavior over the
              starter fallback set.
            </p>
            <p>
              Thresholds right now:{" "}
              <span className="text-white">{readiness.activePeptideTarget} active compounds</span>{" "}
              or{" "}
              <span className="text-white">{readiness.recentViewTarget} supporting recent views</span>.
            </p>
            <p>
              The feed merges on-device recent views with shared recent-view data when the shared
              analytics path is available, and falls back cleanly when that shared path is missing.
            </p>
          </div>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <Card className="space-y-4 p-5">
          <div>
            <div className="eyebrow">Current trend lane</div>
            <h2 className="text-2xl font-semibold text-white">
              Compounds the shared helper is elevating
            </h2>
          </div>
          <div className="space-y-3">
            {trendDiagnostics.map((entry) => (
              <div
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                key={entry.peptide.id}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="eyebrow">
                      {trending.mode === "activity" ? "Activity-weighted" : "Fallback starter"}
                    </div>
                    <h3 className="text-lg font-semibold text-white">{entry.peptide.name}</h3>
                  </div>
                  <Link className="text-sm text-cyan-300" to={`/peptides/${entry.peptide.slug}`}>
                    Open compound
                  </Link>
                </div>
                <div className="mt-3 text-sm leading-7 text-slate-300">{entry.peptide.summary}</div>
                <div className="mt-3 text-sm text-slate-400">
                  Score {entry.score} | {entry.count} supporting touches
                </div>
                {entry.drivers.length ? (
                  <div className="mt-3 grid gap-2">
                    {entry.drivers.map((driver) => (
                      <div
                        className="rounded-xl border border-white/10 bg-black/20 px-3 py-2"
                        key={`${entry.peptide.id}-${driver.entityType}-${driver.title}-${driver.viewedAt}`}
                      >
                        <div className="text-[11px] uppercase tracking-[0.16em] text-slate-500">
                          {driver.entityType}
                        </div>
                        <div className="mt-1 text-sm text-slate-200">{driver.title}</div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
            {!trendDiagnostics.length &&
              trending.items.map((peptide) => (
                <div
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                  key={peptide.id}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="eyebrow">
                        {trending.mode === "activity" ? "Activity-weighted" : "Fallback starter"}
                      </div>
                      <h3 className="text-lg font-semibold text-white">{peptide.name}</h3>
                    </div>
                    <Link className="text-sm text-cyan-300" to={`/peptides/${peptide.slug}`}>
                      Open compound
                    </Link>
                  </div>
                  <div className="mt-3 text-sm leading-7 text-slate-300">{peptide.summary}</div>
                </div>
              ))}
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div>
            <div className="eyebrow">Recent view mix</div>
            <h2 className="text-2xl font-semibold text-white">What users touched most recently</h2>
          </div>
          <div className="space-y-3">
            {topEntityTypes.map(([entityType, count]) => (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={entityType}>
                <div className="flex items-center justify-between gap-4">
                  <div className="eyebrow">{entityType}</div>
                  <div className="text-lg font-semibold text-white">{count}</div>
                </div>
              </div>
            ))}
            {!topEntityTypes.length ? (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">
                No recent views are recorded yet, so the public trend lane is still relying on
                fallback starter compounds.
              </div>
            ) : null}
          </div>
        </Card>
      </section>

      <section className="panel space-y-4 p-6">
        <div>
          <div className="eyebrow">Latest trend activity</div>
          <h2 className="text-2xl font-semibold text-white">Most recent viewed records</h2>
        </div>
        <div className="space-y-3">
          {latestViews.map((view) => (
            <div
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
              key={`${view.entityType}-${view.entityId}-${view.viewedAt}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="eyebrow">{view.entityType}</div>
                  <h3 className="text-lg font-semibold text-white">{view.title}</h3>
                </div>
                <div className="text-sm text-slate-400">{formatDateTime(view.viewedAt)}</div>
              </div>
            </div>
          ))}
          {!latestViews.length ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">
              No recent view history is available yet from either the current device or the shared recent-view feed.
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
