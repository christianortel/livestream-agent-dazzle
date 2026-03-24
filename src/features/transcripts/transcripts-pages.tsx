import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AssistantChatPanel } from "@/components/assistant-chat-panel";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PeptideCard, TopicCard, TranscriptCard } from "@/components/cards";
import { EmptyState } from "@/components/empty-state";
import { NoteEditor } from "@/components/note-editor";
import { ResearchWorkbenchHeader } from "@/components/research-workbench-header";
import { SourceCitationCard } from "@/components/source-citation-card";
import { useVaultData } from "@/hooks/use-vault-data";
import { recordRecentView } from "@/lib/actions";

const INITIAL_VISIBLE_TRANSCRIPTS = 18;
const LOAD_MORE_TRANSCRIPTS = 18;

export function TranscriptsPage() {
  const data = useVaultData();
  const [params, setParams] = useSearchParams();
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_TRANSCRIPTS);
  const query = params.get("q") ?? "";
  const source = params.get("source") ?? "";
  const topic = params.get("topic") ?? "";
  const track = params.get("track") ?? "";
  const pack = params.get("pack") ?? "";
  const packTag = params.get("packTag") ?? "";
  const importedOnly = params.get("imported") === "true";
  const linkedOnly = params.get("linked") === "true";
  const citationsOnly = params.get("citations") === "true";
  const sort = params.get("sort") ?? "recent";

  const citationCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const citation of data.sourceCitations) {
      if (citation.entityType !== "transcript") continue;
      counts.set(citation.entityId, (counts.get(citation.entityId) ?? 0) + 1);
    }
    return counts;
  }, [data.sourceCitations]);

  const packOptions = useMemo(
    () =>
      [
        ...new Map(
          data.transcripts
            .filter((item) => item.importMeta?.packId && item.importMeta?.packLabel)
            .map((item) => [item.importMeta?.packId as string, { id: item.importMeta?.packId as string, label: item.importMeta?.packLabel as string }]),
        ).values(),
      ].sort((left, right) => left.label.localeCompare(right.label)),
    [data.transcripts],
  );

  const packTagOptions = useMemo(
    () =>
      [...new Set(data.transcripts.flatMap((item) => item.importMeta?.packTags ?? []))]
        .filter(Boolean)
        .sort((left, right) => left.localeCompare(right)),
    [data.transcripts],
  );

  const items = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return data.transcripts
      .filter((item) => {
        const sourceRecord = data.sources.find((entry) => entry.id === item.sourceId);
        const transcriptTrack =
          item.platform.toLowerCase().includes("youtube") || sourceRecord?.type === "youtube-channel"
            ? "youtube"
            : sourceRecord?.slug === "vigorous-steve"
              ? "vigorous-steve"
              : sourceRecord?.slug === "more-plates-more-dates"
                ? "mpmd"
                : "other";
        return (
          (!normalizedQuery ||
            `${item.title} ${item.summary} ${item.transcriptText} ${item.channelName} ${item.importMeta?.notes ?? ""}`
              .toLowerCase()
              .includes(normalizedQuery)) &&
          (!source || item.sourceId === source) &&
          (!topic || item.topicIds.includes(topic)) &&
          (!track || transcriptTrack === track) &&
          (!pack || item.importMeta?.packId === pack) &&
          (!packTag || (item.importMeta?.packTags ?? []).includes(packTag)) &&
          (!importedOnly || Boolean(item.importMeta)) &&
          (!linkedOnly || item.relatedPeptideIds.length > 0) &&
          (!citationsOnly || (citationCounts.get(item.id) ?? 0) > 0)
        );
      })
      .sort((left, right) => {
        if (sort === "title") return left.title.localeCompare(right.title);
        if (sort === "channel") return left.channelName.localeCompare(right.channelName);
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
    citationsOnly,
    data.sources,
    data.transcripts,
    importedOnly,
    linkedOnly,
    query,
    sort,
    source,
    topic,
    track,
    pack,
    packTag,
  ]);

  const visibleStats = useMemo(() => {
    const imported = items.filter((item) => item.importMeta).length;
    const packMapped = items.filter((item) => item.importMeta?.packId).length;
    const linked = items.filter((item) => item.relatedPeptideIds.length > 0).length;
    const citations = items.reduce((sum, item) => sum + (citationCounts.get(item.id) ?? 0), 0);
    return { imported, packMapped, linked, citations };
  }, [citationCounts, items]);

  const trackOptions = [
    { value: "", label: "All tracks" },
    { value: "youtube", label: "YouTube transcripts" },
    { value: "vigorous-steve", label: "Vigorous Steve" },
    { value: "mpmd", label: "MPMD" },
    { value: "other", label: "Other imports" },
  ];

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_TRANSCRIPTS);
  }, [
    citationsOnly,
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
        description="Advanced transcript workbench for timestamp-aware listening material, imported channel sweeps, and compound-linked media evidence. Use Research for the overview, then stay here when you need the transcript-specific controls."
        eyebrow="Advanced research workbench"
        title="Transcripts"
      />
      <div className="grid gap-6 xl:grid-cols-[0.8fr_2fr]">
        <div className="panel sticky top-24 h-fit space-y-4 p-5">
          <input className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setParams((current) => { current.set("q", event.target.value); return current; })} placeholder="Search transcripts" value={query} />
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
            <option value="channel">Sort by channel</option>
            <option value="title">Sort by title</option>
          </select>
          <label className="flex items-center gap-3 text-sm text-slate-300"><input checked={importedOnly} onChange={(event) => setParams((current) => { if (event.target.checked) current.set("imported", "true"); else current.delete("imported"); return current; })} type="checkbox" />Imported only</label>
          <label className="flex items-center gap-3 text-sm text-slate-300"><input checked={linkedOnly} onChange={(event) => setParams((current) => { if (event.target.checked) current.set("linked", "true"); else current.delete("linked"); return current; })} type="checkbox" />Linked compounds only</label>
          <label className="flex items-center gap-3 text-sm text-slate-300"><input checked={citationsOnly} onChange={(event) => setParams((current) => { if (event.target.checked) current.set("citations", "true"); else current.delete("citations"); return current; })} type="checkbox" />Citation chunks only</label>
        </div>
        <div>
          <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Visible results</div>
              <div className="text-2xl font-semibold text-white">{items.length}</div>
              <div className="text-sm text-slate-400">Transcripts matching the current filters</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Imported</div>
              <div className="text-2xl font-semibold text-white">{visibleStats.imported}</div>
              <div className="text-sm text-slate-400">Records with import provenance</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Pack mapped</div>
              <div className="text-2xl font-semibold text-white">{visibleStats.packMapped}</div>
              <div className="text-sm text-slate-400">Visible transcripts loaded from curated packs</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Linked compounds</div>
              <div className="text-2xl font-semibold text-white">{visibleStats.linked}</div>
              <div className="text-sm text-slate-400">Visible transcripts mapped into the vault graph</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Citation chunks</div>
              <div className="text-2xl font-semibold text-white">{visibleStats.citations}</div>
              <div className="text-sm text-slate-400">Timestamp-aware retrieval passages in this view</div>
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
                  <TranscriptCard key={item.id} transcript={item} />
                ))}
              </div>
              {hasMoreItems ? (
                <div className="mt-5 flex justify-center">
                  <button
                    className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] px-5 text-sm font-medium text-white transition hover:bg-white/[0.08]"
                    onClick={() => setVisibleCount((current) => current + LOAD_MORE_TRANSCRIPTS)}
                    type="button"
                  >
                    Load more transcripts
                  </button>
                </div>
              ) : null}
            </>
          ) : (
            <EmptyState description="Import or add transcript text to search it locally." title="No transcripts matched" />
          )}
        </div>
      </div>
    </div>
  );
}

