import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { DocumentCard, PeptideCard, TopicCard } from "@/components/cards";
import { EmptyState } from "@/components/empty-state";
import { ReadingPriorityPanel } from "@/components/reading-priority-panel";
import { ResearchWorkbenchHeader } from "@/components/research-workbench-header";
import { SourceCitationCard } from "@/components/source-citation-card";
import { useVaultData } from "@/hooks/use-vault-data";
import { recordRecentView } from "@/lib/actions";
import { getPeptidePresentation } from "@/lib/catalog";
import { sortDocumentsForReadingGuidance } from "@/lib/reading";
import { formatCitationPageRange } from "@/lib/utils";

const INITIAL_VISIBLE_DOCUMENTS = 18;
const LOAD_MORE_DOCUMENTS = 18;

function pluralize(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function toFileUrl(localPath: string) {
  if (/^file:\/\//i.test(localPath)) return localPath;
  const normalized = localPath.replace(/\\/g, "/");
  if (/^[A-Za-z]:\//.test(normalized)) return `file:///${encodeURI(normalized)}`;
  if (normalized.startsWith("/")) return `file://${encodeURI(normalized)}`;
  return `file:///${encodeURI(normalized)}`;
}

export function DocumentsPage() {
  const data = useVaultData();
  const [params, setParams] = useSearchParams();
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_DOCUMENTS);
  const query = params.get("q") ?? "";
  const source = params.get("source") ?? "";
  const items = useMemo(
    () =>
      data.documents.filter(
        (item) =>
          (!query ||
            `${item.title} ${item.summary} ${item.extractedText}`
              .toLowerCase()
              .includes(query.toLowerCase())) &&
          (!source || item.sourceId === source),
      ),
    [data.documents, query, source],
  );
  const visibleCitationCount = data.sourceCitations.filter((citation) =>
    items.some((item) => citation.entityType === "document" && citation.entityId === item.id),
  ).length;
  const citationCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const citation of data.sourceCitations) {
      if (citation.entityType !== "document") continue;
      counts.set(citation.entityId, (counts.get(citation.entityId) ?? 0) + 1);
    }
    return counts;
  }, [data.sourceCitations]);
  const recommendedItems = useMemo(
    () =>
      sortDocumentsForReadingGuidance(items, data.sources, citationCounts)
        .slice(0, 4)
        .map((item) => ({
          id: item.id,
          title: item.title,
          summary: item.summary,
          href: `/documents/${item.slug}`,
          kindLabel: "Guide",
          metaLabel: item.pageCount ? `${item.pageCount} page document` : "Reference document",
          reason: [
            item.pageCount ? `${pluralize(item.pageCount, "page")}` : null,
            (citationCounts.get(item.id) ?? 0) > 0
              ? `${pluralize(citationCounts.get(item.id) ?? 0, "supporting passage")}`
              : null,
            item.relatedEntityIds.length > 0
              ? `${pluralize(item.relatedEntityIds.length, "linked entity")}`
              : null,
            data.sources.find((entry) => entry.id === item.sourceId)?.name ?? item.fileName,
          ]
            .filter(Boolean)
            .slice(0, 3)
            .join(" • "),
          chips: [
            ...(item.importMeta?.packLabel ? [item.importMeta.packLabel] : []),
            ...item.tags.slice(0, 2),
          ],
        })),
    [citationCounts, data.sources, items],
  );

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_DOCUMENTS);
  }, [items.length, query, source]);

  const visibleItems = useMemo(() => items.slice(0, visibleCount), [items, visibleCount]);
  const hasMoreItems = visibleItems.length < items.length;

  return (
    <div className="space-y-8">
      <ResearchWorkbenchHeader
        description="Browse PDFs, guides, protocols, and structured long-form references. Use this page when you want to read and search the document catalog directly."
        eyebrow="Document catalog"
        title="Documents"
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">Visible docs</div>
          <div className="text-2xl font-semibold text-white">{items.length}</div>
          <div className="text-sm text-slate-400">Documents in the current view</div>
        </div>
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">With source context</div>
          <div className="text-2xl font-semibold text-white">
            {items.filter((item) => item.importMeta).length}
          </div>
          <div className="text-sm text-slate-400">Visible documents with source context</div>
        </div>
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">Linked compounds</div>
          <div className="text-2xl font-semibold text-white">{items.filter((item) => item.relatedEntityIds.length > 0).length}</div>
          <div className="text-sm text-slate-400">Visible documents connected to compound pages</div>
        </div>
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">Supporting passages</div>
          <div className="text-2xl font-semibold text-white">{visibleCitationCount}</div>
          <div className="text-sm text-slate-400">Relevant passages indexed across the current view</div>
        </div>
      </div>
      <div className="grid gap-6 xl:grid-cols-[0.8fr_2fr]">
        <div className="panel space-y-4 p-5 xl:sticky xl:top-24 xl:h-fit">
          <input className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setParams((current) => { current.set("q", event.target.value); return current; })} placeholder="Search documents" value={query} />
          <select className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setParams((current) => { if (event.target.value) current.set("source", event.target.value); else current.delete("source"); return current; })} value={source}>
            <option value="">All sources</option>
            {data.sources.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <button
            className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200 transition hover:bg-white/10"
            onClick={() => setParams(new URLSearchParams())}
            type="button"
          >
            Clear filters
          </button>
        </div>
        <div>
          {recommendedItems.length ? (
            <div className="mb-6">
              <ReadingPriorityPanel
                browseHref="/research?view=guides"
                browseLabel="Open research guides view"
                description="Start with the strongest guide or long-form reference first, then expand into the next documents only after you have the main frame."
                eyebrow="Start here"
                items={recommendedItems}
                title="Best starting reading in this document view"
              />
            </div>
          ) : null}
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs uppercase tracking-[0.18em] text-slate-300">
              Showing {visibleItems.length} of {items.length}
            </span>
          </div>
          {items.length ? (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visibleItems.map((item) => (
                  <DocumentCard document={item} key={item.id} />
                ))}
              </div>
              {hasMoreItems ? (
                <div className="mt-5 flex justify-center">
                  <button
                    className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] px-5 text-sm font-medium text-white transition hover:bg-white/[0.08]"
                    onClick={() => setVisibleCount((current) => current + LOAD_MORE_DOCUMENTS)}
                    type="button"
                  >
                    Load more documents
                  </button>
                </div>
              ) : null}
            </>
          ) : (
            <EmptyState
              description="Try a broader search, clear the source filter, or head back to research to browse guides and longer-form reading by lane."
              title="No documents matched"
            />
          )}
        </div>
      </div>
    </div>
  );
}

