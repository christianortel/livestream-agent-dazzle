import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArticleCard,
  DocumentCard,
  PeptideCard,
  SourceCard,
  TopicCard,
  TranscriptCard,
} from "@/components/cards";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { useVaultData } from "@/hooks/use-vault-data";
import { recordRecentView } from "@/lib/actions";
import { getLinkedContentCounts, getPackCoverageForRecords, getSourceImportSummary } from "@/lib/catalog";

export function TopicsPage() {
  const data = useVaultData();
  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">Knowledge clusters</div>
        <h1 className="text-4xl font-semibold text-white">Topics</h1>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.topics.map((topic) => (
          <TopicCard key={topic.id} topic={topic} />
        ))}
      </div>
    </div>
  );
}

export function TopicDetailPage() {
  const { slug = "" } = useParams();
  const data = useVaultData();
  const topic = data.topics.find((item) => item.slug === slug);

  useEffect(() => {
    if (topic) void recordRecentView("topic", topic.id, topic.name, topic.slug);
  }, [topic]);

  if (!topic) {
    return (
      <EmptyState description="This topic is missing from the current vault." title="Topic not found" />
    );
  }

  const peptides = data.peptides.filter((item) => topic.relatedPeptideIds.includes(item.id));
  const articles = data.articles.filter(
    (item) => topic.relatedArticleIds.includes(item.id) || item.topicIds.includes(topic.id),
  );
  const documents = data.documents.filter(
    (item) => topic.relatedDocumentIds.includes(item.id) || item.topicIds.includes(topic.id),
  );
  const transcripts = data.transcripts.filter(
    (item) =>
      topic.relatedTranscriptIds.includes(item.id) || item.topicIds.includes(topic.id),
  );
  const notes = data.notes.filter((note) =>
    note.tags.some((tag) => topic.tags.includes(tag)),
  );
  const sources = data.sources.filter(
    (source) =>
      [...articles, ...documents, ...transcripts].some((item) => item.sourceId === source.id),
  );
  const importedRecords = [...articles, ...documents, ...transcripts].filter((item) => item.importMeta);
  const packCoverage = getPackCoverageForRecords(data, importedRecords);
  const primaryPack = packCoverage[0];
  const sourceImportSummaries = new Map(
    sources.map((source) => [source.id, getSourceImportSummary(data, source.id)]),
  );

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Topics", href: "/topics" }, { label: topic.name }]} />
      <section className="panel p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="eyebrow">Topic</div>
            <h1 className="mt-3 text-4xl font-semibold text-white">{topic.name}</h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300">{topic.description}</p>
          </div>
          {primaryPack ? (
            <div className="flex flex-wrap gap-3">
              <Link className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white" to={`/assistant?pack=${primaryPack.id}`}>
                Ask assistant in best pack
              </Link>
              <Link className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 px-4 py-3 text-sm text-cyan-100" to={`/packs/${primaryPack.id}`}>
                Open {primaryPack.label}
              </Link>
            </div>
          ) : null}
        </div>
      </section>
      {packCoverage.length ? (
        <section className="panel space-y-4 p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">Imported corpus</div>
              <h2 className="text-lg font-semibold text-white">Relevant curated packs</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/packs">
              Open pack explorer
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {packCoverage.slice(0, 6).map((pack) => (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={pack.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-white">{pack.label}</div>
                    <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                      {pack.recordCount} records / {pack.citationCount} citations
                    </div>
                  </div>
                  <Link className="text-sm text-cyan-300" to={`/packs/${pack.id}`}>
                    Open
                  </Link>
                </div>
                {pack.tags.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {pack.tags.slice(0, 3).map((tag) => (
                      <div className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-slate-300" key={tag}>
                        {tag}
                      </div>
                    ))}
                  </div>
                ) : null}
                <div className="mt-3 flex flex-wrap gap-3">
                  <Link className="text-sm text-cyan-300" to={`/assistant?pack=${pack.id}`}>
                    Ask assistant
                  </Link>
                  <Link className="text-sm text-cyan-300" to={`/articles?pack=${pack.id}&topic=${topic.id}`}>
                    Pack articles
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
      <div className="grid gap-8 xl:grid-cols-2">
        <div className="space-y-4">
          <h2 className="section-title">Related compounds</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {peptides.map((item) => (
              <PeptideCard key={item.id} peptide={item} />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <h2 className="section-title">Sources</h2>
          <div className="grid gap-4">
            {sources.map((source) => (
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
        </div>
      </div>
      <div className="grid gap-8 xl:grid-cols-3">
        <div className="space-y-4">
          <h2 className="section-title">Articles</h2>
          <div className="grid gap-4">
            {articles.map((item) => (
              <ArticleCard article={item} key={item.id} />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <h2 className="section-title">Documents</h2>
          <div className="grid gap-4">
            {documents.map((item) => (
              <DocumentCard document={item} key={item.id} />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <h2 className="section-title">Transcripts</h2>
          <div className="grid gap-4">
            {transcripts.map((item) => (
              <TranscriptCard key={item.id} transcript={item} />
            ))}
          </div>
        </div>
      </div>
      <div className="panel p-6">
        <div className="eyebrow">Topic-linked notes</div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {notes.map((note) => (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={note.id}>
              <div className="font-semibold text-white">{note.title}</div>
              <div className="mt-2 text-sm leading-7 text-slate-300">{note.body}</div>
            </div>
          ))}
          {!notes.length ? (
            <div className="text-sm text-slate-400">
              Tag notes with topic keywords to aggregate them here.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