export function TranscriptDetailPage() {
  const { slug = "" } = useParams();
  const data = useVaultData();
  const [citationQuery, setCitationQuery] = useState("");
  const item = data.transcripts.find((entry) => entry.slug === slug);

  useEffect(() => {
    if (item) void recordRecentView("transcript", item.id, item.title, item.slug);
  }, [item]);

  if (!item) return <EmptyState description="This transcript is not available in the vault." title="Transcript not found" />;

  const source = data.sources.find((entry) => entry.id === item.sourceId);
  const topics = data.topics.filter((entry) => item.topicIds.includes(entry.id));
  const peptides = data.peptides.filter((entry) => item.relatedPeptideIds.includes(entry.id));
  const citations = data.sourceCitations.filter((citation) => citation.entityId === item.id);
  const importedPackId = item.importMeta?.packId;
  const importedPackLabel = item.importMeta?.packLabel;
  const importedPackTags = item.importMeta?.packTags ?? [];
  const filteredCitations = useMemo(() => {
    const query = citationQuery.trim().toLowerCase();
    return citations.filter((citation) => {
      if (!query) return true;
      const haystack = `${citation.label} ${citation.section ?? ""} ${citation.timestamp ?? ""} ${citation.excerpt}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [citationQuery, citations]);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Transcripts", href: "/transcripts" }, { label: item.title }]} />
      <section className="panel p-6">
        <div className="eyebrow">{item.channelName}</div>
        <h1 className="mt-3 text-4xl font-semibold text-white">{item.title}</h1>
        <p className="mt-4 text-sm leading-7 text-slate-300">{item.summary}</p>
      </section>
      <div className="grid gap-8 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <section className="panel space-y-4 p-6">
            <h2 className="section-title">Transcript text</h2>
            <p className="whitespace-pre-wrap text-sm leading-7 text-slate-300">{item.transcriptText}</p>
          </section>
          <NoteEditor entityId={item.id} entityType="transcript" notes={data.notes} />
        </div>
        <div className="space-y-6">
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
              {item.importMeta.detailUrl ? (
                <a className="text-sm text-cyan-300" href={item.importMeta.detailUrl} rel="noreferrer" target="_blank">
                  Open import detail
                </a>
              ) : null}
            </div>
          ) : null}
          {topics.length ? <div className="space-y-4"><h2 className="section-title">Topics</h2><div className="grid gap-4">{topics.map((topic) => <TopicCard key={topic.id} topic={topic} />)}</div></div> : null}
          {peptides.length ? <div className="space-y-4"><h2 className="section-title">Related compounds</h2><div className="grid gap-4">{peptides.map((peptide) => <PeptideCard key={peptide.id} peptide={peptide} />)}</div></div> : null}
          {citations.length ? (
            <div className="panel space-y-4 p-5">
              <div className="eyebrow">Citations</div>
              <p className="text-sm text-slate-400">
                Transcript imports are chunked into smaller timestamp-aware passages for grounded retrieval.
              </p>
              <input
                className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
                onChange={(event) => setCitationQuery(event.target.value)}
                placeholder="Filter citations by timestamp or excerpt"
                value={citationQuery}
              />
              {filteredCitations.length ? (
                <div className="space-y-3">{filteredCitations.map((citation) => <SourceCitationCard citation={citation} key={citation.id} />)}</div>
              ) : (
                <div className="rounded-3xl border border-dashed border-white/10 p-6 text-sm text-slate-400">
                  No citation chunks matched that filter.
                </div>
              )}
            </div>
          ) : null}
      <AssistantChatPanel articles={data.articles} documents={data.documents} initialScope="transcripts" messages={data.chatMessages} notes={data.notes} peptides={data.peptides} selectedPackId={importedPackId} sessions={data.chatSessions} sourceCitations={data.sourceCitations} sources={data.sources} transcripts={data.transcripts} />
        </div>
      </div>
    </div>
  );
}
