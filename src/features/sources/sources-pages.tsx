import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AssistantChatPanel } from "@/components/assistant-chat-panel";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ArticleCard, DocumentCard, PeptideCard, SourceCard, TopicCard, TranscriptCard } from "@/components/cards";
import { EmptyState } from "@/components/empty-state";
import { NoteEditor } from "@/components/note-editor";
import { ResearchWorkbenchHeader } from "@/components/research-workbench-header";
import { SourceCitationCard } from "@/components/source-citation-card";
import { useVaultData } from "@/hooks/use-vault-data";
import { recordRecentView } from "@/lib/actions";
import { getLinkedContentCounts, getSourceImportSummary } from "@/lib/catalog";

const INITIAL_VISIBLE_SOURCES = 18;
const LOAD_MORE_SOURCES = 18;

export function SourcesPage() {
  const data = useVaultData();
  const [params, setParams] = useSearchParams();
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_SOURCES);
  const query = params.get("q") ?? "";
  const type = params.get("type") ?? "";
  const mode = params.get("mode") ?? "";
  const packTag = params.get("packTag") ?? "";
  const featured = params.get("featured") === "true";
  const importedOnly = params.get("imported") === "true";
  const packMappedOnly = params.get("packs") === "true";
  const citationsOnly = params.get("citations") === "true";
  const sort = params.get("sort") ?? "featured";
  const sourceImportSummaries = useMemo(
    () => new Map(data.sources.map((item) => [item.id, getSourceImportSummary(data, item.id)])),
    [data],
  );
  const packTagOptions = useMemo(
    () =>
      [...new Set(data.sources.flatMap((item) => sourceImportSummaries.get(item.id)?.packTags ?? []))].sort(
        (left, right) => left.localeCompare(right),
      ),
    [data.sources, sourceImportSummaries],
  );

  const sources = useMemo(
    () =>
      data.sources
        .filter((item) => {
          const linkedCounts = getLinkedContentCounts(data, item.id);
          const importSummary = sourceImportSummaries.get(item.id) ?? {
            importedRecords: 0,
            citationChunks: 0,
            packs: [],
            packTags: [],
          };
          const matchesQuery =
            !query ||
            `${item.name} ${item.description} ${item.tags.join(" ")}`
              .toLowerCase()
              .includes(query.toLowerCase());
          return (
            matchesQuery &&
            (!type || item.type === type) &&
            (!mode || item.contentModes.includes(mode as never)) &&
            (!packTag || importSummary.packTags.includes(packTag)) &&
            (!featured || item.featured) &&
            (!importedOnly || importSummary.importedRecords > 0) &&
            (!packMappedOnly || importSummary.packs.length > 0) &&
            (!citationsOnly || importSummary.citationChunks > 0) &&
            linkedCounts.compounds >= 0
          );
        })
        .sort((a, b) => {
          if (sort === "coverage") {
            const left = getLinkedContentCounts(data, a.id);
            const right = getLinkedContentCounts(data, b.id);
            return (
              right.articles +
              right.documents +
              right.transcripts -
              (left.articles + left.documents + left.transcripts)
            );
          }
          if (sort === "citations") {
            const left = data.sourceCitations.filter((citation) => citation.sourceId === a.id).length;
            const right = data.sourceCitations.filter((citation) => citation.sourceId === b.id).length;
            return right - left;
          }
          if (sort === "imported") {
            return (
              (sourceImportSummaries.get(b.id)?.importedRecords ?? 0) -
              (sourceImportSummaries.get(a.id)?.importedRecords ?? 0)
            );
          }
          if (sort === "packs") {
            return (
              (sourceImportSummaries.get(b.id)?.packs.length ?? 0) -
              (sourceImportSummaries.get(a.id)?.packs.length ?? 0)
            );
          }
          return Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name);
        }),
    [
      citationsOnly,
      data,
      featured,
      importedOnly,
      mode,
      packMappedOnly,
      packTag,
      query,
      sort,
      sourceImportSummaries,
      type,
    ],
  );

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_SOURCES);
  }, [citationsOnly, featured, importedOnly, mode, packMappedOnly, packTag, query, sort, sources.length, type]);

  const visibleSources = useMemo(() => sources.slice(0, visibleCount), [sources, visibleCount]);
  const hasMoreSources = visibleSources.length < sources.length;

  return (
    <div className="space-y-6">
      <ResearchWorkbenchHeader
        description="Deep provenance view for checking where research came from, how much content is linked to each source, and which collections pull from it. Most users can stay in Research unless they need origin-level inspection."
        eyebrow="Source provenance"
        title="Sources"
      />
      <div className="grid gap-6 xl:grid-cols-[0.8fr_2fr]">
        <div className="panel sticky top-24 h-fit space-y-4 p-5">
          <input
            className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
            onChange={(event) =>
              setParams((current) => {
                current.set("q", event.target.value);
                return current;
              })
            }
            placeholder="Search sources"
            value={query}
          />
          <select
            className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
            onChange={(event) =>
              setParams((current) => {
                if (event.target.value) current.set("type", event.target.value);
                else current.delete("type");
                return current;
              })
            }
            value={type}
          >
            <option value="">All source types</option>
            {[...new Set(data.sources.map((item) => item.type))].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
            onChange={(event) =>
              setParams((current) => {
                if (event.target.value) current.set("mode", event.target.value);
                else current.delete("mode");
                return current;
              })
            }
            value={mode}
          >
            <option value="">All content modes</option>
            {[...new Set(data.sources.flatMap((item) => item.contentModes))].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
            onChange={(event) =>
              setParams((current) => {
                if (event.target.value) current.set("sort", event.target.value);
                else current.delete("sort");
                return current;
              })
            }
            value={sort}
          >
            <option value="featured">Sort by featured</option>
            <option value="coverage">Sort by linked coverage</option>
            <option value="citations">Sort by citation chunks</option>
            <option value="imported">Sort by imported records</option>
            <option value="packs">Sort by curated collections</option>
          </select>
          <select
            className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
            onChange={(event) =>
              setParams((current) => {
                if (event.target.value) current.set("packTag", event.target.value);
                else current.delete("packTag");
                return current;
              })
            }
            value={packTag}
          >
            <option value="">All collection themes</option>
            {packTagOptions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-3 text-sm text-slate-300">
            <input
              checked={featured}
              onChange={(event) =>
                setParams((current) => {
                  if (event.target.checked) current.set("featured", "true");
                  else current.delete("featured");
                  return current;
                })
              }
              type="checkbox"
            />
            Featured only
          </label>
          <label className="flex items-center gap-3 text-sm text-slate-300">
            <input
              checked={importedOnly}
              onChange={(event) =>
                setParams((current) => {
                  if (event.target.checked) current.set("imported", "true");
                  else current.delete("imported");
                  return current;
                })
              }
              type="checkbox"
            />
            Imported only
          </label>
          <label className="flex items-center gap-3 text-sm text-slate-300">
            <input
              checked={packMappedOnly}
              onChange={(event) =>
                setParams((current) => {
                  if (event.target.checked) current.set("packs", "true");
                  else current.delete("packs");
                  return current;
                })
              }
              type="checkbox"
            />
            Collection mapped only
          </label>
          <label className="flex items-center gap-3 text-sm text-slate-300">
            <input
              checked={citationsOnly}
              onChange={(event) =>
                setParams((current) => {
                  if (event.target.checked) current.set("citations", "true");
                  else current.delete("citations");
                  return current;
                })
              }
              type="checkbox"
            />
            Citation activity only
          </label>
        </div>
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs uppercase tracking-[0.18em] text-slate-300">
              Showing {visibleSources.length} of {sources.length}
            </span>
          </div>
          {sources.length ? (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visibleSources.map((source) => (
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
              {hasMoreSources ? (
                <div className="mt-5 flex justify-center">
                  <button
                    className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] px-5 text-sm font-medium text-white transition hover:bg-white/[0.08]"
                    onClick={() => setVisibleCount((current) => current + LOAD_MORE_SOURCES)}
                    type="button"
                  >
                    Load more sources
                  </button>
                </div>
              ) : null}
            </>
          ) : (
            <EmptyState description="Try a broader query or clear some filters." title="No sources matched" />
          )}
        </div>
      </div>
    </div>
  );
}

export function SourceDetailPage() {
  const { slug = "" } = useParams();
  const data = useVaultData();
  const source = data.sources.find((item) => item.slug === slug);

  useEffect(() => {
    if (source) void recordRecentView("source", source.id, source.name, source.slug);
  }, [source]);

  if (!source) {
    return (
      <EmptyState description="This source is missing from the registry." title="Source not found" />
    );
  }

  const articles = data.articles.filter((item) => item.sourceId === source.id);
  const documents = data.documents.filter((item) => item.sourceId === source.id);
  const transcripts = data.transcripts.filter((item) => item.sourceId === source.id);
  const topics = data.topics.filter(
    (topic) =>
      articles.some((item) => item.topicIds.includes(topic.id)) ||
      documents.some((item) => item.topicIds.includes(topic.id)) ||
      transcripts.some((item) => item.topicIds.includes(topic.id)),
  );
  const peptides = data.peptides.filter((item) => item.sourceIds.includes(source.id));
  const citations = data.sourceCitations.filter((citation) => citation.sourceId === source.id);
  const importedArticles = articles.filter((item) => item.importMeta);
  const importedTranscripts = transcripts.filter((item) => item.importMeta);
  const importedDocuments = documents.filter((item) => item.importMeta);
  const linkedCounts = getLinkedContentCounts(data, source.id);
  const importSummary = getSourceImportSummary(data, source.id);
  const primaryPack = importSummary.packs[0];

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Sources", href: "/internal/sources" }, { label: source.name }]} />
      <section className="panel p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="eyebrow">{source.type}</div>
            <h1 className="mt-3 text-4xl font-semibold text-white">{source.name}</h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300">{source.description}</p>
          </div>
          {source.baseUrl ? (
            <a
              className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white"
              href={source.baseUrl}
              rel="noreferrer"
              target="_blank"
            >
              Open source site
            </a>
          ) : null}
        </div>
      </section>

      <div className="grid gap-8 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-8">
          <div className="space-y-4">
            <h2 className="section-title">Articles</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {articles.map((item) => (
                <ArticleCard article={item} key={item.id} />
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <h2 className="section-title">Documents</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {documents.map((item) => (
                <DocumentCard document={item} key={item.id} />
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <h2 className="section-title">Transcripts</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {transcripts.map((item) => (
                <TranscriptCard key={item.id} transcript={item} />
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <h2 className="section-title">Topics</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {topics.map((item) => (
                <TopicCard key={item.id} topic={item} />
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <h2 className="section-title">Related compounds</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {peptides.map((item) => (
                <PeptideCard key={item.id} peptide={item} />
              ))}
            </div>
          </div>
          <NoteEditor entityId={source.id} entityType="source" notes={data.notes} />
        </div>
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="panel space-y-2 p-5">
              <div className="eyebrow">Coverage</div>
              <div className="text-3xl font-semibold text-white">
                {linkedCounts.articles + linkedCounts.documents + linkedCounts.transcripts}
              </div>
              <div className="text-sm text-slate-400">Linked records in the site knowledge graph</div>
            </div>
            <div className="panel space-y-2 p-5">
              <div className="eyebrow">Citation chunks</div>
              <div className="text-3xl font-semibold text-white">{citations.length}</div>
              <div className="text-sm text-slate-400">Grounded retrieval passages tied to this source</div>
            </div>
          </div>
          <div className="panel space-y-4 p-5">
            <div className="eyebrow">Source metadata</div>
            <div className="space-y-2 text-sm text-slate-300">
              <div>
                Trust/context: <span className="text-white">{source.trustLevel}</span>
              </div>
              <div>
                Evidence style: <span className="text-white">{source.evidenceStyle}</span>
              </div>
              <div>
                Modes: <span className="text-white">{source.contentModes.join(", ")}</span>
              </div>
              <div>
                Imported records: <span className="text-white">{importedArticles.length + importedDocuments.length + importedTranscripts.length}</span>
              </div>
              <div>
                Curated collections: <span className="text-white">{importSummary.packs.length}</span>
              </div>
            </div>
          </div>
          {importSummary.packs.length ? (
            <div className="panel space-y-4 p-5">
              <div className="eyebrow">Curated collection coverage</div>
              {importSummary.packTags.length ? (
                <div className="flex flex-wrap gap-2">
                  {importSummary.packTags.map((tag) => (
                    <div className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] uppercase tracking-[0.18em] text-slate-300" key={tag}>
                      {tag}
                    </div>
                  ))}
                </div>
              ) : null}
              <div className="space-y-3">
                {importSummary.packs.slice(0, 6).map((pack) => (
                  <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4" key={pack.id}>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium text-white">{pack.label}</div>
                        <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-400">
                          {pack.count} imported records from this source
                        </div>
                      </div>
                      <Link className="text-sm text-cyan-300" to={`/internal/collections/${pack.id}`}>
                        Open
                      </Link>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-3">
                      <Link className="text-sm text-cyan-300" to={`/assistant?pack=${pack.id}`}>
                        Ask assistant
                      </Link>
                      <Link className="text-sm text-cyan-300" to={`/articles?pack=${pack.id}&source=${source.id}`}>
                        Collection articles
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          <AssistantChatPanel
            articles={data.articles}
            documents={data.documents}
            initialScope="selected-sources"
            messages={data.chatMessages}
            notes={data.notes}
            peptides={data.peptides}
            selectedPackId={primaryPack?.id}
            selectedSourceId={source.id}
            sessions={data.chatSessions}
            sourceCitations={data.sourceCitations}
            sources={data.sources}
            transcripts={data.transcripts}
          />
          <div className="panel space-y-4 p-5">
            <div className="eyebrow">Citation activity</div>
            <div className="space-y-3">
              {citations.slice(0, 8).map((citation) => (
                <SourceCitationCard citation={citation} key={citation.id} />
              ))}
              {!citations.length ? (
                <div className="text-sm text-slate-400">
                  Citations will appear here as imported content links back to the source.
                </div>
              ) : null}
              {citations.length > 8 ? (
                <div className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-slate-400">
                  Showing 8 of {citations.length} citation chunks for this source.
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
