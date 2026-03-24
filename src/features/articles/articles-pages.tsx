import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AssistantChatPanel } from "@/components/assistant-chat-panel";
import { ArticleCard, PeptideCard, TopicCard } from "@/components/cards";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { NoteEditor } from "@/components/note-editor";
import { ResearchWorkbenchHeader } from "@/components/research-workbench-header";
import { SourceCitationCard } from "@/components/source-citation-card";
import { useVaultData } from "@/hooks/use-vault-data";
import { recordRecentView } from "@/lib/actions";
import { formatCitationPageRange } from "@/lib/utils";

const INITIAL_VISIBLE_ARTICLES = 18;
const LOAD_MORE_ARTICLES = 18;

export function ArticlesPage() {
  const data = useVaultData();
  const [params, setParams] = useSearchParams();
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_ARTICLES);
  const query = params.get("q") ?? "";
  const source = params.get("source") ?? "";
  const topic = params.get("topic") ?? "";
  const track = params.get("track") ?? "";
  const pack = params.get("pack") ?? "";
  const packTag = params.get("packTag") ?? "";
  const favoritesOnly = params.get("favorites") === "true";
  const importedOnly = params.get("imported") === "true";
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

  const packOptions = useMemo(
    () =>
      [
        ...new Map(
          data.articles
            .filter((item) => item.importMeta?.packId && item.importMeta?.packLabel)
            .map((item) => [item.importMeta?.packId as string, { id: item.importMeta?.packId as string, label: item.importMeta?.packLabel as string }]),
        ).values(),
      ].sort((left, right) => left.label.localeCompare(right.label)),
    [data.articles],
  );

  const packTagOptions = useMemo(
    () =>
      [...new Set(data.articles.flatMap((item) => item.importMeta?.packTags ?? []))]
        .filter(Boolean)
        .sort((left, right) => left.localeCompare(right)),
    [data.articles],
  );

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
            `${item.title} ${item.summary} ${item.tags.join(" ")} ${item.excerpt} ${item.importMeta?.notes ?? ""}`
              .toLowerCase()
              .includes(normalizedQuery)) &&
          (!source || item.sourceId === source) &&
          (!track || articleTrack === track) &&
          (!pack || item.importMeta?.packId === pack) &&
          (!packTag || (item.importMeta?.packTags ?? []).includes(packTag)) &&
          (!topic || item.topicIds.includes(topic)) &&
          (!favoritesOnly || isFavorite) &&
          (!importedOnly || Boolean(item.importMeta)) &&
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
    importedOnly,
    linkedOnly,
    query,
    sort,
    source,
    track,
    pack,
    packTag,
    topic,
  ]);

  const visibleStats = useMemo(() => {
    const imported = items.filter((item) => item.importMeta).length;
    const packMapped = items.filter((item) => item.importMeta?.packId).length;
    const pmids = items.filter((item) => item.importMeta?.attributes?.PMID).length;
    const linked = items.filter((item) => item.relatedPeptideIds.length > 0).length;
    const citations = items.reduce((sum, item) => sum + (citationCounts.get(item.id) ?? 0), 0);
    const literature = items.filter((item) => item.sourceId === "src-pubmed").length;
    return { imported, packMapped, pmids, linked, citations, literature };
  }, [citationCounts, items]);

  const trackOptions = [
    { value: "", label: "All tracks" },
    { value: "pubmed", label: "PubMed literature" },
    { value: "mpmd", label: "MPMD articles" },
    { value: "vigorous-steve", label: "Vigorous Steve" },
    { value: "faq", label: "FAQ-derived" },
    { value: "notes", label: "Notes-derived" },
    { value: "other", label: "Other imports" },
  ];

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_ARTICLES);
  }, [
    favoritesOnly,
    hasDoiOnly,
    hasPmidOnly,
    importedOnly,
    items.length,
    linkedOnly,
    pack,
    packTag,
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
        description="Advanced article workbench for imported literature, archive posts, and linked compound research. Use the Research hub for the broad switchboard, then stay here when you want the full article filter stack."
        eyebrow="Advanced research workbench"
        title="Articles"
      />
      <div className="grid gap-6 xl:grid-cols-[0.8fr_2fr]">
        <div className="panel sticky top-24 h-fit space-y-4 p-5">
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
          <select className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setParams((current) => { if (event.target.value) current.set("pack", event.target.value); else current.delete("pack"); return current; })} value={pack}>
            <option value="">All imported packs</option>
            {packOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
          </select>
          <select className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setParams((current) => { if (event.target.value) current.set("packTag", event.target.value); else current.delete("packTag"); return current; })} value={packTag}>
            <option value="">All pack themes</option>
            {packTagOptions.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          <select className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setParams((current) => { if (event.target.value) current.set("sort", event.target.value); else current.delete("sort"); return current; })} value={sort}>
            <option value="recent">Sort by most recent</option>
            <option value="citations">Sort by citation chunks</option>
            <option value="linked">Sort by linked compounds</option>
            <option value="source">Sort by source</option>
            <option value="title">Sort by title</option>
          </select>
          <label className="flex items-center gap-3 text-sm text-slate-300"><input checked={favoritesOnly} onChange={(event) => setParams((current) => { if (event.target.checked) current.set("favorites", "true"); else current.delete("favorites"); return current; })} type="checkbox" />Favorites only</label>
          <label className="flex items-center gap-3 text-sm text-slate-300"><input checked={importedOnly} onChange={(event) => setParams((current) => { if (event.target.checked) current.set("imported", "true"); else current.delete("imported"); return current; })} type="checkbox" />Imported only</label>
          <label className="flex items-center gap-3 text-sm text-slate-300"><input checked={linkedOnly} onChange={(event) => setParams((current) => { if (event.target.checked) current.set("linked", "true"); else current.delete("linked"); return current; })} type="checkbox" />Linked compounds only</label>
          <label className="flex items-center gap-3 text-sm text-slate-300"><input checked={hasPmidOnly} onChange={(event) => setParams((current) => { if (event.target.checked) current.set("pmid", "true"); else current.delete("pmid"); return current; })} type="checkbox" />Has PMID</label>
          <label className="flex items-center gap-3 text-sm text-slate-300"><input checked={hasDoiOnly} onChange={(event) => setParams((current) => { if (event.target.checked) current.set("doi", "true"); else current.delete("doi"); return current; })} type="checkbox" />Has DOI</label>
        </div>
        <div>
          <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Visible results</div>
              <div className="text-2xl font-semibold text-white">{items.length}</div>
              <div className="text-sm text-slate-400">Articles matching the current filters</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Imported</div>
              <div className="text-2xl font-semibold text-white">{visibleStats.imported}</div>
              <div className="text-sm text-slate-400">Records with import provenance</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Pack mapped</div>
              <div className="text-2xl font-semibold text-white">{visibleStats.packMapped}</div>
              <div className="text-sm text-slate-400">Visible records loaded from curated packs</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">PMID coverage</div>
              <div className="text-2xl font-semibold text-white">{visibleStats.pmids}</div>
              <div className="text-sm text-slate-400">Visible articles carrying PubMed IDs</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Citation chunks</div>
              <div className="text-2xl font-semibold text-white">{visibleStats.citations}</div>
              <div className="text-sm text-slate-400">Grounded passages in the current view</div>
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
            <EmptyState description="Try a broader search or different filters." title="No articles matched" />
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

  if (!item) return <EmptyState description="This article is not available in the vault." title="Article not found" />;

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
  const importedPackId = item.importMeta?.packId;
  const importedPackLabel = item.importMeta?.packLabel;
  const importedPackTags = item.importMeta?.packTags ?? [];
  const isPubmedArticle = item.sourceId === "src-pubmed" || Boolean(pmid);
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
        {item.url ? <a className="text-sm text-cyan-300" href={item.url} rel="noreferrer" target="_blank">Open source URL</a> : null}
      </section>

      <div className="grid gap-8 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <section className="panel space-y-4 p-6">
            <h2 className="section-title">Excerpt</h2>
            <p className="text-sm leading-7 text-slate-300">{item.excerpt}</p>
            <h2 className="section-title">Imported text</h2>
            <p className="text-sm leading-7 text-slate-300">{item.bodyText}</p>
          </section>
          {citations.length ? (
            <div className="space-y-4">
              <div className="panel space-y-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="section-title">Citations</h2>
                    <p className="mt-2 text-sm text-slate-400">
                      Imported article sections are split into smaller retrieval chunks for grounded search and assistant answers.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.18em] text-slate-400">
                    <div className="rounded-full border border-white/10 px-3 py-2">{citationStats.total} chunks</div>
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
                  No citation chunks matched that filter.
                </div>
              )}
            </div>
          ) : null}
          <NoteEditor entityId={item.id} entityType="article" notes={data.notes} />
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
          {source ? <div className="panel p-5"><div className="eyebrow">Source</div><div className="mt-3 text-lg font-semibold text-white">{source.name}</div><div className="mt-2 text-sm text-slate-300">{source.shortDescription}</div></div> : null}
              {item.importMeta ? (
            <div className="panel space-y-3 p-5">
              <div className="eyebrow">Import metadata</div>
              <div className="text-sm text-slate-300">{item.importMeta.sourceSite}</div>
              {importedPackLabel ? (
                <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-3">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-cyan-100">Loaded via pack</div>
                  <div className="mt-2 text-sm text-white">{importedPackLabel}</div>
                  {importedPackTags.length ? (
                    <div className="mt-2 text-xs uppercase tracking-[0.18em] text-cyan-200">
                      {importedPackTags.join(" / ")}
                    </div>
                  ) : null}
                </div>
              ) : null}
              {importedPackId ? (
                <div className="flex flex-wrap gap-2">
                  <Link className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-cyan-300" to={`/packs/${importedPackId}`}>
                    Open pack detail
                  </Link>
                  <Link className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-cyan-300" to={`/assistant?pack=${importedPackId}`}>
                    Ask assistant in pack
                  </Link>
                </div>
              ) : null}
              {(doiUrl || pmidUrl || item.importMeta.detailUrl) ? (
                <div className="flex flex-wrap gap-2">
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
                  {item.importMeta.detailUrl ? (
                    <a className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-cyan-300" href={item.importMeta.detailUrl} rel="noreferrer" target="_blank">
                      Open import detail
                    </a>
                  ) : null}
                </div>
              ) : null}
              {item.importMeta.attributes ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {Object.entries(item.importMeta.attributes).map(([label, value]) => (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3" key={label}>
                      <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">{label}</div>
                      <div className="mt-2 text-sm text-white">{value}</div>
                    </div>
                  ))}
                </div>
              ) : null}
              {item.importMeta.notes ? <div className="text-sm text-slate-400">{item.importMeta.notes}</div> : null}
            </div>
          ) : null}
          {topics.length ? <div className="space-y-4"><h2 className="section-title">Topics</h2><div className="grid gap-4">{topics.map((topic) => <TopicCard key={topic.id} topic={topic} />)}</div></div> : null}
          {peptides.length ? <div className="space-y-4"><h2 className="section-title">Related compounds</h2><div className="grid gap-4">{peptides.map((peptide) => <PeptideCard key={peptide.id} peptide={peptide} />)}</div></div> : null}
      <AssistantChatPanel articles={data.articles} documents={data.documents} initialScope="articles" messages={data.chatMessages} notes={data.notes} peptides={data.peptides} selectedPackId={importedPackId} sessions={data.chatSessions} sourceCitations={data.sourceCitations} sources={data.sources} transcripts={data.transcripts} />
        </div>
      </div>
    </div>
  );
}
