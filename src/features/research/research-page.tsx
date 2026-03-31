import { BookOpenText, BrainCircuit, FileStack, Mic2, SearchCheck, Sparkles } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useMemo } from "react";
import { ArticleCard, DocumentCard, PeptideCard, TopicCard, TranscriptCard } from "@/components/cards";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useVaultData } from "@/hooks/use-vault-data";
import {
  getCreatorRefreshCadenceRollup,
  getCreatorRefreshPriorityPreview,
  getCreatorRefreshCadenceSummary,
  getFreshCreatorHighlights,
  getSourceFreshnessSummary,
  getTrendingPeptides,
  getLinkedContentCounts,
  getSourceImportSummary,
  isPublicCreatorSourceId,
} from "@/lib/catalog";

type ResearchView = "overview" | "studies" | "creator-insights" | "guides" | "ai-research";

const viewConfig: Array<{
  id: ResearchView;
  label: string;
  icon: typeof BookOpenText;
  description: string;
  deepLink: string;
}> = [
  {
    id: "overview",
    label: "Overview",
    icon: Sparkles,
    description: "Start with the strongest current reading, the main research paths, and the best next place to keep exploring.",
    deepLink: "/research",
  },
  {
    id: "studies",
    label: "Studies",
    icon: BookOpenText,
    description: "PubMed-style literature, study-backed reading, and research-driven material tied to compounds and health topics.",
    deepLink: "/articles?track=pubmed",
  },
  {
    id: "creator-insights",
    label: "Creator insights",
    icon: Mic2,
    description: "Long-form articles, interviews, podcasts, and transcripts from the broader performance ecosystem.",
    deepLink: "/transcripts",
  },
  {
    id: "guides",
    label: "Guides",
    icon: FileStack,
    description: "Documents, explainers, and reference-style material when you want more structure than a single article.",
    deepLink: "/documents",
  },
  {
    id: "ai-research",
    label: "AI research",
    icon: BrainCircuit,
    description: "Use the assistant to compare compounds, connect sources, and move faster through complex research themes.",
    deepLink: "/assistant",
  },
];

function formatShortDate(value?: string) {
  if (!value) return "Awaiting schedule";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Awaiting schedule";
  return parsed.toLocaleDateString();
}

