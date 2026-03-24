import {
  BookOpenText,
  FileStack,
  Files,
  Layers3,
  Mic2,
  SatelliteDish,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useMemo } from "react";
import {
  ArticleCard,
  DocumentCard,
  SourceCard,
  TranscriptCard,
} from "@/components/cards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useVaultData } from "@/hooks/use-vault-data";
import {
  getImportedPackSummaries,
  getLinkedContentCounts,
  getPackThemeSummary,
  getSourceImportSummary,
} from "@/lib/catalog";

type ResearchView =
  | "overview"
  | "literature"
  | "articles"
  | "transcripts"
  | "documents"
  | "collections"
  | "sources";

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
    icon: Layers3,
    description: "Unified front door across the imported research corpus.",
    deepLink: "/research",
  },
  {
    id: "literature",
    label: "Literature",
    icon: BookOpenText,
    description: "PubMed-oriented evidence and study-backed article records.",
    deepLink: "/articles?track=pubmed",
  },
  {
    id: "articles",
    label: "Articles",
    icon: Files,
    description: "Imported long-form article material across sources.",
    deepLink: "/articles",
  },
  {
    id: "transcripts",
    label: "Transcripts",
    icon: Mic2,
    description: "Timestamp-aware transcript evidence and listening material.",
    deepLink: "/transcripts",
  },
  {
    id: "documents",
    label: "Documents",
    icon: FileStack,
    description: "Imported PDFs and extracted document records.",
    deepLink: "/documents",
  },
  {
    id: "collections",
    label: "Collections",
    icon: Layers3,
    description: "Curated themed packs for focused research workflows.",
    deepLink: "/packs",
  },
  {
    id: "sources",
    label: "Sources",
    icon: SatelliteDish,
    description: "Advanced provenance registry and source-origin inspection.",
    deepLink: "/sources",
  },
];

function PackListCard({
  id,
  label,
  recordCount,
  citationCount,
  tags,
}: {
  id: string;
  label: string;
  recordCount: number;
  citationCount: number;
  tags: string[];
}) {
  return (
    <Link
      className="block rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4 transition hover:bg-white/[0.06]"
      to={`/packs/${id}`}
    >
      <div className="text-base font-semibold text-white">{label}</div>
      <div className="mt-2 flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.18em] text-slate-400">
        <div className="rounded-full border border-white/10 px-2 py-1">{recordCount} records</div>
        <div className="rounded-full border border-white/10 px-2 py-1">{citationCount} citations</div>
      </div>
      {tags.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {tags.slice(0, 4).map((tag) => (
            <Badge key={tag} variant="muted">
              {tag}
            </Badge>
          ))}
        </div>
      ) : null}
    </Link>
  );
}

