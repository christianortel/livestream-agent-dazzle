import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArticleCard, DocumentCard, TranscriptCard } from "@/components/cards";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { ResearchWorkbenchHeader } from "@/components/research-workbench-header";
import { Button } from "@/components/ui/button";
import { useVaultData } from "@/hooks/use-vault-data";
import { importGeneratedBundleIntoVault } from "@/lib/actions";
import { loadGeneratedBundles } from "@/lib/pipelines";
import { formatDate } from "@/lib/utils";
import type { GeneratedImportBundle } from "@/types/models";

function useGeneratedBundles() {
  const [bundles, setBundles] = useState<GeneratedImportBundle[]>([]);

  useEffect(() => {
    void loadGeneratedBundles().then(setBundles).catch(() => setBundles([]));
  }, []);

  return bundles;
}

const INITIAL_VISIBLE_PACKS = 12;
const LOAD_MORE_PACKS = 12;

export function PacksPage() {
  const data = useVaultData();
  const bundles = useGeneratedBundles();
  const [activeLoadId, setActiveLoadId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | "loaded" | "new">("all");
  const [tag, setTag] = useState("");
  const [source, setSource] = useState("");
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_PACKS);

  const loadedBundleIds = useMemo(() => {
    const setting = data.settings.find((item) => item.key === "loadedGeneratedBundleIds");
    return new Set(Array.isArray(setting?.value) ? (setting.value as string[]) : []);
  }, [data.settings]);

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

  const packTagOptions = useMemo(
    () =>
      [...new Set(curatedPacks.flatMap((bundle) => bundle.packSummary?.tags ?? []))]
        .filter(Boolean)
        .sort((left, right) => left.localeCompare(right)),
    [curatedPacks],
  );

  const packSourceOptions = useMemo(
    () =>
      [
        ...new Map(
          curatedPacks
            .flatMap((bundle) => bundle.packSummary?.sourceBreakdown ?? [])
            .map((item) => [item.sourceId, { sourceId: item.sourceId, label: item.label }]),
        ).values(),
      ].sort((left, right) => left.label.localeCompare(right.label)),
    [curatedPacks],
  );

  const filteredPacks = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return curatedPacks.filter((pack) => {
      const isLoaded = loadedBundleIds.has(pack.id);
      const matchesStatus = status === "all" || (status === "loaded" ? isLoaded : !isLoaded);
      const matchesTag = !tag || (pack.packSummary?.tags ?? []).includes(tag);
      const matchesSource =
        !source || (pack.packSummary?.sourceBreakdown ?? []).some((item) => item.sourceId === source);
      const matchesQuery =
        !normalizedQuery ||
        `${pack.label} ${pack.packSummary?.description ?? ""} ${(pack.packSummary?.tags ?? []).join(" ")}`
          .toLowerCase()
          .includes(normalizedQuery);
      return matchesStatus && matchesTag && matchesSource && matchesQuery;
    });
  }, [curatedPacks, loadedBundleIds, query, source, status, tag]);

  const stats = useMemo(
    () => ({
      total: filteredPacks.length,
      loaded: filteredPacks.filter((pack) => loadedBundleIds.has(pack.id)).length,
      articles: filteredPacks.reduce((sum, pack) => sum + pack.recordCounts.articles, 0),
      citations: filteredPacks.reduce((sum, pack) => sum + (pack.recordCounts.sourceCitations ?? 0), 0),
    }),
    [filteredPacks, loadedBundleIds],
  );

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_PACKS);
  }, [filteredPacks.length, query, source, status, tag]);

  const visiblePacks = useMemo(
    () => filteredPacks.slice(0, visibleCount),
    [filteredPacks, visibleCount],
  );
  const hasMorePacks = visiblePacks.length < filteredPacks.length;

  const importedArticleCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const article of data.articles) {
      const packId = article.importMeta?.packId;
      if (!packId) continue;
      counts.set(packId, (counts.get(packId) ?? 0) + 1);
    }
    return counts;
  }, [data.articles]);

  const importedTranscriptCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const transcript of data.transcripts) {
      const packId = transcript.importMeta?.packId;
      if (!packId) continue;
      counts.set(packId, (counts.get(packId) ?? 0) + 1);
    }
    return counts;
  }, [data.transcripts]);

  async function loadPack(bundle: GeneratedImportBundle) {
    setActiveLoadId(bundle.id);
    try {
      await importGeneratedBundleIntoVault(bundle);
    } finally {
      setActiveLoadId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Collections" }]} />
      <ResearchWorkbenchHeader
        description="Deeper view for themed research collections, source makeup, and scoped reading paths. Most users can stay in Research unless they want collection-level inspection."
        eyebrow="Curated collections"
        title="Research collections"
      />

      <div className="grid gap-6 xl:grid-cols-[0.82fr_2fr]">
        <div className="panel sticky top-24 h-fit space-y-4 p-5">
          <input
            className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search collections"
            value={query}
          />
          <select
            className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
            onChange={(event) => setStatus(event.target.value as "all" | "loaded" | "new")}
            value={status}
          >
            <option value="all">All load states</option>
            <option value="loaded">Loaded</option>
            <option value="new">Not loaded</option>
          </select>
          <select
            className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
            onChange={(event) => setTag(event.target.value)}
            value={tag}
          >
            <option value="">All themes</option>
            {packTagOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <select
            className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
            onChange={(event) => setSource(event.target.value)}
            value={source}
          >
            <option value="">All source mixes</option>
            {packSourceOptions.map((option) => (
              <option key={option.sourceId} value={option.sourceId}>
                {option.label}
              </option>
            ))}
          </select>
          <Button
            onClick={() => {
              setQuery("");
              setStatus("all");
              setTag("");
              setSource("");
            }}
            variant="ghost"
          >
            Clear filters
          </Button>
        </div>

        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Visible collections</div>
              <div className="text-2xl font-semibold text-white">{stats.total}</div>
              <div className="text-sm text-slate-400">Curated collections in this view</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Loaded</div>
              <div className="text-2xl font-semibold text-white">{stats.loaded}</div>
              <div className="text-sm text-slate-400">Visible collections already imported into the site index</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Articles</div>
              <div className="text-2xl font-semibold text-white">{stats.articles}</div>
              <div className="text-sm text-slate-400">Collection-level imported article volume</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Citation chunks</div>
              <div className="text-2xl font-semibold text-white">{stats.citations}</div>
              <div className="text-sm text-slate-400">Grounded passages across the visible collections</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs uppercase tracking-[0.18em] text-slate-300">
              Showing {visiblePacks.length} of {filteredPacks.length}
            </div>
          </div>

          {filteredPacks.length ? (
            <div className="grid gap-4">
              {visiblePacks.map((pack) => {
                const isLoaded = loadedBundleIds.has(pack.id);
                const importedArticles = importedArticleCounts.get(pack.id) ?? 0;
                const importedTranscripts = importedTranscriptCounts.get(pack.id) ?? 0;

                return (
                  <div className="panel space-y-5 p-5" key={pack.id}>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-2">
                        <div className="eyebrow">{isLoaded ? "Loaded collection" : "Available collection"}</div>
                        <h2 className="text-2xl font-semibold text-white">{pack.label}</h2>
                        <p className="max-w-3xl text-sm leading-7 text-slate-300">
                          {pack.packSummary?.description ?? "Curated external research collection."}
                        </p>
                      </div>
                      <div
                        className={`rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.18em] ${
                          isLoaded
                            ? "border border-emerald-400/20 bg-emerald-400/10 text-emerald-100"
                            : "border border-amber-400/20 bg-amber-400/10 text-amber-100"
                        }`}
                      >
                        {isLoaded ? "Loaded into site index" : "Not loaded yet"}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {(pack.packSummary?.tags ?? []).map((item) => (
                        <div
                          className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] uppercase tracking-[0.18em] text-slate-300"
                          key={item}
                        >
                          {item}
                        </div>
                      ))}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                        <div className="eyebrow">Collection articles</div>
                        <div className="mt-3 text-xl font-semibold text-white">{pack.recordCounts.articles}</div>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                        <div className="eyebrow">Citation chunks</div>
                        <div className="mt-3 text-xl font-semibold text-white">
                          {pack.recordCounts.sourceCitations ?? 0}
                        </div>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                        <div className="eyebrow">Imported articles</div>
                        <div className="mt-3 text-xl font-semibold text-white">{importedArticles}</div>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                        <div className="eyebrow">Imported transcripts</div>
                        <div className="mt-3 text-xl font-semibold text-white">{importedTranscripts}</div>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                        <div className="eyebrow">Built</div>
                        <div className="mt-3 text-sm font-medium text-white">{formatDate(pack.createdAt)}</div>
                      </div>
                    </div>

                    {pack.packSummary?.sourceBreakdown?.length ? (
                      <div className="grid gap-3 md:grid-cols-3">
                        {pack.packSummary.sourceBreakdown.map((item) => (
                          <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4" key={item.sourceId}>
                            <div className="eyebrow">{item.label}</div>
                            <div className="mt-3 text-lg font-semibold text-white">{item.articles} articles</div>
                            <div className="mt-1 text-sm text-slate-400">{item.sourceCitations} citations</div>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    <div className="flex flex-wrap gap-3">
                      <Link to={`/internal/collections/${pack.id}`}>
                        <Button variant="secondary">Open detail</Button>
                      </Link>
                      {!isLoaded ? (
                        <Button
                          disabled={activeLoadId === pack.id}
                          onClick={() => void loadPack(pack)}
                          variant="ghost"
                        >
                          {activeLoadId === pack.id ? "Loading collection" : "Load collection"}
                        </Button>
                      ) : null}
                      <Link to={`/articles?pack=${pack.id}`}>
                        <Button variant="ghost">Open article view</Button>
                      </Link>
                      <Link to={`/assistant?pack=${pack.id}`}>
                        <Button variant="ghost">Ask assistant</Button>
                      </Link>
                      <Link to={`/articles?pack=${pack.id}&imported=true`}>
                        <Button variant="ghost">Imported articles</Button>
                      </Link>
                      <Link to={`/articles?pack=${pack.id}&packTag=${(pack.packSummary?.tags ?? [])[0] ?? ""}`}>
                        <Button variant="ghost">Primary theme</Button>
                      </Link>
                      <Link to={`/transcripts?pack=${pack.id}`}>
                        <Button variant="ghost">Transcript view</Button>
                      </Link>
                      <a href={pack.href} target="_blank" rel="noreferrer">
                        <Button variant="ghost">Open JSON</Button>
                      </a>
                    </div>
                  </div>
                );
              })}
              {hasMorePacks ? (
                <div className="flex justify-center">
                  <Button
                    onClick={() => setVisibleCount((current) => current + LOAD_MORE_PACKS)}
                    variant="secondary"
                  >
                    Load more collections
                  </Button>
                </div>
              ) : null}
            </div>
          ) : (
            <EmptyState
              title="No collections matched"
              description="Try broader collection filters or load generated bundles again from the documents intake panel."
            />
          )}
        </div>
      </div>
    </div>
  );
}

export function PackDetailPage() {
  const { packId = "" } = useParams();
  const data = useVaultData();
  const bundles = useGeneratedBundles();
  const [activeLoadId, setActiveLoadId] = useState<string | null>(null);

  const loadedBundleIds = useMemo(() => {
    const setting = data.settings.find((item) => item.key === "loadedGeneratedBundleIds");
    return new Set(Array.isArray(setting?.value) ? (setting.value as string[]) : []);
  }, [data.settings]);

  const pack = useMemo(
    () =>
      bundles.find(
        (bundle) =>
          bundle.id === packId &&
          bundle.adapter === "workspace-files" &&
          String(bundle.query ?? "").startsWith("curated-pack"),
      ),
    [bundles, packId],
  );

  const childBundles = useMemo(
    () =>
      bundles
        .filter((bundle) => (pack?.packSummary?.bundleIds ?? []).includes(bundle.id))
        .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()),
    [bundles, pack?.packSummary?.bundleIds],
  );

  const importedArticles = useMemo(
    () => data.articles.filter((item) => item.importMeta?.packId === packId),
    [data.articles, packId],
  );
  const importedDocuments = useMemo(
    () => data.documents.filter((item) => item.importMeta?.packId === packId),
    [data.documents, packId],
  );
  const importedTranscripts = useMemo(
    () => data.transcripts.filter((item) => item.importMeta?.packId === packId),
    [data.transcripts, packId],
  );
  const importedRecords = useMemo(
    () => [...importedArticles, ...importedDocuments, ...importedTranscripts],
    [importedArticles, importedDocuments, importedTranscripts],
  );
  const relatedTopics = useMemo(() => {
    const countMap = new Map<string, number>();
    for (const record of importedRecords) {
      for (const topicId of record.topicIds) {
        countMap.set(topicId, (countMap.get(topicId) ?? 0) + 1);
      }
    }

    return data.topics
      .filter((topic) => countMap.has(topic.id))
      .map((topic) => ({ topic, count: countMap.get(topic.id) ?? 0 }))
      .sort((left, right) => right.count - left.count || left.topic.name.localeCompare(right.topic.name))
      .slice(0, 6);
  }, [data.topics, importedRecords]);
  const relatedCategories = useMemo(() => {
    const countMap = new Map<string, number>();
    for (const record of [...importedArticles, ...importedDocuments]) {
      for (const categoryId of record.categoryIds) {
        countMap.set(categoryId, (countMap.get(categoryId) ?? 0) + 1);
      }
    }

    return data.categories
      .filter((category) => countMap.has(category.id))
      .map((category) => ({ category, count: countMap.get(category.id) ?? 0 }))
      .sort(
        (left, right) => right.count - left.count || left.category.name.localeCompare(right.category.name),
      )
      .slice(0, 6);
  }, [data.categories, importedArticles, importedDocuments]);

  async function loadBundle(bundle: GeneratedImportBundle) {
    setActiveLoadId(bundle.id);
    try {
      await importGeneratedBundleIntoVault(bundle);
    } finally {
      setActiveLoadId(null);
    }
  }

  if (!pack) {
    return (
      <div className="space-y-6">
        <Breadcrumbs items={[{ label: "Collections", href: "/internal/collections" }, { label: "Collection not found" }]} />
        <EmptyState
          title="Collection not found"
          description="This curated collection is not available in the generated manifest."
        />
      </div>
    );
  }

  const isLoaded = loadedBundleIds.has(pack.id);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Collections", href: "/internal/collections" }, { label: pack.label }]} />
      <section className="panel space-y-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="eyebrow">{isLoaded ? "Loaded collection" : "Available collection"}</div>
            <h1 className="text-4xl font-semibold text-white">{pack.label}</h1>
            <p className="max-w-4xl text-sm leading-7 text-slate-300">
              {pack.packSummary?.description ?? "Curated external research collection."}
            </p>
          </div>
          <div
            className={`rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.18em] ${
              isLoaded
                ? "border border-emerald-400/20 bg-emerald-400/10 text-emerald-100"
                : "border border-amber-400/20 bg-amber-400/10 text-amber-100"
            }`}
          >
            {isLoaded ? "Loaded into site index" : "Not loaded yet"}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(pack.packSummary?.tags ?? []).map((item) => (
            <div
              className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] uppercase tracking-[0.18em] text-slate-300"
              key={item}
            >
              {item}
            </div>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <div className="panel space-y-2 p-4">
            <div className="eyebrow">Collection articles</div>
            <div className="text-2xl font-semibold text-white">{pack.recordCounts.articles}</div>
          </div>
          <div className="panel space-y-2 p-4">
            <div className="eyebrow">Citations</div>
            <div className="text-2xl font-semibold text-white">{pack.recordCounts.sourceCitations ?? 0}</div>
          </div>
          <div className="panel space-y-2 p-4">
            <div className="eyebrow">Imported articles</div>
            <div className="text-2xl font-semibold text-white">{importedArticles.length}</div>
          </div>
          <div className="panel space-y-2 p-4">
            <div className="eyebrow">Imported transcripts</div>
            <div className="text-2xl font-semibold text-white">{importedTranscripts.length}</div>
          </div>
          <div className="panel space-y-2 p-4">
            <div className="eyebrow">Built</div>
            <div className="text-sm font-medium text-white">{formatDate(pack.createdAt)}</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {!isLoaded ? (
            <Button disabled={activeLoadId === pack.id} onClick={() => void loadBundle(pack)} variant="secondary">
              {activeLoadId === pack.id ? "Loading collection" : "Load collection"}
            </Button>
          ) : null}
          <Link to={`/articles?pack=${pack.id}`}>
            <Button variant={isLoaded ? "secondary" : "ghost"}>Open article view</Button>
          </Link>
          <Link to={`/transcripts?pack=${pack.id}`}>
            <Button variant="ghost">Open transcript view</Button>
          </Link>
          <Link to={`/assistant?pack=${pack.id}`}>
            <Button variant="ghost">Ask assistant</Button>
          </Link>
          <a href={pack.href} rel="noreferrer" target="_blank">
            <Button variant="ghost">Open JSON</Button>
          </a>
        </div>
      </section>

      {pack.packSummary?.sourceBreakdown?.length ? (
        <section className="space-y-4">
          <h2 className="section-title">Source mix</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {pack.packSummary.sourceBreakdown.map((item) => (
              <div className="panel space-y-2 p-4" key={item.sourceId}>
                <div className="eyebrow">{item.label}</div>
                <div className="text-xl font-semibold text-white">{item.articles} articles</div>
                <div className="text-sm text-slate-400">{item.sourceCitations} citations</div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {relatedTopics.length || relatedCategories.length ? (
        <section className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">Atlas coverage</div>
              <h2 className="text-lg font-semibold text-white">Topics and categories fed by this collection</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/topics">
              Open atlas
            </Link>
          </div>
          <div className="grid gap-6 xl:grid-cols-2">
            <div className="space-y-4">
              <h3 className="section-title">Top topics</h3>
              {relatedTopics.length ? (
                <div className="grid gap-4">
                  {relatedTopics.map(({ topic, count }) => (
                    <div className="panel space-y-3 p-4" key={topic.id}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-lg font-semibold text-white">{topic.name}</div>
                          <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                            {count} imported records in this collection
                          </div>
                        </div>
                        <Link className="text-sm text-cyan-300" to={`/topics/${topic.slug}`}>
                          Open
                        </Link>
                      </div>
                      {topic.tags.length ? (
                        <div className="flex flex-wrap gap-2">
                          {topic.tags.slice(0, 3).map((tag) => (
                            <div
                              className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-slate-300"
                              key={tag}
                            >
                              {tag}
                            </div>
                          ))}
                        </div>
                      ) : null}
                      <div className="flex flex-wrap gap-3">
                        <Link className="text-sm text-cyan-300" to={`/articles?pack=${pack.id}&topic=${topic.id}`}>
                          Collection articles
                        </Link>
                        <Link className="text-sm text-cyan-300" to={`/assistant?pack=${pack.id}`}>
                          Ask assistant
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-slate-400">
                  No imported topic links are attached to this collection yet.
                </div>
              )}
            </div>
            <div className="space-y-4">
              <h3 className="section-title">Top categories</h3>
              {relatedCategories.length ? (
                <div className="grid gap-4">
                  {relatedCategories.map(({ category, count }) => (
                    <div className="panel space-y-3 p-4" key={category.id}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-lg font-semibold text-white">{category.name}</div>
                          <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                            {count} imported records in this collection
                          </div>
                        </div>
                        <Link className="text-sm text-cyan-300" to={`/categories/${category.slug}`}>
                          Open
                        </Link>
                      </div>
                      <div className="flex flex-wrap gap-3">
                        <Link className="text-sm text-cyan-300" to={`/categories/${category.slug}`}>
                          Category view
                        </Link>
                        <Link
                          className="text-sm text-cyan-300"
                          to={`/articles?pack=${pack.id}&packTag=${encodeURIComponent((pack.packSummary?.tags ?? [])[0] ?? "")}`}
                        >
                          Collection articles
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-slate-400">
                  No imported category links are attached to this collection yet.
                </div>
              )}
            </div>
          </div>
        </section>
      ) : null}

      {childBundles.length ? (
        <section className="space-y-4">
          <h2 className="section-title">Child bundles</h2>
          <div className="grid gap-4">
            {childBundles.map((bundle) => {
              const childLoaded = loadedBundleIds.has(bundle.id);
              return (
                <div className="panel space-y-3 p-4" key={bundle.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-lg font-semibold text-white">{bundle.label}</div>
                      <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                        {bundle.sourceId ?? bundle.adapter}
                      </div>
                    </div>
                    <div
                      className={`rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.18em] ${
                        childLoaded
                          ? "border border-emerald-400/20 bg-emerald-400/10 text-emerald-100"
                          : isLoaded
                            ? "border border-amber-400/20 bg-amber-400/10 text-amber-100"
                            : "border border-white/10 bg-white/[0.03] text-slate-300"
                      }`}
                    >
                      {childLoaded ? "Loaded" : isLoaded ? "Covered by collection" : "Available"}
                      
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                      <div className="eyebrow">Articles</div>
                      <div className="mt-2 text-lg font-semibold text-white">{bundle.recordCounts.articles}</div>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                      <div className="eyebrow">Citations</div>
                      <div className="mt-2 text-lg font-semibold text-white">
                        {bundle.recordCounts.sourceCitations ?? 0}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                      <div className="eyebrow">Built</div>
                      <div className="mt-2 text-sm font-medium text-white">{formatDate(bundle.createdAt)}</div>
                    </div>
                  </div>
                  {!childLoaded && !isLoaded ? (
                    <div className="flex flex-wrap gap-3">
                      <Button
                        disabled={activeLoadId === bundle.id}
                        onClick={() => void loadBundle(bundle)}
                        variant="ghost"
                      >
                        {activeLoadId === bundle.id ? "Loading bundle" : "Load child bundle"}
                      </Button>
                      <a href={bundle.href} rel="noreferrer" target="_blank">
                        <Button variant="ghost">Open JSON</Button>
                      </a>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {importedArticles.length ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="section-title">Imported articles</h2>
            <Link className="text-sm text-cyan-300" to={`/articles?pack=${pack.id}&imported=true`}>
              View all
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {importedArticles.slice(0, 6).map((item) => (
              <ArticleCard article={item} key={item.id} />
            ))}
          </div>
        </section>
      ) : null}

      {importedTranscripts.length ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="section-title">Imported transcripts</h2>
            <Link className="text-sm text-cyan-300" to={`/transcripts?pack=${pack.id}&imported=true`}>
              View all
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {importedTranscripts.slice(0, 6).map((item) => (
              <TranscriptCard key={item.id} transcript={item} />
            ))}
          </div>
        </section>
      ) : null}

      {importedDocuments.length ? (
        <section className="space-y-4">
          <h2 className="section-title">Imported documents</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {importedDocuments.slice(0, 6).map((item) => (
              <DocumentCard document={item} key={item.id} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
