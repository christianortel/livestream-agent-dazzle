import {
  ArrowRight,
  BookOpenText,
  BrainCircuit,
  ExternalLink,
  FileStack,
  Mic2,
  Sparkles,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TopicCard } from "@/components/cards";
import { useVaultData } from "@/hooks/use-vault-data";
import {
  getCreatorRefreshCadenceSummary,
  getLinkedContentCounts,
  getSourceFreshnessSummary,
  getSourceImportSummary,
  isPublicCreatorSourceId,
} from "@/lib/catalog";
import type { Article, Document, Transcript } from "@/types/models";

type ResearchView = "overview" | "studies" | "creator-insights" | "guides" | "ai-research";

type ReaderItem = {
  id: string;
  kind: "Study" | "Guide" | "Article" | "Transcript";
  title: string;
  summary: string;
  previewText: string;
  sourceLabel: string;
  publishedLabel?: string;
  detailHref: string;
  originalSourceUrl?: string;
  sourceListingUrl?: string;
  localFileUrl?: string;
  chips: string[];
};

const viewConfig: Array<{
  id: ResearchView;
  label: string;
  icon: typeof BookOpenText;
  description: string;
}> = [
  {
    id: "overview",
    label: "Overview",
    icon: Sparkles,
    description:
      "Start with the strongest reading paths, then open studies, creator material, or guides without leaving the hub.",
  },
  {
    id: "studies",
    label: "Studies",
    icon: BookOpenText,
    description:
      "Read study-backed literature directly from the hub before opening the full article detail page.",
  },
  {
    id: "creator-insights",
    label: "Creator insights",
    icon: Mic2,
    description:
      "Read creator transcripts and explainers directly from the hub with quick source actions.",
  },
  {
    id: "guides",
    label: "Guides",
    icon: FileStack,
    description:
      "Preview longer-form documents and extracted text directly from the hub before opening the source file.",
  },
  {
    id: "ai-research",
    label: "AI research",
    icon: BrainCircuit,
    description:
      "Use the assistant when you want synthesis first and then the underlying reading after that.",
  },
];

function formatShortDate(value?: string) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString();
}

