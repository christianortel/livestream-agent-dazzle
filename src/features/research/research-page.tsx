import {
  BookOpenText,
  BrainCircuit,
  ExternalLink,
  FileStack,
  Mic2,
  Sparkles,
} from "lucide-react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useVaultData } from "@/hooks/use-vault-data";
import { isPublicCreatorSourceId } from "@/lib/catalog";
import {
  sortDocumentsForReadingGuidance,
  sortLiteratureArticles,
  sortPracticalArticles,
  sortTranscripts,
} from "@/lib/reading";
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

const sectionConfig: Array<{
  id: ResearchView;
  label: string;
  icon: typeof BookOpenText;
  description: string;
  sectionId: string;
  browseHref?: string;
  browseLabel?: string;
}> = [
  {
    id: "overview",
    label: "Overview",
    icon: Sparkles,
    description:
      "Start with the strongest reading paths, then open studies, creator material, or guides without leaving the hub.",
    sectionId: "overview-reading",
  },
  {
    id: "studies",
    label: "Studies",
    icon: BookOpenText,
    description:
      "Read study-backed literature directly from the hub before opening the full article detail page.",
    sectionId: "studies-reading",
    browseHref: "/articles?track=pubmed",
    browseLabel: "Open full studies catalog",
  },
  {
    id: "creator-insights",
    label: "Creator insights",
    icon: Mic2,
    description:
      "Read creator transcripts and explainers directly from the hub with quick source actions.",
    sectionId: "creator-reading",
    browseHref: "/transcripts",
    browseLabel: "Open transcript catalog",
  },
  {
    id: "guides",
    label: "Guides",
    icon: FileStack,
    description:
      "Preview longer-form documents and extracted text directly from the hub before opening the source file.",
    sectionId: "guides-reading",
    browseHref: "/documents",
    browseLabel: "Open document catalog",
  },
  {
    id: "ai-research",
    label: "AI research",
    icon: BrainCircuit,
    description:
      "Use the assistant when you want synthesis first and then the underlying reading after that.",
    sectionId: "ai-research",
    browseHref: "/assistant",
    browseLabel: "Open assistant",
  },
];

