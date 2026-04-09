import { useEffect, useMemo } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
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
import {
  getPeptidePresentation,
  getLinkedContentCounts,
  getSourceImportSummary,
  getTopicLinkedPeptides,
} from "@/lib/catalog";
import { getTopicDestinationPath, hasDedicatedTopicDestination } from "@/lib/topic-routes";

export function TopicsPage() {
  const data = useVaultData();
  const coreSystemTopicSlugs = [
    "bloodwork-interpretation",
    "endocrine-axis-recovery",
    "metabolic-control-and-appetite",
    "recovery",
    "training",
    "cognition-focus-memory",
    "gh-axis-secretagogues",
    "sleep-stress-recovery-rhythm",
  ];
  const deepDiveTopicSlugs = [
    "anabolic-signaling-myostatin-igf",
    "appearance-aesthetics",
    "diet-phase-and-cutting",
    "estrogen-management",
    "fertility-support",
    "gut-inflammation-gi-repair",
    "immune-support-and-resilience",
    "insulin-sensitivity",
    "longevity",
    "nootropics",
    "ped-risk-protocols-harm-reduction",
    "pharmacology",
    "sexual-health-libido",
    "thyroid",
  ];
  const orderedTopics = useMemo(
    () =>
      [...data.topics].sort((left, right) => {
        const getPriorityScore = (topicId: string) => {
          if (topicId === "topic-appearance") return 14;
          if (topicId === "topic-sexual-health") return 13;
          if (topicId === "topic-cognition") return 12;
          if (topicId === "topic-bloodwork") return 11;
          if (topicId === "topic-endocrine") return 10;
          if (topicId === "topic-fertility") return 9;
          if (topicId === "topic-recovery") return 8;
          if (topicId === "topic-gh-axis") return 7;
          if (topicId === "topic-anabolic-signaling") return 6;
          if (topicId === "topic-metabolic") return 5;
          if (topicId === "topic-insulin") return 4;
          if (topicId === "topic-diet-phase") return 3;
          if (topicId === "topic-ped-education") return 2;
          if (topicId === "topic-immune-support" || topicId === "topic-gut-inflammation") return 1;
          return 0;
        };
        const priorityDelta = getPriorityScore(right.id) - getPriorityScore(left.id);
        if (priorityDelta !== 0) return priorityDelta;
        const featuredDelta = Number(right.featured) - Number(left.featured);
        if (featuredDelta !== 0) return featuredDelta;
        return left.name.localeCompare(right.name);
      }),
    [data.topics],
  );
  const topicMap = useMemo(
    () => new Map(orderedTopics.map((topic) => [topic.slug, topic])),
    [orderedTopics],
  );
  const coreSystemTopics = useMemo(
    () =>
      coreSystemTopicSlugs
        .map((slug) => topicMap.get(slug))
        .filter((topic): topic is (typeof orderedTopics)[number] => Boolean(topic)),
    [coreSystemTopicSlugs, topicMap],
  );
  const deepDiveTopics = useMemo(
    () =>
      deepDiveTopicSlugs
        .map((slug) => topicMap.get(slug))
        .filter((topic): topic is (typeof orderedTopics)[number] => Boolean(topic)),
    [deepDiveTopicSlugs, topicMap],
  );
  const groupedTopicSlugs = useMemo(
    () => new Set([...coreSystemTopicSlugs, ...deepDiveTopicSlugs]),
    [coreSystemTopicSlugs, deepDiveTopicSlugs],
  );
  const additionalTopics = useMemo(
    () => orderedTopics.filter((topic) => !groupedTopicSlugs.has(topic.slug)),
    [groupedTopicSlugs, orderedTopics],
  );
  const topicCompoundCounts = useMemo(
    () =>
      new Map(
        orderedTopics.map((topic) => [topic.id, getTopicLinkedPeptides(data, topic).length]),
      ),
    [data, orderedTopics],
  );

  return (
    <div className="space-y-6">
      <section className="panel space-y-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl">
            <div className="eyebrow">Education and system guides</div>
            <h1 className="mt-3 text-4xl font-semibold text-white">Browse the site by topic</h1>
            <p className="mt-4 text-sm leading-7 text-slate-300">
              These topic lanes are the fastest way to move from a body system or practical question
              into compounds, research, bloodwork context, and assistant follow-through without
              bouncing through generic browse pages.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link className="text-sm text-cyan-300" to="/research">
              Open research
            </Link>
            <Link className="text-sm text-cyan-300" to="/assistant">
              Ask assistant
            </Link>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="eyebrow">Core systems</div>
            <h2 className="section-title">Start with the main body-system lanes</h2>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {coreSystemTopics.map((topic) => (
            <TopicCard key={topic.id} linkedCount={topicCompoundCounts.get(topic.id)} topic={topic} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="eyebrow">Deep dives</div>
            <h2 className="section-title">Open the more specialized education lanes directly</h2>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {deepDiveTopics.map((topic) => (
            <TopicCard key={topic.id} linkedCount={topicCompoundCounts.get(topic.id)} topic={topic} />
          ))}
        </div>
      </section>

      {additionalTopics.length ? (
        <section className="space-y-4">
          <div>
            <div className="eyebrow">Additional browse angles</div>
            <h2 className="section-title">Remaining topic records</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {additionalTopics.map((topic) => (
              <TopicCard key={topic.id} linkedCount={topicCompoundCounts.get(topic.id)} topic={topic} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

export function TopicDetailPage() {
  const { slug = "" } = useParams();
  const data = useVaultData();
  const topic = data.topics.find((item) => item.slug === slug);

  if (hasDedicatedTopicDestination(slug)) {
    return <Navigate replace to={getTopicDestinationPath(slug)} />;
  }

  useEffect(() => {
    if (topic) void recordRecentView("topic", topic.id, topic.name, topic.slug);
  }, [topic]);

  if (!topic) {
    return (
      <EmptyState description="This topic is missing from the current site index." title="Topic not found" />
    );
  }

  const peptides = getTopicLinkedPeptides(data, topic);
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
  const creatorReadingCount = creatorSources.reduce((sum, source) => {
    const counts = getLinkedContentCounts(data, source.id);
    return sum + counts.articles + counts.documents + counts.transcripts;
  }, 0);
  const creatorCitationCount = creatorSources.reduce(
    (sum, source) => sum + (sourceImportSummaries.get(source.id)?.citationChunks ?? 0),
    0,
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
          <div className="flex flex-wrap gap-3">
            <Link className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white" to="/assistant">
              Ask assistant
            </Link>
            <Link className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 px-4 py-3 text-sm text-cyan-100" to="/research">
              Open research
            </Link>
          </div>
        </div>
      </section>
      <section className="panel space-y-4 p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="eyebrow">Topic snapshot</div>
            <h2 className="text-lg font-semibold text-white">Public coverage already connected to this theme</h2>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-2xl font-semibold text-white">{peptides.length}</div>
            <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">Related compounds</div>
            <div className="mt-2 text-sm leading-6 text-slate-300">Compounds already linked directly to this topic.</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-2xl font-semibold text-white">{articles.length + documents.length + transcripts.length}</div>
            <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">Reading items</div>
            <div className="mt-2 text-sm leading-6 text-slate-300">Studies, documents, and creator coverage attached to the theme.</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-2xl font-semibold text-white">{creatorSources.length}</div>
            <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">Creator lanes</div>
            <div className="mt-2 text-sm leading-6 text-slate-300">Public voices already discussing this topic directly.</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-2xl font-semibold text-white">{creatorCitationCount}</div>
            <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">Citation chunks</div>
            <div className="mt-2 text-sm leading-6 text-slate-300">Imported passages that can help the site and assistant answer from this topic.</div>
          </div>
        </div>
        {(creatorReadingCount || referenceSources.length) ? (
          <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-sm font-semibold text-white">Creator depth</div>
              <div className="mt-2 text-sm leading-7 text-slate-300">
                {creatorReadingCount} linked creator-side records are already available here, which keeps this topic page
                public-facing instead of forcing users into hidden library-style navigation.
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-sm font-semibold text-white">Reference context</div>
              <div className="mt-2 text-sm leading-7 text-slate-300">
                {referenceSources.length
                  ? referenceSources.map((source) => source.name).join(", ")
                  : "This topic is currently driven more by creator and linked reading coverage than by separate reference sources."}
              </div>
            </div>
          </div>
        ) : null}
      </section>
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
              <PeptideCard key={item.id} peptide={item} preview={getPeptidePresentation(data, item)} />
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
            <p>The public route should stay simple: compounds, reading, creator coverage, and assistant synthesis without dragging users into admin-only tooling.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/assistant">
              <Button variant="secondary">Ask assistant</Button>
            </Link>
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