function toFileUrl(localPath: string) {
  if (/^file:\/\//i.test(localPath)) return localPath;
  const normalized = localPath.replace(/\\/g, "/");
  if (/^[A-Za-z]:\//.test(normalized)) return `file:///${encodeURI(normalized)}`;
  if (normalized.startsWith("/")) return `file://${encodeURI(normalized)}`;
  return `file:///${encodeURI(normalized)}`;
}

function clipPreview(value: string, limit = 2200) {
  const normalized = value.trim().replace(/\n{3,}/g, "\n\n");
  if (normalized.length <= limit) return normalized;
  return `${normalized.slice(0, limit).trimEnd()}...`;
}

function InlineReadingWorkspace({
  eyebrow,
  title,
  description,
  items,
  selectedId,
  onSelect,
}: {
  eyebrow: string;
  title: string;
  description: string;
  items: ReaderItem[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const activeItem = items.find((item) => item.id === selectedId) ?? items[0];

  if (!activeItem) return null;

  return (
    <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
      <Card className="space-y-5 p-6">
        <div className="space-y-3">
          <div className="eyebrow">{eyebrow}</div>
          <h2 className="section-title">{title}</h2>
          <p className="max-w-3xl text-sm leading-7 text-slate-300">{description}</p>
        </div>

        <div className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-cyan-100">
                  {activeItem.kind}
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300">
                  {activeItem.sourceLabel}
                </span>
                {activeItem.publishedLabel ? (
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300">
                    {activeItem.publishedLabel}
                  </span>
                ) : null}
              </div>
              <h3 className="text-2xl font-semibold text-white">{activeItem.title}</h3>
              <p className="max-w-3xl text-sm leading-7 text-slate-300">{activeItem.summary}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to={activeItem.detailHref}>
                <Button variant="secondary">Open full entry</Button>
              </Link>
              {activeItem.originalSourceUrl ? (
                <a
                  className="inline-flex h-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-sm text-slate-100 transition hover:bg-white/[0.08]"
                  href={activeItem.originalSourceUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Original source
                </a>
              ) : null}
              {activeItem.sourceListingUrl &&
              activeItem.sourceListingUrl !== activeItem.originalSourceUrl ? (
                <a
                  className="inline-flex h-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-sm text-slate-100 transition hover:bg-white/[0.08]"
                  href={activeItem.sourceListingUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  Source listing
                </a>
              ) : null}
              {activeItem.localFileUrl ? (
                <a
                  className="inline-flex h-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-sm text-slate-100 transition hover:bg-white/[0.08]"
                  href={activeItem.localFileUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  Open file
                </a>
              ) : null}
              <Link to="/assistant">
                <Button variant="ghost">Ask assistant</Button>
              </Link>
            </div>
          </div>

          {activeItem.chips.length ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {activeItem.chips.map((chip) => (
                <span
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
                  key={chip}
                >
                  {chip}
                </span>
              ))}
            </div>
          ) : null}

          <div className="mt-5 rounded-[1.35rem] border border-white/10 bg-slate-950/45 p-5">
            <div className="eyebrow">Preview</div>
            <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-200">
              {activeItem.previewText}
            </div>
          </div>
        </div>
      </Card>

      <Card className="space-y-4 p-5">
        <div>
          <div className="eyebrow">Reading queue</div>
          <h3 className="mt-2 text-xl font-semibold text-white">Choose what to read next</h3>
        </div>
        <div className="space-y-3">
          {items.map((item) => {
            const isActive = item.id === activeItem.id;
            return (
              <button
                className={`w-full rounded-[1.35rem] border px-4 py-4 text-left transition ${
                  isActive
                    ? "border-cyan-400/30 bg-cyan-400/10"
                    : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                }`}
                key={item.id}
                onClick={() => onSelect(item.id)}
                type="button"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-white/10 bg-black/20 px-2.5 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300">
                    {item.kind}
                  </span>
                  <span className="text-[11px] uppercase tracking-[0.16em] text-slate-500">
                    {item.sourceLabel}
                  </span>
                </div>
                <div className="mt-3 text-sm font-semibold text-white">{item.title}</div>
                <div className="mt-2 text-sm leading-6 text-slate-400">
                  {item.summary}
                </div>
              </button>
            );
          })}
        </div>
      </Card>
    </section>
  );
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
  const sourceMap = useMemo(
    () => new Map(data.sources.map((source) => [source.id, source])),
    [data.sources],
  );

  const studies = useMemo(
    () => data.articles.filter((item) => item.sourceId === "src-pubmed").slice(0, 8),
    [data.articles],
  );

  const creatorArticles = useMemo(
    () =>
      data.articles
        .filter((item) => isPublicCreatorSourceId(item.sourceId))
        .sort((left, right) =>
          (right.publishedAt ?? right.updatedAt).localeCompare(left.publishedAt ?? left.updatedAt),
        )
        .slice(0, 5),
    [data.articles],
  );

  const creatorTranscripts = useMemo(
    () =>
      data.transcripts
        .filter((item) => isPublicCreatorSourceId(item.sourceId))
        .sort((left, right) =>
          (right.publishedAt ?? right.updatedAt).localeCompare(left.publishedAt ?? left.updatedAt),
        )
        .slice(0, 5),
    [data.transcripts],
  );

  const guides = useMemo(() => data.documents.slice(0, 8), [data.documents]);
  const featuredTopics = data.topics.filter((item) => item.featured).slice(0, 4);

  const studyReaderItems = useMemo<ReaderItem[]>(
    () =>
      studies.map((item) => ({
        id: item.id,
        kind: "Study",
        title: item.title,
        summary: item.summary,
        previewText: clipPreview(item.excerpt || item.bodyText, 2400),
        sourceLabel: item.sourceSite,
        publishedLabel: formatShortDate(item.publishedAt),
        detailHref: `/articles/${item.slug}`,
        originalSourceUrl: item.importMeta?.detailUrl ?? item.url,
        sourceListingUrl: item.importMeta?.listUrl ?? sourceMap.get(item.sourceId)?.baseUrl,
        chips: [
          ...(item.importMeta?.attributes?.PMID ? [`PMID ${item.importMeta.attributes.PMID}`] : []),
          ...(item.importMeta?.attributes?.DOI ? ["DOI linked"] : []),
          ...item.tags.slice(0, 3),
        ].slice(0, 4),
      })),
    [sourceMap, studies],
  );

  const guideReaderItems = useMemo<ReaderItem[]>(
    () =>
      guides.map((item) => ({
        id: item.id,
        kind: "Guide",
        title: item.title,
        summary: item.summary,
        previewText: clipPreview(item.extractedText, 2600),
        sourceLabel: item.fileName,
        publishedLabel: item.pageCount ? `${item.pageCount} pages` : undefined,
        detailHref: `/documents/${item.slug}`,
        originalSourceUrl: item.importMeta?.detailUrl,
        sourceListingUrl: item.importMeta?.listUrl ?? sourceMap.get(item.sourceId)?.baseUrl,
        localFileUrl: item.localPath ? toFileUrl(item.localPath) : undefined,
        chips: [
          ...(item.importMeta?.packLabel ? [item.importMeta.packLabel] : []),
          ...item.tags.slice(0, 3),
        ].slice(0, 4),
      })),
    [guides, sourceMap],
  );

  const creatorReaderItems = useMemo<ReaderItem[]>(() => {
    const articleItems = creatorArticles.map((item) => ({
      id: `article-${item.id}`,
      kind: "Article" as const,
      title: item.title,
      summary: item.summary,
      previewText: clipPreview(item.excerpt || item.bodyText, 2200),
      sourceLabel: sourceMap.get(item.sourceId)?.name ?? item.sourceSite,
      publishedLabel: formatShortDate(item.publishedAt),
      detailHref: `/articles/${item.slug}`,
      originalSourceUrl: item.importMeta?.detailUrl ?? item.url,
      sourceListingUrl: item.importMeta?.listUrl ?? sourceMap.get(item.sourceId)?.baseUrl,
      chips: item.tags.slice(0, 4),
    }));

    const transcriptItems = creatorTranscripts.map((item) => ({
      id: `transcript-${item.id}`,
      kind: "Transcript" as const,
      title: item.title,
      summary: item.summary,
      previewText: clipPreview(item.transcriptText, 2200),
      sourceLabel: item.channelName,
      publishedLabel: formatShortDate(item.publishedAt),
      detailHref: `/transcripts/${item.slug}`,
      originalSourceUrl: item.importMeta?.detailUrl ?? item.sourceUrl,
      sourceListingUrl: item.importMeta?.listUrl ?? sourceMap.get(item.sourceId)?.baseUrl,
      chips: item.tags.slice(0, 4),
    }));

    return [...articleItems, ...transcriptItems].sort((left, right) =>
      (right.publishedLabel ?? "").localeCompare(left.publishedLabel ?? ""),
    );
  }, [creatorArticles, creatorTranscripts, sourceMap]);

  const overviewReaderItems = useMemo<ReaderItem[]>(
    () => [
      ...studyReaderItems.slice(0, 2),
      ...guideReaderItems.slice(0, 2),
      ...creatorReaderItems.slice(0, 2),
    ],
    [creatorReaderItems, guideReaderItems, studyReaderItems],
  );

  const [selectedOverviewId, setSelectedOverviewId] = useState("");
  const [selectedStudyId, setSelectedStudyId] = useState("");
  const [selectedGuideId, setSelectedGuideId] = useState("");
  const [selectedCreatorId, setSelectedCreatorId] = useState("");

  const activeOverviewId =
    overviewReaderItems.find((item) => item.id === selectedOverviewId)?.id ??
    overviewReaderItems[0]?.id ??
    "";
  const activeStudyId =
    studyReaderItems.find((item) => item.id === selectedStudyId)?.id ??
    studyReaderItems[0]?.id ??
    "";
  const activeGuideId =
    guideReaderItems.find((item) => item.id === selectedGuideId)?.id ??
    guideReaderItems[0]?.id ??
    "";
  const activeCreatorId =
    creatorReaderItems.find((item) => item.id === selectedCreatorId)?.id ??
    creatorReaderItems[0]?.id ??
    "";

  const creatorSourceGroups = useMemo(() => {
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
          return { source, counts, importSummary, freshness, cadence };
        })
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
        .sort((left, right) => right.cadence.queueScore - left.cadence.queueScore),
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
    ];
  }, [data, sourceMap]);

  const researchTileClassName =
    "group relative overflow-hidden rounded-[1.35rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.045),rgba(255,255,255,0.02))] shadow-[0_18px_45px_rgba(2,8,20,0.24)] transition duration-300 hover:-translate-y-1 hover:border-cyan-400/20 hover:bg-white/[0.07]";

  return (
    <div className="space-y-8 overflow-x-hidden">
      <section className="panel relative z-10 isolate -mx-4 rounded-none border-x-0 border-t-0 space-y-5 overflow-hidden p-5 shadow-none sm:mx-0 sm:rounded-3xl sm:border sm:p-6 sm:shadow-panel">
        <div className="eyebrow">Research hub</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-5xl space-y-3">
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">Research</h1>
            <p className="text-sm leading-7 text-slate-300">
              Explore studies, creator insights, guides, and AI-assisted research tied to peptides,
              PEDs, bloodwork, recovery, training, and broader performance topics. This hub is now
              built to let you start reading directly instead of only bouncing between index cards.
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-3 sm:w-auto">
            <Link to="/assistant">
              <Button variant="secondary">Ask assistant</Button>
            </Link>
            <Link to={view === "studies" ? "/articles?track=pubmed" : view === "guides" ? "/documents" : view === "creator-insights" ? "/transcripts" : "/research"}>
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

      {view === "overview" ? (
        <>
          <section className="grid gap-4 xl:grid-cols-3">
            {[
              {
                title: "Studies",
                description: "Start with literature when you want the evidence base first.",
                to: "/research?view=studies",
                icon: BookOpenText,
              },
              {
                title: "Creator insights",
                description: "Start with practical interpretation when you want applied discussion and long-form commentary.",
                to: "/research?view=creator-insights",
                icon: Mic2,
              },
              {
                title: "Guides",
                description: "Start with structured documents when you want protocols, explainers, and longer reference material.",
                to: "/research?view=guides",
                icon: FileStack,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card className={`${researchTileClassName} space-y-4 p-5`} key={item.title}>
                  <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
                  <div className="absolute right-[-20%] top-[-18%] hidden h-32 w-32 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15 sm:block" />
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="eyebrow">{item.title}</div>
                      <h3 className="text-xl font-semibold text-white">{item.title}</h3>
                    </div>
                    <div className="rounded-[1.15rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.03))] p-3 text-cyan-300 transition group-hover:border-cyan-400/25 group-hover:bg-cyan-400/10">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="text-sm leading-7 text-slate-300">{item.description}</p>
                  <Link className="inline-flex items-center text-sm font-medium text-cyan-300" to={item.to}>
                    Open {item.title.toLowerCase()}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Card>
              );
            })}
          </section>

          <InlineReadingWorkspace
            description="Read a study, guide, or creator-backed item directly from the hub, then jump into the full entry or original source only when you need more depth."
            eyebrow="Read directly from the hub"
            items={overviewReaderItems}
            onSelect={setSelectedOverviewId}
            selectedId={activeOverviewId}
            title="Start reading before you leave the page"
          />

          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="eyebrow">Popular themes</div>
                <h2 className="section-title">Featured topics</h2>
              </div>
              <Link className="text-sm text-cyan-300" to="/topics">
                Browse topics
              </Link>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {featuredTopics.map((topic) => (
                <TopicCard key={topic.id} topic={topic} />
              ))}
            </div>
          </section>
        </>
      ) : null}

      {view === "studies" ? (
        <InlineReadingWorkspace
          description="This view lets you read study-backed material directly in the hub, then open the full article page, PMID, DOI, or source when needed."
          eyebrow="Study-backed reading"
          items={studyReaderItems}
          onSelect={setSelectedStudyId}
          selectedId={activeStudyId}
          title="Studies"
        />
      ) : null}

      {view === "creator-insights" ? (
        <div className="space-y-6">
          <InlineReadingWorkspace
            description="Read creator articles and transcript excerpts directly from the hub, then open the full detail page or source only when you want the full context."
            eyebrow="Creator ecosystem"
            items={creatorReaderItems}
            onSelect={setSelectedCreatorId}
            selectedId={activeCreatorId}
            title="Creator insights"
          />

          <section className="space-y-6">
            {creatorSourceGroups.map((group) => (
              <Card className="space-y-4 p-5" key={group.title}>
                <div className="space-y-2">
                  <div className="eyebrow">{group.title}</div>
                  <p className="text-sm leading-7 text-slate-300">{group.description}</p>
                </div>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {group.items.map(({ source, counts, importSummary, freshness, cadence }) => (
                    <div
                      className="rounded-3xl border border-white/10 bg-white/[0.03] p-4"
                      key={source.id}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="eyebrow">Source lane</div>
                          <h3 className="text-lg font-semibold text-white">{source.name}</h3>
                        </div>
                        <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-slate-300">
                          {source.type.replace(/-/g, " ")}
                        </span>
                      </div>
                      <p className="mt-3 text-sm leading-7 text-slate-300">{source.shortDescription}</p>
                      <div className="mt-4 grid gap-2 text-sm text-slate-400">
                        <div>{freshness.importedRecords} imported records</div>
                        <div>{freshness.linkedRecords} linked records</div>
                        <div>{importSummary.citationChunks} citation chunks</div>
                        <div>Next review {formatShortDate(cadence.nextReviewAt) || "TBD"}</div>
                        <div>{counts.compounds} linked compounds</div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {source.tags.slice(0, 3).map((tag) => (
                          <span
                            className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
                            key={tag}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </section>
        </div>
      ) : null}

      {view === "guides" ? (
        <InlineReadingWorkspace
          description="Read extracted guide text and document previews directly in the hub, then jump into the full document page or local/original file when you need the complete reference."
          eyebrow="Long-form reading"
          items={guideReaderItems}
          onSelect={setSelectedGuideId}
          selectedId={activeGuideId}
          title="Guides"
        />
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
              <p>
                Start with the assistant when you want faster direction through studies, creator
                material, guides, and compound pages.
              </p>
              <p>
                It works best when you need comparison, synthesis, or help narrowing down what to
                read next.
              </p>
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
