import { Activity, ArrowRight, BrainCircuit, Images, Sparkles } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArticleCard,
  CategoryCard,
  DocumentCard,
  PeptideCard,
  TopicCard,
  TranscriptCard,
  VendorLogoTile,
} from "@/components/cards";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useVaultData } from "@/hooks/use-vault-data";
import { recordRecentView } from "@/lib/actions";
import {
  getLinkedContentCounts,
  getPeptidePresentation,
  getSourceImportSummary,
  getTrendingPeptides,
} from "@/lib/catalog";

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

function getCategorySummary(
  data: ReturnType<typeof useVaultData>,
  category: ReturnType<typeof useVaultData>["categories"][number],
) {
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
  const sourceIds = new Set<string>();
  for (const peptide of peptides) {
    for (const sourceId of peptide.sourceIds) sourceIds.add(sourceId);
  }
  for (const item of [...articles, ...documents, ...transcripts]) {
    if (item.sourceId) sourceIds.add(item.sourceId);
  }

  const linkedVendorIds = new Set<string>();
  for (const peptide of peptides) {
    for (const vendorId of peptide.vendorIds ?? []) linkedVendorIds.add(vendorId);
  }

  const peptidePresentations = peptides.map((peptide) => ({
    peptide,
    preview: getPeptidePresentation(data, peptide),
  }));

  return {
    category,
    peptides,
    peptidePresentations,
    articles,
    documents,
    transcripts,
    topics,
    sourceCount: sourceIds.size,
    vendorCount: linkedVendorIds.size,
    readingCount: articles.length + documents.length + transcripts.length,
    recordCount: peptides.length + articles.length + documents.length + transcripts.length,
    imageUrls: peptidePresentations
      .map(({ preview }) => preview.displayImageUrl)
      .filter(Boolean)
      .slice(0, 3) as string[],
    topPeptideNames: peptides.slice(0, 3).map((peptide) => peptide.name),
  };
}

function sortCategorySummaries<T extends { category: { featured: boolean }; recordCount: number; peptides: unknown[] }>(
  items: T[],
) {
  return [...items].sort((left, right) => {
    const featuredDelta = Number(right.category.featured) - Number(left.category.featured);
    if (featuredDelta !== 0) return featuredDelta;
    if (right.recordCount !== left.recordCount) return right.recordCount - left.recordCount;
    return right.peptides.length - left.peptides.length;
  });
}

function matchesSpotlightKeyword(slug: string, name: string, terms: string[]) {
  return terms.some((term) => slug.includes(term) || name.includes(term));
}

function getAdjacentPeptidePresentations(
  data: ReturnType<typeof useVaultData>,
  directPeptides: ReturnType<typeof useVaultData>["peptides"],
  topics: ReturnType<typeof useVaultData>["topics"],
  limit = 6,
) {
  const directIds = new Set(directPeptides.map((item) => item.id));
  const relatedIds = new Set<string>();
  const topicIds = new Set(topics.map((item) => item.id));

  for (const peptide of directPeptides) {
    for (const relatedId of peptide.relatedPeptideIds) relatedIds.add(relatedId);
    for (const topicId of peptide.topicIds) topicIds.add(topicId);
  }

  return data.peptides
    .filter((peptide) => {
      if (directIds.has(peptide.id)) return false;
      const sharedTopics = peptide.topicIds.filter((topicId) => topicIds.has(topicId)).length;
      return sharedTopics > 0 || relatedIds.has(peptide.id);
    })
    .map((peptide) => {
      const preview = getPeptidePresentation(data, peptide);
      const sharedTopics = peptide.topicIds.filter((topicId) => topicIds.has(topicId)).length;
      const relatedScore = relatedIds.has(peptide.id) ? 2 : 0;
      const imageScore = preview.displayImageUrl ? 2 : 0;
      const featuredScore = peptide.featured ? 1 : 0;

      return {
        peptide,
        preview,
        score: sharedTopics * 3 + relatedScore + imageScore + featuredScore,
      };
    })
    .sort((left, right) => right.score - left.score || left.peptide.name.localeCompare(right.peptide.name))
    .slice(0, limit)
    .map(({ peptide, preview }) => ({ peptide, preview }));
}

