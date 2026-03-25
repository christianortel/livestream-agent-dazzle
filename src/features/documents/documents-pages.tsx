import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AssistantChatPanel } from "@/components/assistant-chat-panel";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { DocumentCard, PeptideCard, TopicCard } from "@/components/cards";
import { EmptyState } from "@/components/empty-state";
import { NoteEditor } from "@/components/note-editor";
import { ResearchWorkbenchHeader } from "@/components/research-workbench-header";
import { SourceCitationCard } from "@/components/source-citation-card";
import { useVaultData } from "@/hooks/use-vault-data";
import { recordRecentView } from "@/lib/actions";
import { formatCitationPageRange } from "@/lib/utils";

const IngestionPipelinePanel = lazy(() =>
  import("@/components/ingestion-pipeline-panel").then((module) => ({
    default: module.IngestionPipelinePanel,
  })),
);
const UploadImportPanel = lazy(() =>
  import("@/components/upload-import-panel").then((module) => ({
    default: module.UploadImportPanel,
  })),
);

const INITIAL_VISIBLE_DOCUMENTS = 18;
const LOAD_MORE_DOCUMENTS = 18;

export function DocumentsPage() {
  const data = useVaultData();
  const [params, setParams] = useSearchParams();
  const [showIntakeWorkspace, setShowIntakeWorkspace] = useState(false);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_DOCUMENTS);
  const query = params.get("q") ?? "";
  const source = params.get("source") ?? "";
  const pack = params.get("pack") ?? "";
  const packTag = params.get("packTag") ?? "";
  const importedOnly = params.get("imported") === "true";
  const packOptions = useMemo(
    () =>
      [
        ...new Map(
          data.documents
            .filter((item) => item.importMeta?.packId && item.importMeta.packLabel)
            .map((item) => [item.importMeta?.packId as string, { id: item.importMeta?.packId as string, label: item.importMeta?.packLabel as string }]),
        ).values(),
      ].sort((left, right) => left.label.localeCompare(right.label)),
    [data.documents],
  );
  const packTagOptions = useMemo(
    () =>
      [...new Set(data.documents.flatMap((item) => item.importMeta?.packTags ?? []))]
        .filter(Boolean)
        .sort((left, right) => left.localeCompare(right)),
    [data.documents],
  );
  const items = useMemo(
    () =>
      data.documents.filter(
        (item) =>
          (!query ||
            `${item.title} ${item.summary} ${item.extractedText}`
              .toLowerCase()
              .includes(query.toLowerCase())) &&
          (!source || item.sourceId === source) &&
          (!pack || item.importMeta?.packId === pack) &&
          (!packTag || (item.importMeta?.packTags ?? []).includes(packTag)) &&
          (!importedOnly || Boolean(item.importMeta)),
      ),
    [data.documents, importedOnly, pack, packTag, query, source],
  );
  const visibleCitationCount = data.sourceCitations.filter((citation) =>
    items.some((item) => citation.entityType === "document" && citation.entityId === item.id),
  ).length;
  const packMappedCount = items.filter((item) => item.importMeta?.packId).length;

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_DOCUMENTS);
  }, [importedOnly, items.length, pack, packTag, query, source]);

  const visibleItems = useMemo(() => items.slice(0, visibleCount), [items, visibleCount]);
  const hasMoreItems = visibleItems.length < items.length;

  return (
    <div className="space-y-8">
      <ResearchWorkbenchHeader
        description="Deep document library for PDFs, guides, protocols, and structured long-form references. Start in Research for the public overview, then use this page when you want the full document filters."
        eyebrow="Deep document library"
        title="Documents"
      >
        <Link className="text-sm text-cyan-300" to="/packs">
          Open curated collections
        </Link>
        <button
          className="text-sm text-slate-300 transition hover:text-white"
          onClick={() => setShowIntakeWorkspace((current) => !current)}
          type="button"
        >
          {showIntakeWorkspace ? "Hide import tools" : "Open import tools"}
        </button>
      </ResearchWorkbenchHeader>
      {showIntakeWorkspace ? (
        <Suspense
          fallback={
            <div className="panel p-5 text-sm text-slate-400">Loading ingestion workspace.</div>
          }
        >
          <div className="space-y-8">
            <IngestionPipelinePanel jobs={data.ingestionJobs} />
            <UploadImportPanel sources={data.sources} />
          </div>
        </Suspense>
      ) : (
        <div className="panel flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <div className="eyebrow">Import tools</div>
            <div className="mt-2 text-sm text-slate-300">
              File intake, curated collection loading, and bulk import tools stay tucked away until
              you need them.
            </div>
          </div>
          <button
            className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white transition hover:bg-white/10"
            onClick={() => setShowIntakeWorkspace(true)}
            type="button"
          >
            Open import tools
          </button>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">Visible docs</div>
          <div className="text-2xl font-semibold text-white">{items.length}</div>
          <div className="text-sm text-slate-400">Documents in the current view</div>
        </div>
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">Imported</div>
          <div className="text-2xl font-semibold text-white">
            {items.filter((item) => item.importMeta).length}
          </div>
          <div className="text-sm text-slate-400">Visible documents with import provenance</div>
        </div>
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">Pack mapped</div>
          <div className="text-2xl font-semibold text-white">{packMappedCount}</div>
          <div className="text-sm text-slate-400">Visible documents tied to curated packs</div>
        </div>
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">Citation chunks</div>
          <div className="text-2xl font-semibold text-white">{visibleCitationCount}</div>
          <div className="text-sm text-slate-400">Grounded document chunks in this view</div>
        </div>
      </div>
      <div className="grid gap-6 xl:grid-cols-[0.8fr_2fr]">
        <div className="panel sticky top-24 h-fit space-y-4 p-5">
          <input className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setParams((current) => { current.set("q", event.target.value); return current; })} placeholder="Search documents" value={query} />
          <select className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setParams((current) => { if (event.target.value) current.set("source", event.target.value); else current.delete("source"); return current; })} value={source}>
            <option value="">All sources</option>
            {data.sources.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <select className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setParams((current) => { if (event.target.value) current.set("pack", event.target.value); else current.delete("pack"); return current; })} value={pack}>
            <option value="">All curated packs</option>
            {packOptions.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
          <select className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setParams((current) => { if (event.target.value) current.set("packTag", event.target.value); else current.delete("packTag"); return current; })} value={packTag}>
            <option value="">All pack themes</option>
            {packTagOptions.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <label className="flex items-center gap-3 text-sm text-slate-300">
            <input checked={importedOnly} onChange={(event) => setParams((current) => { if (event.target.checked) current.set("imported", "true"); else current.delete("imported"); return current; })} type="checkbox" />
            Imported only
          </label>
          <button
            className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200 transition hover:bg-white/10"
            onClick={() => setParams(new URLSearchParams())}
            type="button"
          >
            Clear filters
          </button>
        </div>
        <div>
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
            <EmptyState description="Try broader filters or open import tools when you want to add more files." title="No documents matched" />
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

  if (!item) return <EmptyState description="This document is not available in the vault." title="Document not found" />;

  const source = data.sources.find((entry) => entry.id === item.sourceId);
  const topics = data.topics.filter((entry) => item.topicIds.includes(entry.id));
  const peptides = data.peptides.filter((entry) => item.relatedEntityIds.includes(entry.id));
  const citations = data.sourceCitations.filter((citation) => citation.entityType === "document" && citation.entityId === item.id);
  const importedPackId = item.importMeta?.packId;
  const importedPackLabel = item.importMeta?.packLabel;
  const importedPackTags = item.importMeta?.packTags ?? [];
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
                      This document is indexed into smaller local evidence chunks for search and assistant retrieval.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.18em] text-slate-400">
                    <div className="rounded-full border border-white/10 px-3 py-2">
                      {citationStats.total} chunks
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
                  No citation chunks matched that filter.
                </div>
              )}
            </section>
          ) : null}
          <NoteEditor entityId={item.id} entityType="document" notes={data.notes} />
        </div>
        <div className="space-y-6">
          {source ? <div className="panel p-5"><div className="eyebrow">Source</div><div className="mt-3 text-lg font-semibold text-white">{source.name}</div><div className="mt-2 text-sm text-slate-300">{source.shortDescription}</div></div> : null}
          {item.importMeta ? (
            <div className="panel space-y-4 p-5">
              <div className="eyebrow">Import provenance</div>
              <div className="space-y-2 text-sm text-slate-300">
                <div>
                  Source site: <span className="text-white">{item.importMeta.sourceSite}</span>
                </div>
                {importedPackLabel ? (
                  <div>
                    Curated pack: <span className="text-white">{importedPackLabel}</span>
                  </div>
                ) : null}
                {item.importMeta.bundleLabel ? (
                  <div>
                    Bundle: <span className="text-white">{item.importMeta.bundleLabel}</span>
                  </div>
                ) : null}
              </div>
              {importedPackTags.length ? (
                <div className="flex flex-wrap gap-2">
                  {importedPackTags.map((tag) => (
                    <div className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] uppercase tracking-[0.18em] text-slate-300" key={tag}>
                      {tag}
                    </div>
                  ))}
                </div>
              ) : null}
              <div className="flex flex-wrap gap-3">
                {importedPackId ? (
                  <Link className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white" to={`/packs/${importedPackId}`}>
                    Open pack detail
                  </Link>
                ) : null}
                {importedPackId ? (
                  <Link className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white" to={`/assistant?pack=${importedPackId}`}>
                    Ask assistant in pack
                  </Link>
                ) : null}
              </div>
            </div>
          ) : null}
          {item.localPath ? <div className="panel p-5"><div className="eyebrow">Local path</div><div className="mt-3 break-all text-sm text-slate-300">{item.localPath}</div></div> : null}
          {topics.length ? <div className="space-y-4"><h2 className="section-title">Topics</h2><div className="grid gap-4">{topics.map((topic) => <TopicCard key={topic.id} topic={topic} />)}</div></div> : null}
          {peptides.length ? <div className="space-y-4"><h2 className="section-title">Related compounds</h2><div className="grid gap-4">{peptides.map((peptide) => <PeptideCard key={peptide.id} peptide={peptide} />)}</div></div> : null}
          <AssistantChatPanel articles={data.articles} documents={data.documents} initialScope="documents" messages={data.chatMessages} notes={data.notes} peptides={data.peptides} selectedPackId={importedPackId} sessions={data.chatSessions} sourceCitations={data.sourceCitations} sources={data.sources} transcripts={data.transcripts} />
        </div>
      </div>
    </div>
  );
}
