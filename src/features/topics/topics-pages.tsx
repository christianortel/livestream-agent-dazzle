import { useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArticleCard,
  DocumentCard,
  PeptideCard,
  TopicCard,
  TranscriptCard,
} from "@/components/cards";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
      <EmptyState description="This topic is missing from the current site index." title="Topic not found" />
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
  const sourceIds = new Set<string>();
  for (const peptide of peptides) {
    for (const sourceId of peptide.sourceIds) sourceIds.add(sourceId);
  }
  for (const record of [...articles, ...documents, ...transcripts]) {
    if (record.sourceId) sourceIds.add(record.sourceId);
  }
  const sources = data.sources.filter((source) => sourceIds.has(source.id));
  const importedRecords = [...articles, ...documents, ...transcripts].filter((item) => item.importMeta);
  const packCoverage = getPackCoverageForRecords(data, importedRecords);
  const primaryPack = packCoverage[0];
  const sourceImportSummaries = useMemo(
    () =>
      new Map(
        sources.map((source) => [source.id, getSourceImportSummary(data, source.id)]),
      ),
    [data, sources],
  );
  const creatorSources = useMemo(
    () =>
      sources
        .filter((source) =>
          ["youtube-channel", "article-library", "clinic", "website", "community"].includes(source.type),
        )
        .sort((left, right) => {
          const leftImported = sourceImportSummaries.get(left.id)?.importedRecords ?? 0;
          const rightImported = sourceImportSummaries.get(right.id)?.importedRecords ?? 0;
          if (rightImported !== leftImported) return rightImported - leftImported;
          const leftLinked = getLinkedContentCounts(data, left.id).articles + getLinkedContentCounts(data, left.id).documents + getLinkedContentCounts(data, left.id).transcripts;
          const rightLinked = getLinkedContentCounts(data, right.id).articles + getLinkedContentCounts(data, right.id).documents + getLinkedContentCounts(data, right.id).transcripts;
          if (rightLinked !== leftLinked) return rightLinked - leftLinked;
          return Number(right.featured) - Number(left.featured);
        }),
    [data, sourceImportSummaries, sources],
  );
  const referenceSources = useMemo(
    () =>
      sources.filter((source) => !creatorSources.some((item) => item.id === source.id)),
    [creatorSources, sources],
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
                Ask assistant in focused collection
              </Link>
              <Link className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 px-4 py-3 text-sm text-cyan-100" to={`/articles?pack=${primaryPack.id}&topic=${topic.id}`}>
                Open focused reading
              </Link>
            </div>
          ) : null}
        </div>
      </section>
      {packCoverage.length ? (
        <section className="panel space-y-4 p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">Focused research</div>
              <h2 className="text-lg font-semibold text-white">Relevant research collections</h2>
            </div>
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
                  <div className="text-sm text-cyan-300">Focused set</div>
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
                    Focused articles
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
      {creatorSources.length ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">Creator and expert voices</div>
              <h2 className="section-title">Who shapes this topic publicly</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/research?view=creator-insights">
              Open creator insights
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {creatorSources.map((source) => {
              const counts = getLinkedContentCounts(data, source.id);
              const summary = sourceImportSummaries.get(source.id);
              const linkedRecords = counts.articles + counts.documents + counts.transcripts;
              const hasLiveCoverage = linkedRecords > 0 || (summary?.importedRecords ?? 0) > 0;
              return (
                <Card className="space-y-4 p-5" key={source.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="eyebrow">{hasLiveCoverage ? "Live coverage" : "Expansion target"}</div>
                      <h3 className="text-lg font-semibold text-white">{source.name}</h3>
                    </div>
                    <div className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-slate-300">
                      {source.type.replace(/-/g, " ")}
                    </div>
                  </div>
                  <p className="text-sm leading-7 text-slate-300">{source.shortDescription}</p>
                  <div className="flex flex-wrap gap-2">
                    {source.tags.slice(0, 4).map((tag) => (
                      <div className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-slate-300" key={tag}>
                        {tag}
                      </div>
                    ))}
                  </div>
                  <div className="text-sm text-slate-400">
                    {hasLiveCoverage
                      ? `${linkedRecords} linked records • ${summary?.citationChunks ?? 0} citations • ${counts.compounds} linked compounds`
                      : "Tracked as a public-facing source lane for future topic coverage."}
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Link className="text-sm text-cyan-300" to="/assistant">
                      Ask assistant
                    </Link>
                    {source.baseUrl ? (
                      <a className="text-sm text-slate-300" href={source.baseUrl} rel="noreferrer" target="_blank">
                        Visit source
                      </a>
                    ) : null}
                  </div>
                </Card>
              );
            })}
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
        <Card className="space-y-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="eyebrow">Topic workflow</div>
              <h2 className="text-2xl font-semibold text-white">Keep digging from this theme</h2>
            </div>
          </div>
          <div className="space-y-3 text-sm leading-7 text-slate-300">
            <p>Use topic pages to move from a question to compounds, supporting reading, and the main public voices discussing that area.</p>
            <p>When imported research exists, the best matching collection gives the assistant a tighter evidence boundary for the same theme.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {primaryPack ? (
              <Link to={`/assistant?pack=${primaryPack.id}`}>
                <Button variant="secondary">Ask in focused collection</Button>
              </Link>
            ) : (
              <Link to="/assistant">
                <Button variant="secondary">Ask assistant</Button>
              </Link>
            )}
            <Link to="/research">
              <Button variant="ghost">Open research</Button>
            </Link>
          </div>
          {referenceSources.length ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-sm font-semibold text-white">Reference and catalog context</div>
              <div className="mt-2 text-sm leading-7 text-slate-300">
                {referenceSources.map((source) => source.name).join(", ")}
              </div>
            </div>
          ) : null}
        </Card>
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
    </div>
  );
}