export function DocumentDetailPage() {
  const { slug = "" } = useParams();
  const data = useVaultData();
  const [citationQuery, setCitationQuery] = useState("");
  const item = data.documents.find((entry) => entry.slug === slug);

  useEffect(() => {
    if (item) void recordRecentView("document", item.id, item.title, item.slug);
  }, [item]);

  if (!item)
    return (
      <EmptyState
        description="This document is not available in the current site index. Try the document catalog or the research hub for nearby guides."
        title="Document not found"
      />
    );

  const source = data.sources.find((entry) => entry.id === item.sourceId);
  const topics = data.topics.filter((entry) => item.topicIds.includes(entry.id));
  const peptides = data.peptides.filter((entry) => item.relatedEntityIds.includes(entry.id));
  const citations = data.sourceCitations.filter((citation) => citation.entityType === "document" && citation.entityId === item.id);
  const importedPackLabel = item.importMeta?.packLabel;
  const importedPackTags = item.importMeta?.packTags ?? [];
  const originalSourceUrl = item.importMeta?.detailUrl;
  const sourceListingUrl = item.importMeta?.listUrl;
  const localFileUrl = item.localPath ? toFileUrl(item.localPath) : null;
  const filteredCitations = useMemo(() => {
    const query = citationQuery.trim().toLowerCase();
    return citations
      .filter((citation) => {
        if (!query) return true;
        const haystack = `${citation.label} ${citation.section ?? ""} ${citation.excerpt}`.toLowerCase();
        return haystack.includes(query);
      })
      .sort((left, right) => {
        if (typeof left.page === "number" && typeof right.page === "number") {
          return left.page - right.page;
        }
        return left.label.localeCompare(right.label);
      });
  }, [citationQuery, citations]);

  const citationStats = useMemo(() => {
    const pageCitations = citations.filter((citation) => typeof citation.page === "number");
    const sections = new Set(citations.map((citation) => citation.section).filter(Boolean));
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
      <Breadcrumbs items={[{ label: "Documents", href: "/documents" }, { label: item.title }]} />
      <section className="panel p-6">
        <div className="eyebrow">{item.fileName}</div>
        <h1 className="mt-3 text-4xl font-semibold text-white">{item.title}</h1>
        <p className="mt-4 text-sm leading-7 text-slate-300">{item.summary}</p>
      </section>
      <div className="grid gap-8 xl:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-6">
          <section className="panel space-y-4 p-6">
            <h2 className="section-title">Extracted text preview</h2>
            <p className="text-sm leading-7 text-slate-300 whitespace-pre-wrap">{item.extractedText}</p>
          </section>
          {citations.length ? (
            <section className="space-y-4">
              <div className="panel space-y-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="section-title">Source citations</h2>
                    <p className="mt-2 text-sm text-slate-400">
                      Relevant passages from this document that the site can reference when answering related questions.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.18em] text-slate-400">
                    <div className="rounded-full border border-white/10 px-3 py-2">
                      {citationStats.total} passages
                    </div>
                    {citationStats.sections ? (
                      <div className="rounded-full border border-white/10 px-3 py-2">
                        {citationStats.sections} sections
                      </div>
                    ) : null}
                    {citationStats.pageRange ? (
                      <div className="rounded-full border border-white/10 px-3 py-2">
                        {citationStats.pageRange}
                      </div>
                    ) : null}
                  </div>
                </div>
                <input
                  className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
                  onChange={(event) => setCitationQuery(event.target.value)}
                  placeholder="Filter citations by section, page, or excerpt"
                  value={citationQuery}
                />
              </div>
              {filteredCitations.length ? (
                <div className="grid gap-4">
                  {filteredCitations.map((citation) => (
                    <SourceCitationCard citation={citation} key={citation.id} />
                  ))}
                </div>
              ) : (
                <div className="rounded-3xl border border-dashed border-white/10 p-6 text-sm text-slate-400">
                  No passages matched that filter.
                </div>
              )}
            </section>
          ) : null}
        </div>
        <div className="space-y-6">
          {source ? <div className="panel p-5"><div className="eyebrow">Source</div><div className="mt-3 text-lg font-semibold text-white">{source.name}</div><div className="mt-2 text-sm text-slate-300">{source.shortDescription}</div></div> : null}
          {item.importMeta ? (
            <div className="panel space-y-4 p-5">
              <div className="eyebrow">Origin</div>
              <div className="space-y-2 text-sm text-slate-300">
                <div>
                  Source site: <span className="text-white">{item.importMeta.sourceSite}</span>
                </div>
                {importedPackLabel ? (
                  <div>
                    Reading lane: <span className="text-white">{importedPackLabel}</span>
                  </div>
                ) : null}
                {item.importMeta.bundleLabel ? (
                  <div>
                    Bundle: <span className="text-white">{item.importMeta.bundleLabel}</span>
                  </div>
                ) : null}
              </div>
              {(originalSourceUrl || sourceListingUrl || localFileUrl) ? (
                <div className="flex flex-wrap gap-2">
                  {originalSourceUrl ? (
                    <a
                      className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-cyan-300"
                      href={originalSourceUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      Open original source
                    </a>
                  ) : null}
                  {sourceListingUrl ? (
                    <a
                      className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-cyan-300"
                      href={sourceListingUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      Open source listing
                    </a>
                  ) : null}
                  {localFileUrl ? (
                    <a
                      className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-cyan-300"
                      href={localFileUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      Open local file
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
              {importedPackTags.length ? (
                <div className="flex flex-wrap gap-2">
                  {importedPackTags.map((tag) => (
                    <div className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] uppercase tracking-[0.18em] text-slate-300" key={tag}>
                      {tag}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
          {item.localPath ? <div className="panel p-5"><div className="eyebrow">Local path</div><div className="mt-3 break-all text-sm text-slate-300">{item.localPath}</div></div> : null}
          {topics.length ? <div className="space-y-4"><h2 className="section-title">Topics</h2><div className="grid gap-4">{topics.map((topic) => <TopicCard key={topic.id} topic={topic} />)}</div></div> : null}
          {peptides.length ? <div className="space-y-4"><h2 className="section-title">Related compounds</h2><div className="grid gap-4">{peptides.map((peptide) => <PeptideCard key={peptide.id} peptide={peptide} preview={getPeptidePresentation(data, peptide)} />)}</div></div> : null}
        </div>
      </div>
    </div>
  );
}
