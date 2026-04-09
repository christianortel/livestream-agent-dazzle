import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArticleCard, PeptideCard, TopicCard } from "@/components/cards";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { ReadingPriorityPanel } from "@/components/reading-priority-panel";
import { ResearchWorkbenchHeader } from "@/components/research-workbench-header";
import { SourceCitationCard } from "@/components/source-citation-card";
import { useVaultData } from "@/hooks/use-vault-data";
import { recordRecentView } from "@/lib/actions";
import { getPeptidePresentation } from "@/lib/catalog";
import { sortArticlesForReadingGuidance, sortLiteratureArticles, sortPracticalArticles } from "@/lib/reading";
import { formatCitationPageRange } from "@/lib/utils";

const INITIAL_VISIBLE_ARTICLES = 18;
const LOAD_MORE_ARTICLES = 18;

function pluralize(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

export function ArticlesPage() {
  const data = useVaultData();
  const [params, setParams] = useSearchParams();
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_ARTICLES);
  const query = params.get("q") ?? "";
  const source = params.get("source") ?? "";
  const topic = params.get("topic") ?? "";
  const track = params.get("track") ?? "";
  const favoritesOnly = params.get("favorites") === "true";
  const linkedOnly = params.get("linked") === "true";
  const hasPmidOnly = params.get("pmid") === "true";
  const hasDoiOnly = params.get("doi") === "true";
  const sort = params.get("sort") ?? "recent";

  const citationCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const citation of data.sourceCitations) {
      if (citation.entityType !== "article") continue;
      counts.set(citation.entityId, (counts.get(citation.entityId) ?? 0) + 1);
    }
    return counts;
  }, [data.sourceCitations]);

  const items = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return data.articles
      .filter((item) => {
        const isFavorite = data.favorites.some(
          (favorite) => favorite.entityType === "article" && favorite.entityId === item.id,
        );
        const importAttributes = item.importMeta?.attributes ?? {};
        const citationCount = citationCounts.get(item.id) ?? 0;
        const sourceRecord = data.sources.find((entry) => entry.id === item.sourceId);
        const articleTrack =
          sourceRecord?.slug === "pubmed"
            ? "pubmed"
            : sourceRecord?.slug === "vigorous-steve"
              ? "vigorous-steve"
              : sourceRecord?.slug === "more-plates-more-dates"
                ? "mpmd"
                : sourceRecord?.contentModes.includes("faq")
                  ? "faq"
                  : sourceRecord?.contentModes.includes("notes")
                    ? "notes"
                    : "other";

        return (
          (!normalizedQuery ||
            `${item.title} ${item.summary} ${item.tags.join(" ")} ${item.excerpt}`
              .toLowerCase()
              .includes(normalizedQuery)) &&
          (!source || item.sourceId === source) &&
          (!track || articleTrack === track) &&
          (!topic || item.topicIds.includes(topic)) &&
          (!favoritesOnly || isFavorite) &&
          (!linkedOnly || item.relatedPeptideIds.length > 0) &&
          (!hasPmidOnly || Boolean(importAttributes.PMID)) &&
          (!hasDoiOnly || Boolean(importAttributes.DOI)) &&
          (citationCount >= 0)
        );
      })
      .sort((left, right) => {
        if (sort === "title") return left.title.localeCompare(right.title);
        if (sort === "source") return left.sourceSite.localeCompare(right.sourceSite);
        if (sort === "linked") return right.relatedPeptideIds.length - left.relatedPeptideIds.length;
        if (sort === "citations") {
          return (citationCounts.get(right.id) ?? 0) - (citationCounts.get(left.id) ?? 0);
        }
        return (
          new Date(right.publishedAt || right.createdAt).getTime() -
          new Date(left.publishedAt || left.createdAt).getTime()
        );
      });
  }, [
    citationCounts,
    data.articles,
    data.favorites,
    favoritesOnly,
    hasDoiOnly,
    hasPmidOnly,
    linkedOnly,
    query,
    sort,
    source,
    track,
    topic,
  ]);

  const visibleStats = useMemo(() => {
    const pmids = items.filter((item) => item.importMeta?.attributes?.PMID).length;
    const linked = items.filter((item) => item.relatedPeptideIds.length > 0).length;
    const citations = items.reduce((sum, item) => sum + (citationCounts.get(item.id) ?? 0), 0);
    const literature = items.filter((item) => item.sourceId === "src-pubmed").length;
    return { pmids, linked, citations, literature };
  }, [citationCounts, items]);
  const recommendedItems = useMemo(() => {
    const literature = sortLiteratureArticles(
      items.filter((item) => item.sourceId === "src-pubmed" || Boolean(item.importMeta?.attributes?.PMID)),
      data.sources,
      citationCounts,
    );
    const practical = sortPracticalArticles(
      items.filter((item) => item.sourceId !== "src-pubmed" && !item.importMeta?.attributes?.PMID),
      data.sources,
      citationCounts,
    );
    return sortArticlesForReadingGuidance(items, data.sources, citationCounts)
      .slice(0, 4)
      .map((item) => {
        const sourceRecord = data.sources.find((entry) => entry.id === item.sourceId);
        const reasons = [
          item.importMeta?.attributes?.PMID ? "PMID-linked literature" : null,
          item.importMeta?.attributes?.DOI ? "DOI-linked source" : null,
          (citationCounts.get(item.id) ?? 0) > 0
            ? `${pluralize(citationCounts.get(item.id) ?? 0, "supporting passage")}`
            : null,
          item.relatedPeptideIds.length > 0
            ? `${pluralize(item.relatedPeptideIds.length, "linked compound")}`
            : null,
          sourceRecord?.name ?? item.sourceSite,
        ].filter(Boolean) as string[];
        return {
          id: item.id,
          title: item.title,
          summary: item.summary,
          href: `/articles/${item.slug}`,
          kindLabel: item.importMeta?.attributes?.PMID ? "Study" : "Article",
          metaLabel:
            literature.some((entry) => entry.id === item.id)
              ? "Study-backed reading"
              : practical.some((entry) => entry.id === item.id)
                ? "Creator or practical reading"
                : "Article reading",
          reason: reasons.slice(0, 3).join(" • "),
          chips: [item.sourceSite, ...item.tags.slice(0, 2)].filter(Boolean),
        };
      });
  }, [citationCounts, data.sources, items]);

  const trackOptions = [
    { value: "", label: "All tracks" },
    { value: "pubmed", label: "PubMed literature" },
    { value: "mpmd", label: "MPMD articles" },
    { value: "vigorous-steve", label: "Vigorous Steve" },
    { value: "faq", label: "FAQ-derived" },
    { value: "notes", label: "Notes-derived" },
    { value: "other", label: "Other sources" },
  ];

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_ARTICLES);
  }, [
    favoritesOnly,
    hasDoiOnly,
    hasPmidOnly,
    items.length,
    linkedOnly,
    query,
    sort,
    source,
    topic,
    track,
  ]);

  const visibleItems = useMemo(() => items.slice(0, visibleCount), [items, visibleCount]);
  const hasMoreItems = visibleItems.length < items.length;

  return (
    <div className="space-y-6">
      <ResearchWorkbenchHeader
        description="Browse study-backed reading, creator explainers, and compound-linked articles. Use this page when you want to search and sort the article catalog directly."
        eyebrow="Article catalog"
        title="Articles"
      />
      <div className="grid gap-6 xl:grid-cols-[0.8fr_2fr]">
        <div className="panel space-y-4 p-5 xl:sticky xl:top-24 xl:h-fit">
          <input className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setParams((current) => { current.set("q", event.target.value); return current; })} placeholder="Search articles" value={query} />
          <select className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setParams((current) => { if (event.target.value) current.set("source", event.target.value); else current.delete("source"); return current; })} value={source}>
            <option value="">All sources</option>
            {data.sources.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <select className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setParams((current) => { if (event.target.value) current.set("topic", event.target.value); else current.delete("topic"); return current; })} value={topic}>
            <option value="">All topics</option>
            {data.topics.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <select className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setParams((current) => { if (event.target.value) current.set("track", event.target.value); else current.delete("track"); return current; })} value={track}>
            {trackOptions.map((option) => <option key={option.value || "all"} value={option.value}>{option.label}</option>)}
          </select>
          <select className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setParams((current) => { if (event.target.value) current.set("sort", event.target.value); else current.delete("sort"); return current; })} value={sort}>
            <option value="recent">Sort by most recent</option>
            <option value="citations">Sort by supporting passages</option>
            <option value="linked">Sort by linked compounds</option>
            <option value="source">Sort by source</option>
            <option value="title">Sort by title</option>
          </select>
          <label className="flex items-center gap-3 text-sm text-slate-300"><input checked={favoritesOnly} onChange={(event) => setParams((current) => { if (event.target.checked) current.set("favorites", "true"); else current.delete("favorites"); return current; })} type="checkbox" />Favorites only</label>
          <label className="flex items-center gap-3 text-sm text-slate-300"><input checked={linkedOnly} onChange={(event) => setParams((current) => { if (event.target.checked) current.set("linked", "true"); else current.delete("linked"); return current; })} type="checkbox" />Linked compounds only</label>
          <label className="flex items-center gap-3 text-sm text-slate-300"><input checked={hasPmidOnly} onChange={(event) => setParams((current) => { if (event.target.checked) current.set("pmid", "true"); else current.delete("pmid"); return current; })} type="checkbox" />Has PMID</label>
          <label className="flex items-center gap-3 text-sm text-slate-300"><input checked={hasDoiOnly} onChange={(event) => setParams((current) => { if (event.target.checked) current.set("doi", "true"); else current.delete("doi"); return current; })} type="checkbox" />Has DOI</label>
        </div>
        <div>
          {recommendedItems.length ? (
            <div className="mb-6">
              <ReadingPriorityPanel
                browseHref="/research"
                browseLabel="Back to research hub"
                description="Use one consistent sequence here: open the strongest study-backed or compound-linked article first, then branch into the next highest-signal reads."
                eyebrow="Start here"
                items={recommendedItems}
                title="Best starting reading in this article view"
              />
            </div>
          ) : null}
          <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Visible results</div>
              <div className="text-2xl font-semibold text-white">{items.length}</div>
              <div className="text-sm text-slate-400">Articles matching the current filters</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">PubMed IDs</div>
              <div className="text-2xl font-semibold text-white">{visibleStats.pmids}</div>
              <div className="text-sm text-slate-400">Visible articles carrying PubMed IDs</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Linked compounds</div>
              <div className="text-2xl font-semibold text-white">{visibleStats.linked}</div>
              <div className="text-sm text-slate-400">Visible articles connected to compound pages</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Supporting passages</div>
              <div className="text-2xl font-semibold text-white">{visibleStats.citations}</div>
              <div className="text-sm text-slate-400">Relevant passages indexed across the current view</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">PubMed literature</div>
              <div className="text-2xl font-semibold text-white">{visibleStats.literature}</div>
              <div className="text-sm text-slate-400">Visible imported papers in the current view</div>
            </div>
          </div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs uppercase tracking-[0.18em] text-slate-300">
              Showing {visibleItems.length} of {items.length}
            </span>
          </div>
          {items.length ? (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visibleItems.map((item) => (
                  <ArticleCard article={item} key={item.id} />
                ))}
              </div>
              {hasMoreItems ? (
                <div className="mt-5 flex justify-center">
                  <button
                    className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] px-5 text-sm font-medium text-white transition hover:bg-white/[0.08]"
                    onClick={() => setVisibleCount((current) => current + LOAD_MORE_ARTICLES)}
                    type="button"
                  >
                    Load more articles
                  </button>
                </div>
              ) : null}
            </>
          ) : (
            <EmptyState
              description="Try a broader search, clear a filter, or jump back to the research hub to browse studies and creator reading by lane."
              title="No articles matched"
            />
          )}
        </div>
      </div>
    </div>
  );
}

