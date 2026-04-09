import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PeptideCard, TopicCard, TranscriptCard } from "@/components/cards";
import { EmptyState } from "@/components/empty-state";
import { ReadingPriorityPanel } from "@/components/reading-priority-panel";
import { ResearchWorkbenchHeader } from "@/components/research-workbench-header";
import { SourceCitationCard } from "@/components/source-citation-card";
import { useVaultData } from "@/hooks/use-vault-data";
import { recordRecentView } from "@/lib/actions";
import { getPeptidePresentation } from "@/lib/catalog";
import { sortTranscripts } from "@/lib/reading";

const INITIAL_VISIBLE_TRANSCRIPTS = 18;
const LOAD_MORE_TRANSCRIPTS = 18;

function pluralize(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

export function TranscriptsPage() {
  const data = useVaultData();
  const [params, setParams] = useSearchParams();
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_TRANSCRIPTS);
  const query = params.get("q") ?? "";
  const source = params.get("source") ?? "";
  const topic = params.get("topic") ?? "";
  const track = params.get("track") ?? "";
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
            `${item.title} ${item.summary} ${item.transcriptText} ${item.channelName}`
              .toLowerCase()
              .includes(normalizedQuery)) &&
          (!source || item.sourceId === source) &&
          (!topic || item.topicIds.includes(topic)) &&
          (!track || transcriptTrack === track) &&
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
    linkedOnly,
    query,
    sort,
    source,
    topic,
    track,
  ]);

  const visibleStats = useMemo(() => {
    const linked = items.filter((item) => item.relatedPeptideIds.length > 0).length;
    const citations = items.reduce((sum, item) => sum + (citationCounts.get(item.id) ?? 0), 0);
    const sourced = items.filter((item) => item.importMeta || item.sourceId).length;
    return { sourced, linked, citations };
  }, [citationCounts, items]);
  const recommendedItems = useMemo(
    () =>
      sortTranscripts(items, data.sources, citationCounts)
        .slice(0, 4)
        .map((item) => ({
          id: item.id,
          title: item.title,
          summary: item.summary,
          href: `/transcripts/${item.slug}`,
          kindLabel: "Transcript",
          metaLabel: item.channelName ? `${item.channelName} transcript` : "Transcript reading",
          reason: [
            (citationCounts.get(item.id) ?? 0) > 0
              ? `${pluralize(citationCounts.get(item.id) ?? 0, "supporting passage")}`
              : null,
            item.relatedPeptideIds.length > 0
              ? `${pluralize(item.relatedPeptideIds.length, "linked compound")}`
              : null,
            data.sources.find((entry) => entry.id === item.sourceId)?.name ?? item.channelName,
          ]
            .filter(Boolean)
            .slice(0, 3)
            .join(" • "),
          chips: [...item.tags.slice(0, 2)],
        })),
    [citationCounts, data.sources, items],
  );

  const trackOptions = [
    { value: "", label: "All tracks" },
    { value: "youtube", label: "YouTube transcripts" },
    { value: "vigorous-steve", label: "Vigorous Steve" },
    { value: "mpmd", label: "MPMD" },
    { value: "other", label: "Other sources" },
  ];

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_TRANSCRIPTS);
  }, [
    citationsOnly,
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
        description="Browse timestamp-aware interviews, podcasts, video transcripts, and creator commentary. Use this page when you want to search and sort the transcript catalog directly."
        eyebrow="Transcript catalog"
        title="Transcripts"
      />
      <div className="grid gap-6 xl:grid-cols-[0.8fr_2fr]">
        <div className="panel space-y-4 p-5 xl:sticky xl:top-24 xl:h-fit">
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
          <select className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setParams((current) => { if (event.target.value) current.set("sort", event.target.value); else current.delete("sort"); return current; })} value={sort}>
            <option value="recent">Sort by most recent</option>
            <option value="citations">Sort by supporting passages</option>
            <option value="linked">Sort by linked compounds</option>
            <option value="channel">Sort by channel</option>
            <option value="title">Sort by title</option>
          </select>
          <label className="flex items-center gap-3 text-sm text-slate-300"><input checked={linkedOnly} onChange={(event) => setParams((current) => { if (event.target.checked) current.set("linked", "true"); else current.delete("linked"); return current; })} type="checkbox" />Linked compounds only</label>
          <label className="flex items-center gap-3 text-sm text-slate-300"><input checked={citationsOnly} onChange={(event) => setParams((current) => { if (event.target.checked) current.set("citations", "true"); else current.delete("citations"); return current; })} type="checkbox" />Supporting passages only</label>
        </div>
        <div>
          {recommendedItems.length ? (
            <div className="mb-6">
              <ReadingPriorityPanel
                browseHref="/research?view=creator-insights"
                browseLabel="Open creator-insights hub"
                description="Start with the transcript that carries the strongest public signal first, then move through the next creator reads in order instead of treating the catalog like a flat dump."
                eyebrow="Start here"
                items={recommendedItems}
                title="Best starting reading in this transcript view"
              />
            </div>
          ) : null}
          <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Visible results</div>
              <div className="text-2xl font-semibold text-white">{items.length}</div>
              <div className="text-sm text-slate-400">Transcripts matching the current filters</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">With source context</div>
              <div className="text-2xl font-semibold text-white">{visibleStats.sourced}</div>
                <div className="text-sm text-slate-400">Visible transcripts with source context</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Linked compounds</div>
              <div className="text-2xl font-semibold text-white">{visibleStats.linked}</div>
              <div className="text-sm text-slate-400">Visible transcripts mapped into compound pages</div>
            </div>
            <div className="panel space-y-2 p-4">
              <div className="eyebrow">Supporting passages</div>
              <div className="text-2xl font-semibold text-white">{visibleStats.citations}</div>
              <div className="text-sm text-slate-400">Timestamp-aware passages indexed in this view</div>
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
            <EmptyState
              description="Try a broader search, clear a filter, or go back to research to browse creator lanes and transcript-backed reading."
              title="No transcripts matched"
            />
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

  if (!item)
    return (
      <EmptyState
        description="This transcript is not available in the current site index. Try the transcript catalog or the research hub for nearby creator material."
        title="Transcript not found"
      />
    );

  const source = data.sources.find((entry) => entry.id === item.sourceId);
  const topics = data.topics.filter((entry) => item.topicIds.includes(entry.id));
  const peptides = data.peptides.filter((entry) => item.relatedPeptideIds.includes(entry.id));
  const citations = data.sourceCitations.filter((citation) => citation.entityId === item.id);
  const importedPackLabel = item.importMeta?.packLabel;
  const importedPackTags = item.importMeta?.packTags ?? [];
  const originalSourceUrl = item.importMeta?.detailUrl ?? item.sourceUrl;
  const sourceListingUrl = item.importMeta?.listUrl ?? source?.baseUrl;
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
        </div>
        <div className="space-y-6">
          {source || item.importMeta ? (
            <div className="panel space-y-3 p-5">
              <div className="eyebrow">Origin</div>
              {source ? (
                <div className="space-y-2">
                  <div className="text-lg font-semibold text-white">{source.name}</div>
                  <div className="text-sm text-slate-300">{source.shortDescription}</div>
                </div>
              ) : null}
              <div className="text-sm text-slate-300">{item.importMeta?.sourceSite ?? item.platform}</div>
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
              {(originalSourceUrl || sourceListingUrl) ? (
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
            </div>
          ) : null}
          {topics.length ? <div className="space-y-4"><h2 className="section-title">Topics</h2><div className="grid gap-4">{topics.map((topic) => <TopicCard key={topic.id} topic={topic} />)}</div></div> : null}
          {peptides.length ? <div className="space-y-4"><h2 className="section-title">Related compounds</h2><div className="grid gap-4">{peptides.map((peptide) => <PeptideCard key={peptide.id} peptide={peptide} preview={getPeptidePresentation(data, peptide)} />)}</div></div> : null}
          {citations.length ? (
            <div className="panel space-y-4 p-5">
              <div className="eyebrow">Citations</div>
              <p className="text-sm text-slate-400">
                Timestamp-aware passages from this transcript that the site can reference when answering related questions.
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
                  No passages matched that filter.
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