export function ResearchPage() {
  const data = useVaultData();
  const [params, setParams] = useSearchParams();
  const rawView = params.get("view") ?? "overview";
  const view: ResearchView =
    rawView === "literature"
      ? "studies"
      : rawView === "articles" || rawView === "transcripts"
        ? "creator-insights"
        : rawView === "documents"
          ? "guides"
          : rawView === "assistant"
            ? "ai-research"
            : "overview";

  const currentView = viewConfig.find((item) => item.id === view) ?? viewConfig[0];
  const studies = useMemo(
    () => data.articles.filter((item) => item.sourceId === "src-pubmed").slice(0, 9),
    [data.articles],
  );
  const creatorArticles = useMemo(
    () =>
      data.articles
        .filter((item) => isPublicCreatorSourceId(item.sourceId))
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
        .slice(0, 6),
    [data.articles],
  );
  const creatorTranscripts = useMemo(
    () =>
      data.transcripts
        .filter((item) => isPublicCreatorSourceId(item.sourceId))
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
        .slice(0, 6),
    [data.transcripts],
  );
  const guides = useMemo(() => data.documents.slice(0, 6), [data.documents]);
  const featuredTopics = data.topics.filter((item) => item.featured).slice(0, 4);
  const freshCreatorHighlights = useMemo(
    () => getFreshCreatorHighlights(data, 6),
    [data.articles, data.documents, data.transcripts],
  );
  const trendingPeptideFeed = useMemo(() => getTrendingPeptides(data, 4), [data]);
  const creatorFreshnessRollup = useMemo(
    () => getCreatorRefreshCadenceRollup(data),
    [data.sources, data.articles, data.documents, data.transcripts],
  );
  const creatorRefreshPriorityPreview = useMemo(
    () => getCreatorRefreshPriorityPreview(data, 3),
    [data.sources, data.articles, data.documents, data.transcripts],
  );

  const stats = [
    {
      label: "Studies",
      value: data.articles.filter((item) => item.sourceId === "src-pubmed").length,
      hint: "PubMed-style literature currently available",
    },
    {
      label: "Creator insights",
      value: data.articles.filter((item) => item.sourceId !== "src-pubmed").length + data.transcripts.length,
      hint: "Creator articles, interviews, and transcript-backed material",
    },
    {
      label: "Guides",
      value: data.documents.length,
      hint: "Documents and structured long-form references",
    },
    {
      label: "Topics",
      value: data.topics.length,
      hint: "Performance, endocrine, recovery, and health themes",
    },
  ];

  const researchPaths = [
    {
      title: "Studies",
      description: "Go here when you want the literature and abstract-backed side of the site first.",
      to: "/research?view=studies",
      icon: BookOpenText,
    },
    {
      title: "Creator insights",
      description: "Use creator material when you want practical interpretation, interviews, and applied discussion.",
      to: "/research?view=creator-insights",
      icon: Mic2,
    },
    {
      title: "Guides",
      description: "Use guides for longer-form reading, documents, and reference-style explainers.",
      to: "/research?view=guides",
      icon: FileStack,
    },
    {
      title: "AI research",
      description: "Use the assistant when you want quicker synthesis before opening the deeper reading.",
      to: "/research?view=ai-research",
      icon: BrainCircuit,
    },
  ];

  const browseLinks = [
    { label: "Browse all studies", href: "/articles?track=pubmed" },
    { label: "Browse creator reading", href: "/transcripts" },
    { label: "Browse guides", href: "/documents" },
  ];
  const creatorSourceGroups = useMemo(() => {
    const sourceMap = new Map(data.sources.map((source) => [source.id, source]));
    const buildGroup = (title: string, description: string, sourceIds: string[]) => ({
      title,
      description,
      items: sourceIds
        .map((sourceId) => {
            const source = sourceMap.get(sourceId);
            if (!source) return null;
            const counts = getLinkedContentCounts(data, sourceId);
            const importSummary = getSourceImportSummary(data, sourceId);
            const freshness = getSourceFreshnessSummary(data, sourceId);
            const cadence = getCreatorRefreshCadenceSummary(data, sourceId);
            return {
              source,
              counts,
              importSummary,
              freshness,
              cadence,
            };
          })
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
        .sort((left, right) => {
          if (right.cadence.queueScore !== left.cadence.queueScore) {
            return right.cadence.queueScore - left.cadence.queueScore;
          }
          const rightFresh = right.freshness.latestImportedAt ?? right.freshness.latestUpdatedAt ?? "";
          const leftFresh = left.freshness.latestImportedAt ?? left.freshness.latestUpdatedAt ?? "";
          if (rightFresh !== leftFresh) return rightFresh.localeCompare(leftFresh);
          if (right.freshness.importedRecords !== left.freshness.importedRecords) {
            return right.freshness.importedRecords - left.freshness.importedRecords;
          }
          return right.freshness.linkedRecords - left.freshness.linkedRecords;
        }),
    });

    return [
      buildGroup(
        "PED and bodybuilding voices",
        "The main public creator lane for bodybuilding, PED education, bloodwork, and applied performance discussion.",
        [
          "src-mpmd",
          "src-vigorous-steve",
          "src-chase-irons",
          "src-greg-doucette",
          "src-tclinic-usa",
          "src-the-man-lab",
          "src-first-detachment",
        ],
      ),
      buildGroup(
        "Peptide-first voices",
        "Peptide explainers, public study review, and peptide-centered channels that fit the product directly.",
        ["src-peptide-buddy", "src-tanner-tattered", "src-jacob-nach", "src-nyle-nayga"],
      ),
      buildGroup(
        "Longevity and health voices",
        "Secondary expansion lanes for longevity, biomarkers, sleep, training, and broader health optimization.",
        [
          "src-huberman",
          "src-peter-attia",
          "src-bryan-johnson",
          "src-david-sinclair",
          "src-valter-longo",
          "src-gary-brecka",
          "src-ultimate-human",
          "src-leo-longevity",
          "src-paul-saladino",
          "src-santa-cruz-paleo",
          "src-squat-university",
        ],
      ),
      buildGroup(
        "Catalog and vendor expansion targets",
        "Public product-catalog sources that broaden vendor shelves, supplies, aliases, and compound discovery across peptides and adjacent support products.",
        ["src-omegamino", "src-alpha-biomed-labs", "src-activepharm", "src-ruobio"],
      ),
    ];
  }, [data]);

  const researchTileClassName =
    "group relative overflow-hidden rounded-[1.35rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.045),rgba(255,255,255,0.02))] shadow-[0_18px_45px_rgba(2,8,20,0.24)] transition duration-300 hover:-translate-y-1 hover:border-cyan-400/20 hover:bg-white/[0.07]";

  return (
    <div className="space-y-8 overflow-x-hidden">
      <section className="panel relative z-10 isolate -mx-4 rounded-none border-x-0 border-t-0 space-y-5 overflow-hidden p-5 shadow-none sm:mx-0 sm:rounded-3xl sm:border sm:p-6 sm:shadow-panel">
        <div className="eyebrow">Research hub</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-4xl space-y-3">
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">Research</h1>
            <p className="text-sm leading-7 text-slate-300">
              Explore studies, creator insights, guides, and AI-assisted research tied to peptides,
              PEDs, bloodwork, recovery, training, and broader performance topics. Start here when
              you want the strongest public reading paths first, with the assistant and reading hubs
              helping you decide what to open next.
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-3 sm:w-auto">
            <Link to="/assistant">
              <Button variant="secondary">Ask assistant</Button>
            </Link>
            <Link to={currentView.deepLink}>
              <Button variant="ghost">Open full {currentView.label.toLowerCase()}</Button>
            </Link>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {viewConfig.map((item) => {
            const Icon = item.icon;
            return (
              <button
                className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm transition ${
                  view === item.id
                    ? "border-cyan-300/40 bg-cyan-400/10 text-white"
                    : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.06]"
                }`}
                key={item.id}
                onClick={() =>
                  setParams((current) => {
                    if (item.id === "overview") current.delete("view");
                    else current.set("view", item.id);
                    return current;
                  })
                }
                type="button"
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>
        <div className={`${researchTileClassName} p-4`}>
          <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
          <div className="absolute right-[-20%] top-[-24%] h-24 w-24 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15" />
          <div className="text-sm font-medium text-white">{currentView.label}</div>
          <div className="mt-2 text-sm leading-7 text-slate-300">{currentView.description}</div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div className="panel space-y-2 p-4" key={stat.label}>
            <div className="eyebrow">{stat.label}</div>
            <div className="text-2xl font-semibold text-white">{stat.value}</div>
            <div className="text-sm text-slate-400">{stat.hint}</div>
          </div>
        ))}
      </section>

      {view === "overview" ? (
        <>
          <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
            <div className="space-y-4">
              <div>
                <div className="eyebrow">Research paths</div>
                <h2 className="section-title">Choose how you want to learn</h2>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {researchPaths.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Card className="space-y-4 p-5" key={item.title}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="eyebrow">{item.title}</div>
                          <h3 className="text-xl font-semibold text-white">{item.title}</h3>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-cyan-300">
                          <Icon className="h-4 w-4" />
                        </div>
                      </div>
                      <p className="text-sm leading-7 text-slate-300">{item.description}</p>
                      <Link className="inline-flex items-center text-sm font-medium text-cyan-300" to={item.to}>
                        Open {item.title.toLowerCase()}
                      </Link>
                    </Card>
                  );
                })}
              </div>
            </div>

            <Card className="space-y-4 p-5">
              <div className="flex items-center gap-3">
                <SearchCheck className="h-5 w-5 text-cyan-300" />
                <div>
                  <div className="eyebrow">Keep exploring</div>
                  <h2 className="text-2xl font-semibold text-white">More ways to browse the research</h2>
                </div>
              </div>
              <p className="text-sm leading-7 text-slate-300">
                Start from the hub first, then open one of the broader reading sections when you
                want to keep going through studies, creator material, or longer-form guides.
              </p>
              <div className="grid gap-3">
                {browseLinks.map((item) => (
                  <Link
                    className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-200 transition hover:bg-white/[0.06]"
                    key={item.href}
                    to={item.href}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </Card>
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
            <div className="panel space-y-4 p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="eyebrow">Current creator reading</div>
                  <h2 className="text-2xl font-semibold text-white">Fresh creator-backed highlights</h2>
                </div>
                <Link className="text-sm text-cyan-300" to="/research?view=creator-insights">
                  Creator insights
                </Link>
              </div>
              <div className="space-y-3">
                {freshCreatorHighlights.map((item) => {
                  if ("bodyText" in item) return <ArticleCard article={item} key={item.id} />;
                  if ("extractedText" in item) return <DocumentCard document={item} key={item.id} />;
                  return <TranscriptCard key={item.id} transcript={item} />;
                })}
              </div>
            </div>

            <div className="space-y-6">
              <section className="panel space-y-4 p-5">
                <div className="flex items-center gap-3">
                  <BrainCircuit className="h-5 w-5 text-cyan-300" />
                  <div>
                    <div className="eyebrow">AI research</div>
                    <h2 className="text-2xl font-semibold text-white">Ask better questions faster</h2>
                  </div>
                </div>
                <p className="text-sm leading-7 text-slate-300">
                  Use the assistant to compare compounds, connect reading across sources, and move
                  faster through endocrine, recovery, body-composition, and training topics.
                </p>
                <Link to="/assistant">
                  <Button variant="secondary">Open assistant</Button>
                </Link>
              </section>

              <section className="panel space-y-4 p-5">
                <div>
                  <div className="eyebrow">Creator freshness snapshot</div>
                  <h2 className="text-2xl font-semibold text-white">What is fresh vs what needs another pass</h2>
                </div>
                <p className="text-sm leading-7 text-slate-300">
                  Creator lanes now carry real refresh timing and review windows, so the public research view can show which ecosystems were refreshed recently and which ones are drifting stale.
                </p>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-2xl border border-rose-400/20 bg-rose-400/10 p-4">
                    <div className="eyebrow text-rose-100">Overdue now</div>
                    <div className="mt-1 text-2xl font-semibold text-white">{creatorFreshnessRollup.overdue}</div>
                    <div className="mt-2 text-sm text-slate-300">Creator lanes that should be refreshed first.</div>
                  </div>
                  <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-4">
                    <div className="eyebrow text-amber-100">Due soon</div>
                    <div className="mt-1 text-2xl font-semibold text-white">{creatorFreshnessRollup.dueSoon}</div>
                    <div className="mt-2 text-sm text-slate-300">Lanes nearing the end of their current review window.</div>
                  </div>
                  <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4">
                    <div className="eyebrow text-emerald-100">Healthy now</div>
                    <div className="mt-1 text-2xl font-semibold text-white">{creatorFreshnessRollup.healthy}</div>
                    <div className="mt-2 text-sm text-slate-300">
                      Creator lanes still inside cadence across {creatorFreshnessRollup.tracked} tracked sources.
                    </div>
                  </div>
                  <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-4">
                    <div className="eyebrow text-cyan-100">Thin import depth</div>
                    <div className="mt-1 text-2xl font-semibold text-white">{creatorFreshnessRollup.thinImportDepth}</div>
                    <div className="mt-2 text-sm text-slate-300">
                      Lanes where linked reading is already strong but imported transcript/article depth still needs another pass.
                    </div>
                  </div>
                </div>
                {creatorRefreshPriorityPreview.length ? (
                  <div className="grid gap-3 pt-1 md:grid-cols-3">
                    {creatorRefreshPriorityPreview.map((item) => (
                      <div className="rounded-2xl border border-white/10 bg-black/20 p-4" key={item.sourceId}>
                        <div className="text-sm font-semibold text-white">{item.sourceName}</div>
                        <div className="mt-2 text-[11px] uppercase tracking-[0.16em] text-cyan-100">{item.reason}</div>
                        <div className="mt-2 text-sm text-slate-300">
                          {item.importedRecords} imported • {item.linkedRecords} linked
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </section>

              <section className="panel space-y-4 p-5">
                <div>
                  <div className="eyebrow">Popular themes</div>
                  <h2 className="text-2xl font-semibold text-white">Featured topics</h2>
                </div>
                <div className="grid gap-4">
                  {featuredTopics.map((topic) => (
                    <TopicCard key={topic.id} topic={topic} />
                  ))}
                </div>
              </section>

              <section className="panel space-y-4 p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="eyebrow">Trending compounds</div>
                    <h2 className="text-2xl font-semibold text-white">
                      {trendingPeptideFeed.mode === "activity" ? "Moving fastest in local research" : "Popular starter compounds"}
                    </h2>
                  </div>
                  <Link className="text-sm text-cyan-300" to="/peptides">
                    Browse compounds
                  </Link>
                </div>
                <p className="text-sm leading-7 text-slate-300">
                  {trendingPeptideFeed.mode === "activity"
                    ? `Based on recent local browsing across ${trendingPeptideFeed.activePeptideCount} compounds and related research pages.`
                    : "Built from the strongest starter-compound coverage until there is enough recent local activity to rank live trends."}
                </p>
                <div className="grid gap-4">
                  {trendingPeptideFeed.items.map((item) => (
                    <PeptideCard key={item.id} peptide={item} />
                  ))}
                </div>
              </section>
            </div>
          </section>
        </>
      ) : null}

      {view === "studies" ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="eyebrow">Study-backed reading</div>
              <h2 className="text-2xl font-semibold text-white">Studies</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/articles?track=pubmed">
              Browse more studies
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {studies.map((item) => (
              <ArticleCard article={item} key={item.id} />
            ))}
          </div>
        </section>
      ) : null}

      {view === "creator-insights" ? (
        <section className="space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="eyebrow">Creator ecosystem</div>
              <h2 className="text-2xl font-semibold text-white">Creator insights</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/transcripts">
              Browse more creator reading
            </Link>
          </div>
          <div className="space-y-6">
            {creatorSourceGroups.map((group) => (
              <Card className="space-y-4 p-5" key={group.title}>
                <div className="space-y-2">
                  <div className="eyebrow">{group.title}</div>
                  <p className="text-sm leading-7 text-slate-300">{group.description}</p>
                </div>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {group.items.map(({ source, counts, importSummary, freshness, cadence }) => {
                    const hasLiveCoverage = freshness.linkedRecords > 0 || importSummary.importedRecords > 0;
                    const hasThinImportDepth =
                      hasLiveCoverage && freshness.linkedRecords >= 4 && freshness.importedRecords <= 1;
                    const coverageLabel = hasLiveCoverage ? "Live coverage" : "Expansion target";
                    const freshnessLabel = freshness.latestImportedAt
                      ? `Refreshed ${new Date(freshness.latestImportedAt).toLocaleDateString()}`
                      : freshness.latestUpdatedAt
                        ? `Updated ${new Date(freshness.latestUpdatedAt).toLocaleDateString()}`
                        : "Awaiting deeper expansion";
                    const cadenceLabel =
                      cadence.dueStatus === "overdue"
                        ? "Refresh overdue"
                        : cadence.dueStatus === "due-soon"
                          ? "Refresh due soon"
                          : cadence.dueStatus === "healthy"
                            ? "Freshness healthy"
                            : "Cadence unscheduled";
                    const cadenceClassName =
                      cadence.dueStatus === "overdue"
                        ? "border-rose-400/20 bg-rose-400/10 text-rose-100"
                        : cadence.dueStatus === "due-soon"
                          ? "border-amber-400/20 bg-amber-400/10 text-amber-100"
                          : cadence.dueStatus === "healthy"
                            ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-100"
                            : "border-white/10 bg-white/[0.05] text-slate-300";
                    return (
                      <div
                        className="rounded-3xl border border-white/10 bg-white/[0.03] p-4"
                        key={source.id}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="eyebrow">{coverageLabel}</div>
                            <h3 className="text-lg font-semibold text-white">{source.name}</h3>
                          </div>
                          <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-slate-300">
                            {source.type.replace(/-/g, " ")}
                          </span>
                        </div>
                        <p className="mt-3 text-sm leading-7 text-slate-300">{source.shortDescription}</p>
                        <div className="mt-3 text-xs uppercase tracking-[0.16em] text-slate-500">
                          {freshnessLabel}
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <span
                            className={`rounded-full border px-3 py-1 text-[11px] uppercase tracking-[0.16em] ${cadenceClassName}`}
                          >
                            {cadenceLabel}
                          </span>
                          {hasThinImportDepth ? (
                            <span className="rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-amber-100">
                              Import depth still thin
                            </span>
                          ) : null}
                          <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300">
                            Next review {formatShortDate(cadence.nextReviewAt)}
                          </span>
                        </div>
                        <div className="mt-4 flex flex-wrap gap-2">
                          {source.tags.slice(0, 4).map((tag) => (
                            <span
                              className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
                              key={tag}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                        <div className="mt-4 text-sm text-slate-400">
                          {hasLiveCoverage
                            ? `${freshness.importedRecords} imported records • ${freshness.linkedRecords} linked records • ${importSummary.citationChunks} citations • ${counts.compounds} linked compounds`
                            : "Tracked for public research expansion as the site grows its creator and catalog coverage."}
                        </div>
                        {hasThinImportDepth ? (
                          <div className="mt-2 text-sm text-amber-100/90">
                            Linked reading is already strong here, but imported transcript/article depth still needs another pass.
                          </div>
                        ) : null}
                        <div className="mt-4 flex flex-wrap gap-3">
                          <Link className="text-sm font-medium text-cyan-300" to="/assistant">
                            Ask assistant
                          </Link>
                          {source.baseUrl ? (
                            <a
                              className="text-sm text-slate-300"
                              href={source.baseUrl}
                              rel="noreferrer"
                              target="_blank"
                            >
                              Visit source
                            </a>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>
          <div className="grid gap-6 xl:grid-cols-2">
            <div className="space-y-4">
              <div className="eyebrow">Articles and explainers</div>
              <div className="grid gap-4">
                {creatorArticles.map((item) => (
                  <ArticleCard article={item} key={item.id} />
                ))}
              </div>
            </div>
            <div className="space-y-4">
              <div className="eyebrow">Transcripts and interviews</div>
              <div className="grid gap-4">
                {creatorTranscripts.map((item) => (
                  <TranscriptCard key={item.id} transcript={item} />
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {view === "guides" ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="eyebrow">Long-form reading</div>
              <h2 className="text-2xl font-semibold text-white">Guides</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/documents">
              Browse more guides
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {guides.map((item) => (
              <DocumentCard document={item} key={item.id} />
            ))}
          </div>
        </section>
      ) : null}

      {view === "ai-research" ? (
        <section className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
          <Card className="space-y-4 p-5">
            <div className="flex items-center gap-3">
              <BrainCircuit className="h-5 w-5 text-cyan-300" />
              <div>
                <div className="eyebrow">AI-assisted research</div>
                <h2 className="text-2xl font-semibold text-white">Use the assistant as your first pass</h2>
              </div>
            </div>
            <div className="space-y-3 text-sm leading-7 text-slate-300">
              <p>Start with the assistant when you want faster direction through studies, creator material, guides, and compound pages.</p>
              <p>It works best when you need comparison, synthesis, or help narrowing down what to read next.</p>
            </div>
            <Link to="/assistant">
              <Button variant="secondary">Open assistant</Button>
            </Link>
          </Card>

          <Card className="space-y-4 p-5">
            <div>
              <div className="eyebrow">Prompt ideas</div>
              <h3 className="text-xl font-semibold text-white">Suggested starting questions</h3>
            </div>
            <div className="space-y-3">
              {[
                "Compare BPC-157 and TB-500 for soft-tissue recovery research.",
                "Show me the strongest peptide-related reading for growth hormone support.",
                "What does the current research mix say about semaglutide versus tirzepatide?",
                "Give me the main creator and literature angles on enclomiphene and HCG.",
              ].map((prompt) => (
                <div
                  className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-200"
                  key={prompt}
                >
                  {prompt}
                </div>
              ))}
            </div>
          </Card>
        </section>
      ) : null}
    </div>
  );
}