export function CategoriesPage() {
  const data = useVaultData();
  const trendingPeptideFeed = useMemo(() => getTrendingPeptides(data, 3), [data]);
  const trendingPeptideCards = useMemo(
    () =>
      trendingPeptideFeed.items.map((peptide) => ({
        peptide,
        preview: getPeptidePresentation(data, peptide),
      })),
    [data, trendingPeptideFeed.items],
  );

  const categorySummaries = useMemo(
    () => sortCategorySummaries(data.categories.map((category) => getCategorySummary(data, category))),
    [data],
  );

  const featuredCategories = categorySummaries.slice(0, 6);
  const topCategories = [...categorySummaries]
    .sort((left, right) => right.recordCount - left.recordCount)
    .slice(0, 4);
  const specialtyCategories = categorySummaries
    .filter((item) => item.peptides.length < 6)
    .slice(0, 4);
  const readingRichCategories = categorySummaries
    .filter(
      (item) =>
        item.readingCount >= 4 &&
        (item.readingCount >= item.peptides.length || item.sourceCount >= 3),
    )
    .filter((item) => !topCategories.some((top) => top.category.id === item.category.id))
    .slice(0, 4);
  const totalReadingCount = categorySummaries.reduce((sum, item) => sum + item.readingCount, 0);
  const totalVisualCategories = categorySummaries.filter((item) => item.imageUrls.length > 0).length;

  const spotlightLanes = useMemo(() => {
    const assigned = new Set<string>();
    const definitions = [
      {
        title: "Performance, growth, training output, and hormone support",
        description:
          "The most bodybuilder-relevant lanes: GH, anabolic education, training-output reading, and performance compounds.",
        terms: [
          "growth-hormone-axis",
          "ped-education",
          "anabolic",
          "hormonal",
          "performance-conditioning",
        ],
      },
      {
        title: "Endocrine, fertility, and sexual health",
        description:
          "HPG-axis, fertility support, estrogen-context, neuroendocrine signaling, and libido-adjacent category lanes.",
        terms: ["endocrine-fertility", "fertility", "endocrine", "sexual", "libido"],
      },
      {
        title: "Bloodwork, markers, and troubleshooting",
        description:
          "Lab interpretation, endocrine markers, CBC/CMP review, and trend-based troubleshooting instead of single-marker panic.",
        terms: ["bloodwork-marker-review", "bloodwork", "marker-review", "labs"],
      },
      {
        title: "Recovery, tissue repair, and longevity",
        description:
          "Regeneration, sleep and stress support, gut/inflammation crossover, long-horizon resilience, and tissue-remodeling categories.",
        terms: [
          "recovery-healing",
          "sleep-stress-recovery-rhythm",
          "anti-inflammatory",
          "regeneration",
          "tissue-remodeling",
          "immune-longevity",
          "longevity",
          "bioregulator",
          "immune-modulation",
        ],
      },
      {
        title: "Metabolic, diet-phase, appearance, and specialty research",
        description:
          "Weight-loss, appetite control, thyroid/diet-phase friction, appearance-focused lanes, cognition, and specialty compound categories that round out the site.",
        terms: [
          "metabolic-regulation",
          "metabolic",
          "cosmetic-tanning",
          "thyroid-diet-phase",
          "cognition",
          "nootropic",
          "neuropeptide",
        ],
      },
    ];

    return definitions
      .map((definition) => {
        const categories = categorySummaries.filter((item) => {
          if (assigned.has(item.category.id)) return false;
          const slug = item.category.slug.toLowerCase();
          const name = item.category.name.toLowerCase();
          return matchesSpotlightKeyword(slug, name, definition.terms);
        });

        const chosen = categories.slice(0, 4);
        for (const item of chosen) assigned.add(item.category.id);

        return {
          ...definition,
          categories: chosen,
        };
      })
      .filter((lane) => lane.categories.length > 0);
  }, [categorySummaries]);

  const visualShelfPeptides = useMemo(() => {
    const seen = new Set<string>();
    const entries: Array<{
      categoryName: string;
      peptide: ReturnType<typeof getCategorySummary>["peptides"][number];
      preview: ReturnType<typeof getCategorySummary>["peptidePresentations"][number]["preview"];
    }> = [];

    for (const summary of categorySummaries) {
      for (const item of summary.peptidePresentations) {
        if (!item.preview.displayImageUrl || seen.has(item.peptide.id)) continue;
        seen.add(item.peptide.id);
        entries.push({
          categoryName: summary.category.name,
          peptide: item.peptide,
          preview: item.preview,
        });
        if (entries.length >= 6) return entries;
      }
    }

    return entries;
  }, [categorySummaries]);

  const streamlinedFeaturedCategories = categorySummaries.slice(0, 8);
  const streamlinedCategoryBrowseRows = categorySummaries.map(
    ({ category, recordCount, imageUrls, topPeptideNames }) => ({
      category,
      count: recordCount,
      imageUrls,
      highlights: topPeptideNames,
    }),
  );

  return (
    <div className="space-y-8">
      <section className="panel space-y-6 p-6">
        <div className="eyebrow">Category explorer</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">Browse by outcome, system, or use case</h1>
            <p className="text-sm leading-7 text-slate-300">
              Categories are the fastest public way to move from a goal like recovery, metabolic
              control, endocrine support, bloodwork review, cognition, appearance, or performance
              into the right compounds, reading, and related topic lanes.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/peptides">
              <Button variant="secondary">Browse compounds</Button>
            </Link>
            <Link to="/topics">
              <Button variant="ghost">Open topic index</Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="eyebrow">Featured categories</div>
            <h2 className="section-title">Start with the strongest public lanes</h2>
          </div>
          <Link className="text-sm text-cyan-300" to="/research">
            Open research
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {streamlinedFeaturedCategories.map(({ category, recordCount, imageUrls, topPeptideNames }) => (
            <CategoryCard
              category={category}
              count={recordCount}
              highlights={topPeptideNames}
              imageUrls={imageUrls}
              key={category.id}
            />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="eyebrow">All categories</div>
            <h2 className="section-title">Browse every public lane directly</h2>
          </div>
          <Link className="text-sm text-cyan-300" to="/peptides">
            Browse all compounds
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {streamlinedCategoryBrowseRows.map(({ category, count, imageUrls, highlights }) => (
            <CategoryCard
              category={category}
              count={count}
              highlights={highlights}
              imageUrls={imageUrls}
              key={category.id}
            />
          ))}
        </div>
      </section>
    </div>
  );

  return (
    <div className="space-y-8">
      <section className="panel space-y-6 p-6">
        <div className="eyebrow">Category explorer</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
              <h1 className="text-3xl font-semibold text-white sm:text-4xl">Browse by outcome, system, or use case</h1>
              <p className="text-sm leading-7 text-slate-300">
                Categories help users start with the goal they care about: growth hormone support,
                recovery, sleep and stress control, endocrine and fertility support, bloodwork and
                marker review, libido and neuroendocrine context, training output, hypertrophy,
                longevity, metabolic control, cognition, appearance, skin, tanning, and broader
                bodybuilding research themes.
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

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Card className="space-y-2 p-4">
            <div className="eyebrow">Coverage</div>
            <div className="text-2xl font-semibold text-white">{categorySummaries.length}</div>
            <div className="text-sm text-slate-400">Public-facing categories now visible across the site</div>
          </Card>
          <Card className="space-y-2 p-4">
            <div className="eyebrow">Compounds</div>
            <div className="text-2xl font-semibold text-white">{data.peptides.length}</div>
            <div className="text-sm text-slate-400">Structured compound profiles mapped into category lanes</div>
          </Card>
          <Card className="space-y-2 p-4">
            <div className="eyebrow">Visuals</div>
            <div className="text-2xl font-semibold text-white">{totalVisualCategories}</div>
            <div className="text-sm text-slate-400">Categories already showing public compound visuals</div>
          </Card>
          <Card className="space-y-2 p-4">
            <div className="eyebrow">Reading</div>
            <div className="text-2xl font-semibold text-white">{totalReadingCount}</div>
            <div className="text-sm text-slate-400">Studies, guides, and transcript-backed category reading</div>
          </Card>
        </div>
      </section>

      {trendingPeptideCards.length ? (
        <section className="panel space-y-4 p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">
                {trendingPeptideFeed.mode === "activity" ? "Trending now" : "Popular starter compounds"}
              </div>
              <h2 className="text-xl font-semibold text-white">Compounds shaping current category browsing</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/peptides">
              Browse compounds
            </Link>
          </div>
          <p className="text-sm leading-7 text-slate-300">
            {trendingPeptideFeed.mode === "activity"
              ? "This lane follows recent browsing across compounds and related pages, with shared recent-view data merged when available, so the category explorer reflects what people are actively moving toward."
              : "When recent activity is still thin, the category explorer falls back to stronger starter-compound coverage instead of leaving discovery blank."}
          </p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {trendingPeptideCards.map(({ peptide, preview }) => (
              <PeptideCard key={`category-trending-${peptide.id}`} peptide={peptide} preview={preview} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="eyebrow">Featured categories</div>
            <h2 className="section-title">The most complete lanes right now</h2>
          </div>
          <Link className="text-sm text-cyan-300" to="/peptides">
            Browse all compounds
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {featuredCategories.map(({ category, recordCount, imageUrls, topPeptideNames }) => (
            <CategoryCard
              category={category}
              count={recordCount}
              highlights={topPeptideNames}
              imageUrls={imageUrls}
              key={category.id}
            />
          ))}
        </div>
      </section>

      {visualShelfPeptides.length ? (
        <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <Card className="space-y-4 p-5">
            <div className="flex items-center gap-2 text-white">
              <Images className="h-4 w-4 text-cyan-300" />
              <div>
                <div className="eyebrow">Visual shelf</div>
                <h2 className="text-lg font-semibold">Start from the compounds people actually recognize</h2>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {visualShelfPeptides.map(({ categoryName, peptide, preview }) => (
                <Link
                  className="group rounded-[1.4rem] border border-white/10 bg-white/[0.03] p-3 transition hover:bg-white/[0.06]"
                  key={peptide.id}
                  to={`/peptides/${peptide.slug}`}
                >
                  <div className="flex h-32 items-center justify-center overflow-hidden rounded-[1.2rem] border border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.14),transparent_45%),linear-gradient(180deg,rgba(6,12,20,0.4),rgba(5,10,20,0.92))] p-3">
                    <img
                      alt={`${peptide.name} visual`}
                      className="max-h-full w-auto object-contain opacity-95 transition duration-300 group-hover:scale-[1.03]"
                      src={preview.displayImageUrl}
                    />
                  </div>
                  <div className="mt-3 space-y-1">
                    <div className="text-sm font-semibold text-white">{peptide.name}</div>
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{categoryName}</div>
                  </div>
                </Link>
              ))}
            </div>
          </Card>

          <div className="space-y-4">
            <Card className="space-y-4 p-5">
              <div className="flex items-center gap-2 text-white">
                <Sparkles className="h-4 w-4 text-cyan-300" />
                <h3 className="text-lg font-semibold">Why categories matter</h3>
              </div>
              <div className="space-y-3 text-sm leading-7 text-slate-300">
                  <p>Categories let users start from the outcome they want instead of memorizing every compound name.</p>
                  <p>Each category pulls together compounds, reading, topic clusters, vendors, and creator coverage in one lane.</p>
                  <p>The goal is to make it easy to move from “I care about recovery, bloodwork, endocrine health, fertility, libido, training output, thyroid, or longevity” to the right next pages.</p>
                </div>
              </Card>

            <Card className="space-y-4 p-5">
              <div>
                <div className="eyebrow">High-coverage categories</div>
                <h3 className="text-lg font-semibold text-white">Good places to start right now</h3>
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
      ) : null}

      {spotlightLanes.map((lane) => (
        <section className="space-y-4" key={lane.title}>
          <div>
            <div className="eyebrow">Goal map</div>
            <h2 className="section-title">{lane.title}</h2>
            <p className="mt-2 max-w-4xl text-sm leading-7 text-slate-300">{lane.description}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {lane.categories.map(({ category, recordCount, imageUrls, topPeptideNames }) => (
              <CategoryCard
                category={category}
                count={recordCount}
                highlights={topPeptideNames}
                imageUrls={imageUrls}
                key={category.id}
              />
            ))}
          </div>
        </section>
      ))}

      {specialtyCategories.length ? (
        <section className="space-y-4">
          <div>
            <div className="eyebrow">Specialty lanes</div>
            <h2 className="section-title">Smaller categories that still matter</h2>
            <p className="mt-2 max-w-4xl text-sm leading-7 text-slate-300">
              Some lanes are narrower today, but they still matter for recovery, inflammation,
              solvents, immune signaling, or specialty research. These are good candidates for
              deeper expansion next.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {specialtyCategories.map(({ category, recordCount, imageUrls, topPeptideNames }) => (
              <CategoryCard
                category={category}
                count={recordCount}
                highlights={topPeptideNames}
                imageUrls={imageUrls}
                key={category.id}
              />
            ))}
          </div>
        </section>
      ) : null}

      {readingRichCategories.length ? (
        <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <Card className="space-y-4 p-5">
            <div>
              <div className="eyebrow">Reading-rich lanes</div>
              <h2 className="text-lg font-semibold text-white">Categories with stronger education depth already in place</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {readingRichCategories.map(({ category, recordCount, imageUrls, topPeptideNames }) => (
                <CategoryCard
                  category={category}
                  count={recordCount}
                  highlights={topPeptideNames}
                  imageUrls={imageUrls}
                  key={category.id}
                />
              ))}
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <div className="flex items-center gap-2 text-white">
              <BrainCircuit className="h-4 w-4 text-cyan-300" />
              <div>
                <div className="eyebrow">Why this matters</div>
                <h3 className="text-lg font-semibold">Some lanes are deeper in reading than in shelf size</h3>
              </div>
            </div>
            <div className="space-y-3 text-sm leading-7 text-slate-300">
              <p>
                Some categories still have a smaller direct compound shelf, but they already have
                useful study, guide, transcript, and creator coverage behind them.
              </p>
              <p>
                Surfacing those lanes makes the public site feel less like a flat catalog and more
                like a research map that reflects where the educational depth is already strongest.
              </p>
            </div>
            <div className="space-y-3">
              {readingRichCategories.map((item) => (
                <Link
                  className="block rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:bg-white/[0.06]"
                  key={`${item.category.id}-reading-rich`}
                  to={`/categories/${item.category.slug}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-white">{item.category.name}</div>
                      <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                        {item.readingCount} reading items • {item.sourceCount} sources
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-500" />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.topPeptideNames.slice(0, 3).map((name) => (
                      <Badge key={`${item.category.id}-${name}`} variant="muted">
                        {name}
                      </Badge>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          </Card>
        </section>
      ) : null}

      <section className="space-y-4">
        <div>
          <div className="eyebrow">All categories</div>
          <h2 className="section-title">Browse the full category map</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {categorySummaries.map(({ category, recordCount, imageUrls, topPeptideNames }) => (
            <CategoryCard
              category={category}
              count={recordCount}
              highlights={topPeptideNames}
              imageUrls={imageUrls}
              key={category.id}
            />
          ))}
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
    .sort(
      (left, right) =>
        right.sharedPeptides - left.sharedPeptides ||
        Number(right.category.featured) - Number(left.category.featured),
    )
    .slice(0, 4);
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
  const featuredPeptides = peptides.slice(0, 6).map((peptide) => ({
    peptide,
    preview: getPeptidePresentation(data, peptide),
  }));
  const adjacentPeptides = peptides.length < 6 ? getAdjacentPeptidePresentations(data, peptides, topics, 6) : [];
  const visualPeptides = [...featuredPeptides];
  for (const item of adjacentPeptides) {
    if (visualPeptides.some((entry) => entry.peptide.id === item.peptide.id)) continue;
    visualPeptides.push(item);
    if (visualPeptides.length >= 6) break;
  }
  const categoryVisuals = visualPeptides
    .map(({ preview }) => preview.displayImageUrl)
    .filter(Boolean) as string[];
  const relatedReading = [...articles, ...documents, ...transcripts]
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .slice(0, 6);
  const vendorProductCountByVendorId = new Map<string, number>();
  for (const product of data.vendorProducts.filter((item) => peptideIds.has(item.peptideId))) {
    vendorProductCountByVendorId.set(
      product.vendorId,
      (vendorProductCountByVendorId.get(product.vendorId) ?? 0) + 1,
    );
  }
  const linkedVendors = data.vendors
    .filter((vendor) => vendorProductCountByVendorId.has(vendor.id))
    .sort(
      (left, right) =>
        (vendorProductCountByVendorId.get(right.id) ?? 0) - (vendorProductCountByVendorId.get(left.id) ?? 0),
    );
  const categorySignals = [
    ...topics.map((topic) => topic.name),
    ...peptides.flatMap((item) => item.researchApplications ?? []),
  ]
    .filter(Boolean)
    .filter((value, index, array) => array.indexOf(value) === index)
    .slice(0, 8);
  const thinCoverage = peptides.length < 6;
  const creatorReadingCount = creatorSources.reduce((sum, source) => {
    const counts = getLinkedContentCounts(data, source.id);
    return sum + counts.articles + counts.documents + counts.transcripts;
  }, 0);
  const creatorCitationCount = creatorSources.reduce(
    (sum, source) => sum + (sourceImportSummaries.get(source.id)?.citationChunks ?? 0),
    0,
  );
  const topVendorOptions = linkedVendors.slice(0, 4);

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: "Categories", href: "/categories" }, { label: category.name }]} />

      <section className={`panel bg-gradient-to-br ${category.color} p-6`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-4">
            <div className="eyebrow">Category</div>
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">{category.name}</h1>
            <p className="text-sm leading-7 text-slate-100">{category.description}</p>
            <div className="flex flex-wrap gap-2">
              <Badge variant="default">{peptides.length} compounds</Badge>
              <Badge variant="muted">{topics.length} topics</Badge>
              <Badge variant="muted">{articles.length + documents.length + transcripts.length} research items</Badge>
              {linkedVendors.length ? <Badge variant="muted">{linkedVendors.length} vendor options</Badge> : null}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link to="/assistant">
              <Button variant="secondary">Ask assistant</Button>
            </Link>
            <Link to={`/peptides?category=${category.id}`}>
              <Button variant="ghost">Browse category compounds</Button>
            </Link>
          </div>
        </div>
        {categoryVisuals.length ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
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
          <div className="eyebrow">Vendor options</div>
          <div className="text-2xl font-semibold text-white">{linkedVendors.length}</div>
          <div className="text-sm text-slate-400">Suppliers currently mapped to compounds in this lane</div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Reading</div>
          <div className="text-2xl font-semibold text-white">{articles.length + documents.length + transcripts.length}</div>
          <div className="text-sm text-slate-400">Studies, guides, and transcript-backed items</div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Topics</div>
          <div className="text-2xl font-semibold text-white">{topics.length}</div>
          <div className="text-sm text-slate-400">Themes connected to these compounds</div>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-2 text-white">
            <Images className="h-4 w-4 text-cyan-300" />
            <div>
              <div className="eyebrow">Compound lineup</div>
              <h2 className="text-lg font-semibold">Visual guide to the main compounds in this category</h2>
            </div>
          </div>
          {visualPeptides.length ? (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {visualPeptides.map(({ peptide, preview }) => {
                const isDirect = peptides.some((item) => item.id === peptide.id);
                return (
                <Link
                  className="group rounded-[1.35rem] border border-white/10 bg-white/[0.03] p-3 transition hover:bg-white/[0.06]"
                  key={peptide.id}
                  to={`/peptides/${peptide.slug}`}
                >
                  <div className="flex h-28 items-center justify-center overflow-hidden rounded-[1.1rem] border border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.16),transparent_42%),linear-gradient(180deg,rgba(6,12,20,0.4),rgba(5,10,20,0.92))] p-3">
                    {preview.displayImageUrl ? (
                      <img
                        alt={`${peptide.name} visual`}
                        className="max-h-full w-auto object-contain opacity-95 transition duration-300 group-hover:scale-[1.03]"
                        src={preview.displayImageUrl}
                      />
                    ) : (
                      <div className="text-xs uppercase tracking-[0.2em] text-slate-500">No image</div>
                    )}
                  </div>
                  <div className="mt-3 space-y-1">
                    <div className="text-sm font-semibold text-white">{peptide.name}</div>
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                      {preview.administrationLabel ?? preview.categoryName ?? "Compound"}
                    </div>
                    <div className="text-[11px] uppercase tracking-[0.18em] text-cyan-300">
                      {isDirect ? "Direct category compound" : "Adjacent related compound"}
                    </div>
                  </div>
                </Link>
                );
              })}
            </div>
          ) : (
            <EmptyState
              description="Compound visuals will appear here as soon as this lane has mapped image coverage."
              title="No visuals yet"
            />
          )}
        </Card>

        <Card className="space-y-5 p-5">
          <div className="flex items-center gap-2 text-white">
            <Sparkles className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Category at a glance</h3>
          </div>

          {categorySignals.length ? (
            <div className="space-y-3">
              <div className="eyebrow">What this lane usually covers</div>
              <div className="flex flex-wrap gap-2">
                {categorySignals.map((signal) => (
                  <Badge key={signal} variant="muted">
                    {signal}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}

          {linkedVendors.length ? (
            <div className="space-y-3">
              <div className="eyebrow">Vendor options</div>
              <div className="flex flex-wrap gap-2">
                {linkedVendors.slice(0, 6).map((vendor) => (
                  <Link key={vendor.id} to={`/vendors/${vendor.slug}`}>
                    <Badge variant="muted">
                      {vendor.name} • {vendorProductCountByVendorId.get(vendor.id) ?? 0}
                    </Badge>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          {thinCoverage ? (
            <div className="space-y-3">
              <div className="eyebrow">Coverage note</div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm leading-7 text-slate-300">
                This is still a thinner lane in the current catalog. You have {peptides.length} direct compounds here,
                plus {adjacentPeptides.length} adjacent compounds that share topics or peptide relationships and are
                worth checking next.
              </div>
            </div>
          ) : null}

          <div className="space-y-3">
            <div className="eyebrow">Reading mix</div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <div className="text-lg font-semibold text-white">{articles.length}</div>
                <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Articles</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <div className="text-lg font-semibold text-white">{documents.length}</div>
                <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Documents</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <div className="text-lg font-semibold text-white">{transcripts.length}</div>
                <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Transcripts</div>
              </div>
            </div>
          </div>

          <div className="space-y-3 text-sm leading-7 text-slate-300">
            <p>
              Category pages are the fastest way to move from a goal like recovery, metabolic
              regulation, or longevity into the compounds, vendors, and reading that matter.
            </p>
            <p>
              The assistant can still help synthesize this lane, but the page itself should already
              give you the public map: compounds, vendor options, topic clusters, and reading.
            </p>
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
              <div className="text-sm font-semibold text-white">Reference context</div>
              <div className="mt-2 text-sm leading-7 text-slate-300">
                {referenceSources.map((source) => source.name).join(", ")}
              </div>
            </div>
          ) : null}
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
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {featuredPeptides.map(({ peptide, preview }) => (
              <PeptideCard key={peptide.id} peptide={peptide} preview={preview} />
            ))}
          </div>
        </section>
      ) : null}

      {adjacentPeptides.length ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">Adjacent compounds</div>
              <h2 className="section-title">Worth exploring next in nearby lanes</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/categories">
              Browse more categories
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {adjacentPeptides.map(({ peptide, preview }) => (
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
              Use the assistant when you want synthesis across the compounds, studies, transcripts,
              and vendors connected to this lane.
            </p>
            <p>
              The strongest category pages should already feel complete on their own, and the
              assistant should become the follow-up layer rather than the only way to explore.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/assistant">
              <Button variant="secondary">Ask assistant</Button>
            </Link>
            <Link to="/research">
              <Button variant="ghost">Open research</Button>
            </Link>
          </div>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card className="space-y-5 p-5">
          <div className="flex items-center gap-2 text-white">
            <Sparkles className="h-4 w-4 text-cyan-300" />
            <div>
              <div className="eyebrow">Public research map</div>
              <h2 className="text-lg font-semibold">What is already strong in this lane</h2>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-2xl font-semibold text-white">{creatorSources.length}</div>
              <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">Creator lanes</div>
              <div className="mt-2 text-sm leading-6 text-slate-300">
                Public educator and expert sources currently touching this category.
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-2xl font-semibold text-white">{creatorReadingCount}</div>
              <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">Creator-linked records</div>
              <div className="mt-2 text-sm leading-6 text-slate-300">
                Transcript, article, and document coverage already available through linked creator lanes.
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-2xl font-semibold text-white">{creatorCitationCount}</div>
              <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">Citation chunks</div>
              <div className="mt-2 text-sm leading-6 text-slate-300">
                Imported passage-level evidence currently available to public reading and assistant answers.
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-2xl font-semibold text-white">{referenceSources.length}</div>
              <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">Reference sources</div>
              <div className="mt-2 text-sm leading-6 text-slate-300">
                Studies, libraries, and reference sources that help anchor this category beyond creator coverage.
              </div>
            </div>
          </div>
          {referenceSources.length ? (
            <div className="space-y-3">
              <div className="eyebrow">Reference context</div>
              <div className="flex flex-wrap gap-2">
                {referenceSources.slice(0, 8).map((source) => (
                  <Badge key={source.id} variant="muted">
                    {source.name}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}
        </Card>

        <Card className="space-y-5 p-5">
          <div className="flex items-center gap-2 text-white">
            <Images className="h-4 w-4 text-cyan-300" />
            <div>
              <div className="eyebrow">Best next routes</div>
              <h2 className="text-lg font-semibold">Keep moving through the lane</h2>
            </div>
          </div>
          <div className="space-y-3 text-sm leading-7 text-slate-300">
            <p>
              The goal of a category page is to do more than name a lane. It should give users a
              direct path into compounds, public reading, creator context, and vendor options
              without forcing them into admin-only workflows.
            </p>
            <p>
              If this lane still feels thin, the next move should be deeper compound mapping or
              better reading depth, not sending public users into hidden maintenance tools.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to={`/peptides?category=${category.id}`}
            >
              <div className="font-semibold text-white">Browse compounds</div>
              <div className="mt-1 leading-6 text-slate-300">
                Open the full compound shelf tied to this category.
              </div>
            </Link>
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/research"
            >
              <div className="font-semibold text-white">Open research hub</div>
              <div className="mt-1 leading-6 text-slate-300">
                Browse the broader research surface if you want more reading than this page shows.
              </div>
            </Link>
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/assistant"
            >
              <div className="font-semibold text-white">Ask the assistant</div>
              <div className="mt-1 leading-6 text-slate-300">
                Get synthesis across the compounds, vendors, and creator material already linked here.
              </div>
            </Link>
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/categories"
            >
              <div className="font-semibold text-white">Compare nearby lanes</div>
              <div className="mt-1 leading-6 text-slate-300">
                Jump to adjacent categories if you want a broader system or outcome view.
              </div>
            </Link>
          </div>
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

      {topVendorOptions.length ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">Vendor shelf</div>
              <h2 className="section-title">Top vendor options already mapped to this lane</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/vendors">
              Browse all vendors
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {topVendorOptions.map((vendor) => (
              <Link key={vendor.id} to={`/vendors/${vendor.slug}`}>
                <Card className="space-y-4 p-5 transition hover:bg-white/[0.06]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-3">
                      <VendorLogoTile size="sm" vendor={vendor} />
                      <div>
                        <div className="text-sm font-semibold text-white">{vendor.name}</div>
                        <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                          {vendorProductCountByVendorId.get(vendor.id) ?? 0} linked products
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-500" />
                  </div>
                  <p className="text-sm leading-7 text-slate-300">{vendor.shortDescription}</p>
                  <div className="flex flex-wrap gap-2">
                    {vendor.categories.slice(0, 3).map((tag) => (
                      <Badge key={tag} variant="muted">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Why it belongs here</div>
                    <div className="mt-1 text-sm leading-6 text-slate-300">
                      This vendor already has mapped public products connected to the compounds in this category.
                    </div>
                  </div>
                </Card>
              </Link>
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
          {relatedCategories.map(({ category: item }) => {
            const summary = getCategorySummary(data, item);
            return (
              <CategoryCard
                category={item}
                count={summary.recordCount}
                highlights={summary.topPeptideNames}
                imageUrls={summary.imageUrls}
                key={item.id}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}
