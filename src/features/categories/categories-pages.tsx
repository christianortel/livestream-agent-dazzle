import { Activity, ArrowRight, BrainCircuit, BookOpenText, Sparkles } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArticleCard,
  CategoryCard,
  DocumentCard,
  PeptideCard,
  TopicCard,
  TranscriptCard,
} from "@/components/cards";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useVaultData } from "@/hooks/use-vault-data";
import { recordRecentView } from "@/lib/actions";
import { getLinkedContentCounts, getPackCoverageForRecords, getPeptidePresentation, getSourceImportSummary } from "@/lib/catalog";

function getCategoryRecordCount(
  data: ReturnType<typeof useVaultData>,
  categoryId: string,
) {
  return (
    data.peptides.filter((item) => item.categoryIds.includes(categoryId)).length +
    data.articles.filter((item) => item.categoryIds.includes(categoryId)).length +
    data.documents.filter((item) => item.categoryIds.includes(categoryId)).length +
    data.transcripts.filter((item) =>
      item.relatedPeptideIds.some((peptideId) =>
        data.peptides.some((peptide) => peptide.id === peptideId && peptide.categoryIds.includes(categoryId)),
      ),
    ).length
  );
}

export function CategoriesPage() {
  const data = useVaultData();

  const categorySummaries = useMemo(
    () =>
      data.categories.map((category) => {
        const peptides = data.peptides.filter((item) => item.categoryIds.includes(category.id));
        const articles = data.articles.filter((item) => item.categoryIds.includes(category.id));
        const documents = data.documents.filter((item) => item.categoryIds.includes(category.id));
        const transcripts = data.transcripts.filter((item) =>
          item.relatedPeptideIds.some((peptideId) => peptides.some((peptide) => peptide.id === peptideId)),
        );

        return {
          category,
          peptides,
          recordCount: peptides.length + articles.length + documents.length + transcripts.length,
          imageUrls: peptides
            .slice(0, 3)
            .map((peptide) => getPeptidePresentation(data, peptide).displayImageUrl)
            .filter(Boolean) as string[],
        };
      }),
    [data],
  );

  const featuredCategories = categorySummaries.filter((item) => item.category.featured).slice(0, 4);
  const topCategories = [...categorySummaries]
    .sort((left, right) => right.recordCount - left.recordCount)
    .slice(0, 3);

  return (
    <div className="space-y-8">
      <section className="panel space-y-5 p-6">
        <div className="eyebrow">Category explorer</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <h1 className="text-4xl font-semibold text-white">Categories</h1>
            <p className="max-w-4xl text-sm leading-7 text-slate-300">
              Browse compounds and research by goal: recovery, growth hormone support, endocrine
              function, metabolic support, cosmetic applications, immune signaling, and broader
              performance themes.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/peptides">
              <Button variant="secondary">Browse compounds</Button>
            </Link>
            <Link to="/research">
              <Button variant="ghost">Open research</Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {featuredCategories.map(({ category, recordCount, imageUrls }) => (
          <CategoryCard category={category} count={recordCount} imageUrls={imageUrls} key={category.id} />
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <div>
            <div className="eyebrow">All categories</div>
            <h2 className="section-title">Choose the branch you want to explore</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {categorySummaries.map(({ category, recordCount, imageUrls }) => (
              <CategoryCard category={category} count={recordCount} imageUrls={imageUrls} key={category.id} />
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <Card className="space-y-4 p-5">
            <div className="flex items-center gap-2 text-white">
              <Sparkles className="h-4 w-4 text-cyan-300" />
              <h3 className="text-lg font-semibold">Why categories matter</h3>
            </div>
            <div className="space-y-3 text-sm leading-7 text-slate-300">
              <p>Categories make it easier to start with an outcome instead of memorizing every compound name.</p>
              <p>Each category brings compounds, related topics, and supporting reading into one place.</p>
              <p>The goal is to help users move from “I care about recovery or thyroid” to the right compounds and evidence faster.</p>
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <div>
              <div className="eyebrow">Most active right now</div>
              <h3 className="text-lg font-semibold text-white">High-coverage categories</h3>
            </div>
            <div className="space-y-3">
              {topCategories.map(({ category, peptides, recordCount }) => (
                <Link
                  className="block rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:bg-white/[0.06]"
                  key={category.id}
                  to={`/categories/${category.slug}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-white">{category.name}</div>
                      <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                        {recordCount} linked records
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-500" />
                  </div>
                  {peptides.length ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {peptides.slice(0, 3).map((peptide) => (
                        <Badge key={peptide.id} variant="muted">
                          {peptide.name}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}

export function CategoryDetailPage() {
  const { slug = "" } = useParams();
  const data = useVaultData();
  const category = data.categories.find((item) => item.slug === slug);

  useEffect(() => {
    if (category) void recordRecentView("category", category.id, category.name, category.slug);
  }, [category]);

  if (!category) {
    return (
      <EmptyState
        description="This category is missing from the current knowledge base."
        title="Category not found"
      />
    );
  }

  const peptides = data.peptides.filter((item) => item.categoryIds.includes(category.id));
  const peptideIds = new Set(peptides.map((item) => item.id));
  const articles = data.articles.filter((item) => item.categoryIds.includes(category.id));
  const documents = data.documents.filter((item) => item.categoryIds.includes(category.id));
  const transcripts = data.transcripts.filter((item) =>
    item.relatedPeptideIds.some((peptideId) => peptideIds.has(peptideId)),
  );
  const topics = data.topics.filter((topic) =>
    peptides.some((item) => item.topicIds.includes(topic.id)),
  );
  const relatedCategories = [...data.categories]
    .filter((item) => item.id !== category.id)
    .map((item) => {
      const sharedPeptides = data.peptides.filter(
        (peptide) =>
          peptide.categoryIds.includes(item.id) &&
          peptide.topicIds.some((topicId) => topics.some((topic) => topic.id === topicId)),
      ).length;
      return { category: item, sharedPeptides };
    })
    .sort((left, right) => right.sharedPeptides - left.sharedPeptides || Number(right.category.featured) - Number(left.category.featured))
    .slice(0, 4);
  const importedRecords = [...articles, ...documents, ...transcripts].filter((item) => item.importMeta);
  const packCoverage = getPackCoverageForRecords(data, importedRecords);
  const primaryPack = packCoverage[0];
  const sourceIds = new Set<string>();
  for (const peptide of peptides) {
    for (const sourceId of peptide.sourceIds) sourceIds.add(sourceId);
  }
  for (const record of [...articles, ...documents, ...transcripts]) {
    if (record.sourceId) sourceIds.add(record.sourceId);
  }
  const sources = data.sources.filter((source) => sourceIds.has(source.id));
  const sourceImportSummaries = new Map(
    sources.map((source) => [source.id, getSourceImportSummary(data, source.id)]),
  );
  const creatorSources = sources
    .filter((source) =>
      ["youtube-channel", "article-library", "clinic", "website", "community"].includes(source.type),
    )
    .sort((left, right) => {
      const leftImported = sourceImportSummaries.get(left.id)?.importedRecords ?? 0;
      const rightImported = sourceImportSummaries.get(right.id)?.importedRecords ?? 0;
      if (rightImported !== leftImported) return rightImported - leftImported;
      const leftCounts = getLinkedContentCounts(data, left.id);
      const rightCounts = getLinkedContentCounts(data, right.id);
      const leftLinked = leftCounts.articles + leftCounts.documents + leftCounts.transcripts;
      const rightLinked = rightCounts.articles + rightCounts.documents + rightCounts.transcripts;
      if (rightLinked !== leftLinked) return rightLinked - leftLinked;
      return Number(right.featured) - Number(left.featured);
    });
  const referenceSources = sources.filter((source) => !creatorSources.some((item) => item.id === source.id));
  const featuredPeptides = peptides.slice(0, 4).map((peptide) => ({
    peptide,
    preview: getPeptidePresentation(data, peptide),
  }));
  const categoryVisuals = featuredPeptides
    .map(({ preview }) => preview.displayImageUrl)
    .filter(Boolean) as string[];
  const relatedReading = [...articles, ...documents, ...transcripts]
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .slice(0, 6);

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: "Categories", href: "/categories" }, { label: category.name }]} />

      <section className={`panel bg-gradient-to-br ${category.color} p-6`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-4">
            <div className="eyebrow">Category</div>
            <h1 className="text-4xl font-semibold text-white">{category.name}</h1>
            <p className="text-sm leading-7 text-slate-100">{category.description}</p>
            <div className="flex flex-wrap gap-2">
              <Badge variant="default">{peptides.length} compounds</Badge>
              <Badge variant="muted">{topics.length} topics</Badge>
              <Badge variant="muted">{articles.length + documents.length + transcripts.length} research items</Badge>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {primaryPack ? (
              <Link to={`/assistant?pack=${primaryPack.id}`}>
                <Button variant="secondary">Ask assistant in best pack</Button>
              </Link>
            ) : (
              <Link to="/assistant">
                <Button variant="secondary">Ask assistant</Button>
              </Link>
            )}
            <Link to={`/peptides?category=${category.id}`}>
              <Button variant="ghost">Browse category compounds</Button>
            </Link>
          </div>
        </div>
        {categoryVisuals.length ? (
          <div className="mt-6 grid gap-3 md:grid-cols-4">
            {categoryVisuals.slice(0, 4).map((imageUrl, index) => (
              <div
                className="flex h-36 items-center justify-center overflow-hidden rounded-[1.5rem] border border-white/10 bg-slate-950/35 p-3 backdrop-blur"
                key={`${imageUrl}-${index}`}
              >
                <img
                  alt={`${category.name} compound visual ${index + 1}`}
                  className="max-h-full w-auto object-contain opacity-95 drop-shadow-[0_16px_30px_rgba(0,0,0,0.45)]"
                  src={imageUrl}
                />
              </div>
            ))}
          </div>
        ) : null}
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Compounds</div>
          <div className="text-2xl font-semibold text-white">{peptides.length}</div>
          <div className="text-sm text-slate-400">Profiles linked to this category</div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Reading</div>
          <div className="text-2xl font-semibold text-white">{articles.length + documents.length + transcripts.length}</div>
          <div className="text-sm text-slate-400">Articles, guides, and transcript-backed items</div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Topics</div>
          <div className="text-2xl font-semibold text-white">{topics.length}</div>
          <div className="text-sm text-slate-400">Themes connected to these compounds</div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Research sets</div>
          <div className="text-2xl font-semibold text-white">{packCoverage.length}</div>
          <div className="text-sm text-slate-400">Focused imported research touching this theme</div>
        </Card>
      </section>

      {featuredPeptides.length ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">Compounds in this category</div>
              <h2 className="section-title">Start with the key peptides</h2>
            </div>
            <Link className="text-sm text-cyan-300" to={`/peptides?category=${category.id}`}>
              View all compounds
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {featuredPeptides.map(({ peptide, preview }) => (
              <PeptideCard key={peptide.id} peptide={peptide} preview={preview} />
            ))}
          </div>
        </section>
      ) : null}

      {creatorSources.length ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">Creator and expert coverage</div>
              <h2 className="section-title">Who talks about this category publicly</h2>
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
                      <Badge key={tag} variant="muted">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  <div className="text-sm text-slate-400">
                    {hasLiveCoverage
                      ? `${linkedRecords} linked records • ${summary?.citationChunks ?? 0} citations • ${counts.compounds} linked compounds`
                      : "Tracked as a public-facing source lane for future category coverage."}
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

      <section className="grid gap-8 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-white">
            <Activity className="h-4 w-4 text-cyan-300" />
            <h2 className="section-title">Related topics</h2>
          </div>
          {topics.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {topics.slice(0, 6).map((item) => (
                <TopicCard key={item.id} topic={item} />
              ))}
            </div>
          ) : (
            <EmptyState
              description="This category does not yet have linked topic clusters."
              title="No related topics yet"
            />
          )}
        </div>

        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-2 text-white">
            <BrainCircuit className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Use the assistant on this theme</h3>
          </div>
          <div className="space-y-3 text-sm leading-7 text-slate-300">
            <p>
              Category pages are the fastest way to move from a goal like recovery, growth hormone
              support, or endocrine function into the right compounds and reading.
            </p>
            <p>
              If you want the assistant to stay closer to the strongest imported research on this
              theme, launch it from the best matching research set.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {primaryPack ? (
              <Link to={`/assistant?pack=${primaryPack.id}`}>
                <Button variant="secondary">Ask in focused research</Button>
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
      </section>

      {relatedReading.length ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">Related reading</div>
              <h2 className="section-title">Studies, guides, and creator coverage</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/research">
              Open research hub
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {relatedReading.map((item) => {
              if ("bodyText" in item) return <ArticleCard article={item} key={item.id} />;
              if ("extractedText" in item) return <DocumentCard document={item} key={item.id} />;
              return <TranscriptCard key={item.id} transcript={item} />;
            })}
          </div>
        </section>
      ) : null}

      {packCoverage.length ? (
        <section className="space-y-4">
          <div className="flex items-center gap-4">
            <div>
              <div className="eyebrow">Focused research</div>
              <h2 className="section-title">Research sets connected to this category</h2>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {packCoverage.slice(0, 6).map((pack) => (
              <Card className="space-y-4 p-5" key={pack.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-white">{pack.label}</div>
                    <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                      {pack.recordCount} records / {pack.citationCount} citations
                    </div>
                  </div>
                  <BookOpenText className="h-4 w-4 text-cyan-300" />
                </div>
                {pack.tags.length ? (
                  <div className="flex flex-wrap gap-2">
                    {pack.tags.slice(0, 3).map((tag) => (
                      <Badge key={tag} variant="muted">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                ) : null}
                <div className="flex flex-wrap gap-3">
                  <Link className="text-sm text-cyan-300" to={`/assistant?pack=${pack.id}`}>
                    Ask assistant
                  </Link>
                  <Link className="text-sm text-cyan-300" to={`/articles?pack=${pack.id}&category=${category.id}`}>
                    Focused articles
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="eyebrow">Nearby categories</div>
            <h2 className="section-title">Keep exploring related areas</h2>
          </div>
          <Link className="text-sm text-cyan-300" to="/categories">
            All categories
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {relatedCategories.map(({ category: item }) => (
            <CategoryCard
              category={item}
              count={getCategoryRecordCount(data, item.id)}
              imageUrls={data.peptides
                .filter((peptide) => peptide.categoryIds.includes(item.id))
                .slice(0, 3)
                .map((peptide) => getPeptidePresentation(data, peptide).displayImageUrl)
                .filter(Boolean) as string[]}
              key={item.id}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