export function ArticleDetailPage() {
  const { slug = "" } = useParams();
  const data = useVaultData();
  const [citationQuery, setCitationQuery] = useState("");
  const item = data.articles.find((entry) => entry.slug === slug);

  useEffect(() => {
    if (item) void recordRecentView("article", item.id, item.title, item.slug);
  }, [item]);

  if (!item)
    return (
      <EmptyState
        description="This article is not available in the current site index. Try the article catalog or the research hub for nearby reading."
        title="Article not found"
      />
    );

  const source = data.sources.find((entry) => entry.id === item.sourceId);
  const importAttributes = item.importMeta?.attributes ?? {};
  const pmid = importAttributes.PMID;
  const doi = importAttributes.DOI;
  const journal = importAttributes.Journal;
  const publicationTypes = importAttributes["Publication types"];
  const meshTerms = importAttributes["MeSH terms"];
  const year = importAttributes.Year;
  const doiUrl = doi ? `https://doi.org/${doi}` : undefined;
  const pmidUrl = pmid ? `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` : undefined;
  const importedPackLabel = item.importMeta?.packLabel;
  const importedPackTags = item.importMeta?.packTags ?? [];
  const isPubmedArticle = item.sourceId === "src-pubmed" || Boolean(pmid);
  const originalSourceUrl = item.importMeta?.detailUrl ?? item.url;
  const sourceListingUrl = item.importMeta?.listUrl ?? source?.baseUrl;
  const topics = data.topics.filter((entry) => item.topicIds.includes(entry.id));
  const peptides = data.peptides.filter((entry) => item.relatedPeptideIds.includes(entry.id));
  const citations = data.sourceCitations.filter((citation) => citation.entityId === item.id);
  const filteredCitations = useMemo(() => {
    const query = citationQuery.trim().toLowerCase();
    return citations.filter((citation) => {
      if (!query) return true;
      const haystack = `${citation.label} ${citation.section ?? ""} ${citation.excerpt}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [citationQuery, citations]);
  const citationStats = useMemo(() => {
    const sections = new Set(citations.map((citation) => citation.section).filter(Boolean));
    const pageCitations = citations.filter((citation) => typeof citation.page === "number");
    const minPage = pageCitations.length ? Math.min(...pageCitations.map((citation) => citation.page ?? 0)) : null;
    const maxPage = pageCitations.length
      ? Math.max(...pageCitations.map((citation) => citation.pageEnd ?? citation.page ?? 0))
      : null;
    return {
      total: citations.length,
      sections: sections.size,
      pageRange:
        typeof minPage === "number" && typeof maxPage === "number"
          ? formatCitationPageRange(minPage, maxPage)
          : null,
    };
  }, [citations]);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Articles", href: "/articles" }, { label: item.title }]} />
      <section className="panel space-y-5 p-6">
        <div className="eyebrow">{item.sourceSite}</div>
        <h1 className="text-4xl font-semibold text-white">{item.title}</h1>
        <p className="text-sm leading-7 text-slate-300">{item.summary}</p>
      </section>

      <div className="grid gap-8 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <section className="panel space-y-4 p-6">
            <h2 className="section-title">Excerpt</h2>
            <p className="text-sm leading-7 text-slate-300">{item.excerpt}</p>
            <h2 className="section-title">Full text</h2>
            <p className="text-sm leading-7 text-slate-300">{item.bodyText}</p>
          </section>
          {citations.length ? (
            <div className="space-y-4">
              <div className="panel space-y-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="section-title">Citations</h2>
                    <p className="mt-2 text-sm text-slate-400">
                      Relevant passages from this article that the site can reference when answering related questions.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.18em] text-slate-400">
                    <div className="rounded-full border border-white/10 px-3 py-2">{citationStats.total} passages</div>
                    {citationStats.sections ? <div className="rounded-full border border-white/10 px-3 py-2">{citationStats.sections} sections</div> : null}
                    {citationStats.pageRange ? <div className="rounded-full border border-white/10 px-3 py-2">{citationStats.pageRange}</div> : null}
                  </div>
                </div>
                <input
                  className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
                  onChange={(event) => setCitationQuery(event.target.value)}
                  placeholder="Filter citations by section or excerpt"
                  value={citationQuery}
                />
              </div>
              {filteredCitations.length ? (
                <div className="grid gap-4">{filteredCitations.map((citation) => <SourceCitationCard citation={citation} key={citation.id} />)}</div>
              ) : (
                <div className="rounded-3xl border border-dashed border-white/10 p-6 text-sm text-slate-400">
                  No passages matched that filter.
                </div>
              )}
            </div>
          ) : null}
        </div>
        <div className="space-y-6">
          {isPubmedArticle ? (
            <div className="panel space-y-4 p-5">
              <div className="eyebrow">Literature card</div>
              <div className="space-y-3">
                {journal ? (
                  <div>
                    <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Journal</div>
                    <div className="mt-2 text-sm text-white">{journal}</div>
                  </div>
                ) : null}
                <div className="grid gap-3 sm:grid-cols-2">
                  {pmid ? (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                      <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">PMID</div>
                      <div className="mt-2 text-sm text-white">{pmid}</div>
                    </div>
                  ) : null}
                  {year ? (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                      <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Year</div>
                      <div className="mt-2 text-sm text-white">{year}</div>
                    </div>
                  ) : null}
                </div>
                {publicationTypes ? (
                  <div>
                    <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Publication types</div>
                    <div className="mt-2 text-sm text-slate-300">{publicationTypes}</div>
                  </div>
                ) : null}
                {meshTerms ? (
                  <div>
                    <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">MeSH terms</div>
                    <div className="mt-2 text-sm text-slate-300">{meshTerms}</div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
          {source || item.importMeta || isPubmedArticle ? (
            <div className="panel space-y-3 p-5">
              <div className="eyebrow">Origin</div>
              {source ? (
                <div className="space-y-2">
                  <div className="text-lg font-semibold text-white">{source.name}</div>
                  <div className="text-sm text-slate-300">{source.shortDescription}</div>
                </div>
              ) : null}
              <div className="text-sm text-slate-300">{item.importMeta?.sourceSite ?? item.sourceSite}</div>
              {importedPackLabel ? (
                <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-3">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-cyan-100">Research lane</div>
                  <div className="mt-2 text-sm text-white">{importedPackLabel}</div>
                  {importedPackTags.length ? (
                    <div className="mt-2 text-xs uppercase tracking-[0.18em] text-cyan-200">
                      {importedPackTags.join(" / ")}
                    </div>
                  ) : null}
                </div>
              ) : null}
              {(originalSourceUrl || sourceListingUrl || doiUrl || pmidUrl) ? (
                <div className="flex flex-wrap gap-2">
                  {originalSourceUrl ? (
                    <a className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-cyan-300" href={originalSourceUrl} rel="noreferrer" target="_blank">
                      Open original source
                    </a>
                  ) : null}
                  {sourceListingUrl && sourceListingUrl !== originalSourceUrl ? (
                    <a className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-cyan-300" href={sourceListingUrl} rel="noreferrer" target="_blank">
                      Open source listing
                    </a>
                  ) : null}
                  {pmidUrl ? (
                    <a className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-cyan-300" href={pmidUrl} rel="noreferrer" target="_blank">
                      Open PMID
                    </a>
                  ) : null}
                  {doiUrl ? (
                    <a className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-cyan-300" href={doiUrl} rel="noreferrer" target="_blank">
                      Open DOI
                    </a>
                  ) : null}
                  <Link
                    className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-sm text-cyan-100"
                    rel="noreferrer"
                    target="_blank"
                    to="/assistant"
                  >
                    Open assistant in new tab
                  </Link>
                </div>
              ) : null}
              {item.importMeta?.attributes ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {Object.entries(item.importMeta.attributes).map(([label, value]) => (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3" key={label}>
                      <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">{label}</div>
                      <div className="mt-2 text-sm text-white">{value}</div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
          {topics.length ? <div className="space-y-4"><h2 className="section-title">Topics</h2><div className="grid gap-4">{topics.map((topic) => <TopicCard key={topic.id} topic={topic} />)}</div></div> : null}
          {peptides.length ? <div className="space-y-4"><h2 className="section-title">Related compounds</h2><div className="grid gap-4">{peptides.map((peptide) => <PeptideCard key={peptide.id} peptide={peptide} preview={getPeptidePresentation(data, peptide)} />)}</div></div> : null}
        </div>
      </div>
    </div>
  );
}