export function ResearchPage() {
  const data = useVaultData();
  const [params, setParams] = useSearchParams();
  const view = (params.get("view") as ResearchView) || "overview";

  const importedPacks = useMemo(() => getImportedPackSummaries(data), [data]);
  const packThemes = useMemo(() => getPackThemeSummary(data).slice(0, 8), [data]);
  const sourceImportSummaries = useMemo(
    () => new Map(data.sources.map((item) => [item.id, getSourceImportSummary(data, item.id)])),
    [data],
  );

  const recentResearch = useMemo(
    () =>
      [...data.articles, ...data.documents, ...data.transcripts]
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
        .slice(0, 6),
    [data.articles, data.documents, data.transcripts],
  );

  const literatureArticles = useMemo(
    () => data.articles.filter((item) => item.sourceId === "src-pubmed").slice(0, 9),
    [data.articles],
  );
  const featuredArticles = useMemo(() => data.articles.slice(0, 9), [data.articles]);
  const featuredTranscripts = useMemo(() => data.transcripts.slice(0, 9), [data.transcripts]);
  const featuredDocuments = useMemo(() => data.documents.slice(0, 9), [data.documents]);
  const featuredSources = useMemo(() => data.sources.slice(0, 9), [data.sources]);
  const featuredPacks = useMemo(() => importedPacks.slice(0, 9), [importedPacks]);

  const stats = {
    articles: data.articles.length,
    transcripts: data.transcripts.length,
    documents: data.documents.length,
    citations: data.sourceCitations.length,
    packs: importedPacks.length,
    sources: data.sources.length,
  };

  const currentView = viewConfig.find((item) => item.id === view) ?? viewConfig[0];

  return (
    <div className="space-y-8">
      <section className="panel space-y-5 p-6">
        <div className="eyebrow">Unified research workspace</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <h1 className="text-4xl font-semibold text-white">Research</h1>
            <p className="max-w-4xl text-sm leading-7 text-slate-300">
              This is the consolidated front door for the imported corpus. The system still stores
              articles, documents, transcripts, sources, and curated packs as distinct internal
              types, but the user-facing goal here is one connected research workflow.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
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
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="text-sm font-medium text-white">{currentView.label}</div>
          <div className="mt-2 text-sm leading-7 text-slate-300">{currentView.description}</div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
          <div className="eyebrow">Power-user workbenches</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {viewConfig
              .filter((item) => item.id !== "overview")
              .map((item) => (
                <Link
                  className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-xs uppercase tracking-[0.18em] text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
                  key={item.id}
                  to={item.deepLink}
                >
                  {item.label}
                </Link>
              ))}
          </div>
          <div className="mt-3 text-sm leading-7 text-slate-300">
            Research is the coordination layer. The raw article, document, transcript, source, and
            pack surfaces remain directly available when you want the full advanced filter stack.
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">Research records</div>
          <div className="text-2xl font-semibold text-white">
            {stats.articles + stats.documents + stats.transcripts}
          </div>
          <div className="text-sm text-slate-400">Imported reading and listening material</div>
        </div>
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">Citation chunks</div>
          <div className="text-2xl font-semibold text-white">{stats.citations}</div>
          <div className="text-sm text-slate-400">Grounded retrieval passages across the corpus</div>
        </div>
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">Curated packs</div>
          <div className="text-2xl font-semibold text-white">{stats.packs}</div>
          <div className="text-sm text-slate-400">Focused collections ready for scoped research</div>
        </div>
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">Sources</div>
          <div className="text-2xl font-semibold text-white">{stats.sources}</div>
          <div className="text-sm text-slate-400">Provenance registries and import origins</div>
        </div>
      </div>

      {view === "overview" ? (
        <>
          <section className="space-y-4">
            <div>
              <div className="eyebrow">Surfaces</div>
              <h2 className="text-2xl font-semibold text-white">Research views</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {viewConfig
                .filter((item) => item.id !== "overview")
                .map((section) => {
                  const Icon = section.icon;
                  const count =
                    section.id === "articles" || section.id === "literature"
                      ? stats.articles
                      : section.id === "transcripts"
                        ? stats.transcripts
                        : section.id === "documents"
                          ? stats.documents
                          : section.id === "collections"
                            ? stats.packs
                            : stats.sources;
                  return (
                    <button
                      className="panel block space-y-4 p-5 text-left transition hover:border-cyan-300/30 hover:bg-white/[0.05]"
                      key={section.id}
                      onClick={() =>
                        setParams((current) => {
                          current.set("view", section.id);
                          return current;
                        })
                      }
                      type="button"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-200">
                          <Icon className="h-5 w-5" />
                        </div>
                        <Badge variant="muted">{count}</Badge>
                      </div>
                      <div>
                        <div className="text-lg font-semibold text-white">{section.label}</div>
                        <div className="mt-2 text-sm leading-7 text-slate-300">
                          {section.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
            </div>
          </section>

          <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
            <section className="panel space-y-4 p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="eyebrow">Recent imported material</div>
                  <h2 className="text-2xl font-semibold text-white">Latest research additions</h2>
                </div>
                <button
                  className="text-sm text-cyan-300"
                  onClick={() =>
                    setParams((current) => {
                      current.set("view", "articles");
                      return current;
                    })
                  }
                  type="button"
                >
                  Open article view
                </button>
              </div>
              <div className="space-y-3">
                {recentResearch.map((item) => {
                  const href =
                    "bodyText" in item
                      ? `/articles/${item.slug}`
                      : "extractedText" in item
                        ? `/documents/${item.slug}`
                        : `/transcripts/${item.slug}`;
                  const kind =
                    "bodyText" in item
                      ? "article"
                      : "extractedText" in item
                        ? "document"
                        : "transcript";
                  return (
                    <Link
                      className="block rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4 transition hover:bg-white/[0.06]"
                      key={item.id}
                      to={href}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="muted">{kind}</Badge>
                        {item.importMeta?.packLabel ? (
                          <Badge variant="default">{item.importMeta.packLabel}</Badge>
                        ) : null}
                      </div>
                      <div className="mt-3 text-base font-semibold text-white">{item.title}</div>
                      <div className="mt-2 text-sm leading-7 text-slate-300">
                        {item.summary || "Imported research record."}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>

            <div className="space-y-6">
              <section className="panel space-y-4 p-5">
                <div className="eyebrow">Top themes</div>
                <h2 className="text-2xl font-semibold text-white">Pack themes</h2>
                <div className="flex flex-wrap gap-2">
                  {packThemes.map((theme) => (
                    <button
                      key={theme.tag}
                      onClick={() =>
                        setParams((current) => {
                          current.set("view", "collections");
                          return current;
                        })
                      }
                      type="button"
                    >
                      <Badge variant="muted">
                        {theme.tag} / {theme.recordCount}
                      </Badge>
                    </button>
                  ))}
                </div>
              </section>

              <section className="panel space-y-4 p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="eyebrow">Collections</div>
                    <h2 className="text-2xl font-semibold text-white">Top curated packs</h2>
                  </div>
                  <button
                    className="text-sm text-cyan-300"
                    onClick={() =>
                      setParams((current) => {
                        current.set("view", "collections");
                        return current;
                      })
                    }
                    type="button"
                  >
                    Open collection view
                  </button>
                </div>
                <div className="space-y-3">
                  {featuredPacks.slice(0, 4).map((pack) => (
                    <PackListCard
                      citationCount={pack.citationCount}
                      id={pack.id}
                      key={pack.id}
                      label={pack.label}
                      recordCount={pack.articleCount + pack.documentCount + pack.transcriptCount}
                      tags={pack.tags}
                    />
                  ))}
                </div>
              </section>
            </div>
          </div>
        </>
      ) : null}

      {view === "literature" ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="eyebrow">PubMed-oriented</div>
              <h2 className="text-2xl font-semibold text-white">Literature preview</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/articles?track=pubmed">
              Open full literature
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {literatureArticles.map((item) => (
              <ArticleCard article={item} key={item.id} />
            ))}
          </div>
        </section>
      ) : null}

      {view === "articles" ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="eyebrow">Imported articles</div>
              <h2 className="text-2xl font-semibold text-white">Article preview</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/articles">
              Open full article library
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {featuredArticles.map((item) => (
              <ArticleCard article={item} key={item.id} />
            ))}
          </div>
        </section>
      ) : null}

      {view === "transcripts" ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="eyebrow">Transcript material</div>
              <h2 className="text-2xl font-semibold text-white">Transcript preview</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/transcripts">
              Open full transcript library
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {featuredTranscripts.map((item) => (
              <TranscriptCard key={item.id} transcript={item} />
            ))}
          </div>
        </section>
      ) : null}

      {view === "documents" ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="eyebrow">Document material</div>
              <h2 className="text-2xl font-semibold text-white">Document preview</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/documents">
              Open full document library
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {featuredDocuments.map((item) => (
              <DocumentCard document={item} key={item.id} />
            ))}
          </div>
        </section>
      ) : null}

      {view === "collections" ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="eyebrow">Curated collections</div>
              <h2 className="text-2xl font-semibold text-white">Pack preview</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/packs">
              Open full pack explorer
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {featuredPacks.map((pack) => (
              <PackListCard
                citationCount={pack.citationCount}
                id={pack.id}
                key={pack.id}
                label={pack.label}
                recordCount={pack.articleCount + pack.documentCount + pack.transcriptCount}
                tags={pack.tags}
              />
            ))}
          </div>
        </section>
      ) : null}

      {view === "sources" ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="eyebrow">Advanced provenance</div>
              <h2 className="text-2xl font-semibold text-white">Source preview</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/sources">
              Open full source registry
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {featuredSources.map((source) => (
              <SourceCard
                counts={{
                  ...getLinkedContentCounts(data, source.id),
                  importedRecords: sourceImportSummaries.get(source.id)?.importedRecords ?? 0,
                  citationChunks: sourceImportSummaries.get(source.id)?.citationChunks ?? 0,
                  importedPacks: sourceImportSummaries.get(source.id)?.packs.length ?? 0,
                  packThemes: sourceImportSummaries.get(source.id)?.packTags.length ?? 0,
                }}
                key={source.id}
                source={source}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