const sectionIdByView: Record<string, string> = {
  overview: "overview-reading",
  studies: "studies-reading",
  literature: "studies-reading",
  "creator-insights": "creator-reading",
  articles: "creator-reading",
  transcripts: "creator-reading",
  guides: "guides-reading",
  documents: "guides-reading",
  "ai-research": "ai-research",
  assistant: "ai-research",
};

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
  sectionId,
  eyebrow,
  title,
  description,
  items,
  selectedId,
  onSelect,
  browseHref,
  browseLabel,
}: {
  sectionId: string;
  eyebrow: string;
  title: string;
  description: string;
  items: ReaderItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  browseHref?: string;
  browseLabel?: string;
}) {
  const activeItem = items.find((item) => item.id === selectedId) ?? items[0];

  if (!activeItem) return null;

  return (
    <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]" id={sectionId}>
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
              {browseHref && browseLabel ? (
                <Link to={browseHref}>
                  <Button variant="ghost">{browseLabel}</Button>
                </Link>
              ) : null}
              {activeItem.originalSourceUrl ? (
                <a
                  className="inline-flex h-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-sm text-slate-100 transition hover:bg-white/[0.08]"
                  href={activeItem.originalSourceUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Open original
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
                  Open listing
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
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const requestedView = params.get("view") ?? "overview";
  const requestedHash = location.hash.replace(/^#/, "");
  const activeSectionId = requestedHash || sectionIdByView[requestedView] || "overview-reading";
  const sourceMap = useMemo(
    () => new Map(data.sources.map((source) => [source.id, source])),
    [data.sources],
  );
  useEffect(() => {
    const targetId = requestedHash || sectionIdByView[requestedView];
    if (!targetId) return;
    const target = document.getElementById(targetId);
    if (!target) return;
    window.requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [requestedHash, requestedView]);

  function jumpToResearchSection(view: ResearchView) {
    const targetId = sectionIdByView[view];
    if (!targetId) return;
    navigate(
      {
        pathname: "/research",
        search: `?view=${view}`,
        hash: `#${targetId}`,
      },
      { replace: false },
    );
    const target = document.getElementById(targetId);
    if (target) {
      window.requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }
  const articleCitationCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const citation of data.sourceCitations) {
      if (citation.entityType !== "article") continue;
      counts.set(citation.entityId, (counts.get(citation.entityId) ?? 0) + 1);
    }
    return counts;
  }, [data.sourceCitations]);
  const documentCitationCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const citation of data.sourceCitations) {
      if (citation.entityType !== "document") continue;
      counts.set(citation.entityId, (counts.get(citation.entityId) ?? 0) + 1);
    }
    return counts;
  }, [data.sourceCitations]);
  const transcriptCitationCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const citation of data.sourceCitations) {
      if (citation.entityType !== "transcript") continue;
      counts.set(citation.entityId, (counts.get(citation.entityId) ?? 0) + 1);
    }
    return counts;
  }, [data.sourceCitations]);

  const studies = useMemo(
    () =>
      sortLiteratureArticles(
        data.articles.filter((item) => item.sourceId === "src-pubmed"),
        data.sources,
        articleCitationCounts,
      ).slice(0, 8),
    [articleCitationCounts, data.articles, data.sources],
  );

  const creatorArticles = useMemo(
    () =>
      sortPracticalArticles(
        data.articles.filter((item) => isPublicCreatorSourceId(item.sourceId)),
        data.sources,
        articleCitationCounts,
      ).slice(0, 5),
    [articleCitationCounts, data.articles, data.sources],
  );

  const creatorTranscripts = useMemo(
    () =>
      sortTranscripts(
        data.transcripts.filter((item) => isPublicCreatorSourceId(item.sourceId)),
        data.sources,
        transcriptCitationCounts,
      ).slice(0, 5),
    [data.sources, data.transcripts, transcriptCitationCounts],
  );

  const guides = useMemo(
    () => sortDocumentsForReadingGuidance(data.documents, data.sources, documentCitationCounts).slice(0, 8),
    [data.documents, data.sources, documentCitationCounts],
  );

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

  return (
    <div className="space-y-8 overflow-x-hidden">
      <section className="panel relative z-10 isolate -mx-4 rounded-none border-x-0 border-t-0 space-y-5 overflow-hidden p-5 shadow-none sm:mx-0 sm:rounded-3xl sm:border sm:p-6 sm:shadow-panel">
        <div className="eyebrow">Research hub</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-5xl space-y-3">
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">Research</h1>
            <p className="text-sm leading-7 text-slate-300">
              Start on one page, move through the strongest reading in a clear order, and only leave
              the hub when you want the full article, transcript, or document catalog.
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-3 sm:w-auto">
            <Link to="/articles?track=pubmed">
              <Button variant="secondary">Open studies catalog</Button>
            </Link>
            <Link to="/assistant">
              <Button variant="ghost">Ask assistant</Button>
            </Link>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            {
              step: "1",
              title: "Start with the overview lane",
              body: "Open one high-signal read first instead of bouncing between catalogs.",
            },
            {
              step: "2",
              title: "Check study-backed reading",
              body: "Use the literature lane when you want the direct research backbone first.",
            },
            {
              step: "3",
              title: "Add creator context",
              body: "Use creator insights after the core study frame, not before it.",
            },
            {
              step: "4",
              title: "Use guides and AI last",
              body: "Guides and the assistant help synthesize once the main reading path is clear.",
            },
          ].map((item) => (
            <Card className="space-y-2 p-4" key={item.step}>
              <div className="eyebrow">Step {item.step}</div>
              <div className="text-lg font-semibold text-white">{item.title}</div>
              <p className="text-sm leading-6 text-slate-300">{item.body}</p>
            </Card>
          ))}
        </div>
        <div className="space-y-3">
          <div className="text-sm text-slate-300">
            Jump straight to the lane you want: overview first, then studies, creator insights, guides, and AI synthesis.
          </div>
          <div className="flex flex-wrap gap-2">
          {sectionConfig.map((item) => {
            const Icon = item.icon;
            const isActive = item.sectionId === activeSectionId;
            return (
              <button
                className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm transition ${
                  isActive
                    ? "border-cyan-300/40 bg-cyan-400/10 text-cyan-50"
                    : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.06] hover:text-white"
                }`}
                type="button"
                key={item.id}
                onClick={() => jumpToResearchSection(item.id)}
                aria-pressed={isActive}
                title={item.description}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
        </div>
      </section>

      <InlineReadingWorkspace
        description="Read a study, guide, or creator-backed item directly from the hub, then move into the deeper sections below only when you need more."
        eyebrow="Overview flow"
        items={overviewReaderItems}
        onSelect={setSelectedOverviewId}
        sectionId="overview-reading"
        selectedId={activeOverviewId}
        title="Start here before you leave the page"
      />

      <InlineReadingWorkspace
        browseHref="/articles?track=pubmed"
        browseLabel="Open full studies catalog"
        description="Read study-backed material directly in the hub, then open the article page or source only when needed."
        eyebrow="Study-backed reading"
        items={studyReaderItems}
        onSelect={setSelectedStudyId}
        sectionId="studies-reading"
        selectedId={activeStudyId}
        title="Studies"
      />

      <InlineReadingWorkspace
        browseHref="/transcripts"
        browseLabel="Open transcript catalog"
        description="Read creator articles and transcript excerpts directly from the hub, then open the full detail page or source when you want more context."
        eyebrow="Creator ecosystem"
        items={creatorReaderItems}
        onSelect={setSelectedCreatorId}
        sectionId="creator-reading"
        selectedId={activeCreatorId}
        title="Creator insights"
      />

      <InlineReadingWorkspace
        browseHref="/documents"
        browseLabel="Open document catalog"
        description="Read extracted guide text and document previews directly in the hub, then jump into the full document page or file when needed."
        eyebrow="Long-form reading"
        items={guideReaderItems}
        onSelect={setSelectedGuideId}
        sectionId="guides-reading"
        selectedId={activeGuideId}
        title="Guides"
      />

      <section className="grid gap-6 xl:grid-cols-[1fr_0.9fr]" id="ai-research">
        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-3">
            <BrainCircuit className="h-5 w-5 text-cyan-300" />
            <div>
              <div className="eyebrow">AI-assisted research</div>
              <h2 className="text-2xl font-semibold text-white">Use the assistant after the main reading path is clear</h2>
            </div>
          </div>
          <div className="space-y-3 text-sm leading-7 text-slate-300">
            <p>Use the assistant when you want comparison, synthesis, or help narrowing down what to read next.</p>
            <p>The public flow should stay simple: overview first, study-backed reading second, creator context third, then guides and assistant synthesis.</p>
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
    </div>
  );
}
