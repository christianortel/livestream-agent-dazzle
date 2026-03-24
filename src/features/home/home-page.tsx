import { ArrowRight, BrainCircuit, Calculator, FileStack, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { GlobalSearch } from "@/components/global-search";
import {
  ArticleCard,
  DocumentCard,
  PeptideCard,
  SourceCard,
  TopicCard,
  TranscriptCard,
  VendorCard,
} from "@/components/cards";
import { Card } from "@/components/ui/card";
import { branding } from "@/data/branding";
import {
  getCatalogQualityStats,
  getDashboardStats,
  getEntityPackContext,
  getFallbackCoverageWatchlist,
  getFeaturedCollections,
  getImportedPackSummaries,
  getLinkedContentCounts,
  getPackThemeSummary,
  getPeptideCoverageSnapshot,
  getPeptidePresentation,
  getQualityReport,
  getSourceImportSummary,
  getSourceMix,
  getVendorCoverageSummary,
} from "@/lib/catalog";
import { useVaultData } from "@/hooks/use-vault-data";
import { useMemo, useState } from "react";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { downloadJson } from "@/lib/utils";

export function HomePage() {
  const data = useVaultData();
  const featured = getFeaturedCollections(data);
  const stats = getDashboardStats(data);
  const qualityStats = getCatalogQualityStats(data);
  const fallbackWatchlist = getFallbackCoverageWatchlist(data, 5);
  const qualityReport = useMemo(() => getQualityReport(data), [data]);
  const sourceMix = getSourceMix(data);
  const importedPacks = useMemo(() => getImportedPackSummaries(data).slice(0, 4), [data]);
  const packThemes = useMemo(() => getPackThemeSummary(data).slice(0, 6), [data]);
  const sourceImportSummaries = useMemo(
    () => new Map(data.sources.map((item) => [item.id, getSourceImportSummary(data, item.id)])),
    [data],
  );
  const maxSourceMixValue = Math.max(...sourceMix.map((item) => item.value), 1);
  const [query, setQuery] = useState("");
  const featuredCompoundCards = useMemo(
    () =>
      featured.peptides.map((peptide) => ({
        peptide,
        preview: getPeptidePresentation(data, peptide),
      })),
    [data, featured.peptides],
  );
  const recentAdded = [...data.articles, ...data.documents, ...data.transcripts]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4);
  const favoriteEntities = data.favorites
    .map((favorite) => {
      const packContext = getEntityPackContext(data, favorite.entityType, favorite.entityId);
      const title =
        data.peptides.find((item) => item.id === favorite.entityId)?.name ??
        data.vendors.find((item) => item.id === favorite.entityId)?.name ??
        data.sources.find((item) => item.id === favorite.entityId)?.name ??
        data.articles.find((item) => item.id === favorite.entityId)?.title ??
        data.documents.find((item) => item.id === favorite.entityId)?.title ??
        data.transcripts.find((item) => item.id === favorite.entityId)?.title ??
        favorite.entityId;
      return { ...favorite, title, packContext };
    })
    .slice(0, 6);
  const trendingPeptides = [...data.peptides]
    .sort((left, right) => {
      const leftCoverage = getPeptidePresentation(data, left).coverage;
      const rightCoverage = getPeptidePresentation(data, right).coverage;
      const exactDelta =
        Number(rightCoverage.hasExactVendorCoverage) - Number(leftCoverage.hasExactVendorCoverage);
      if (exactDelta !== 0) return exactDelta;
      const completenessDelta = rightCoverage.completenessScore - leftCoverage.completenessScore;
      if (completenessDelta !== 0) return completenessDelta;
      return (right.vendorIds?.length ?? 0) - (left.vendorIds?.length ?? 0);
    })
    .slice(0, 4);
  const featuredCategories = data.categories.filter((item) => item.featured).slice(0, 4);

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-mesh p-6 shadow-panel lg:p-8 xl:p-10">
        <div className="absolute right-0 top-0 h-52 w-52 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1.45fr)_360px]">
          <div className="space-y-6 xl:space-y-7">
            <div className="eyebrow">Offline-first research workstation</div>
            <motion.h1
              animate={{ opacity: 1, y: 0 }}
              className="max-w-3xl text-balance text-4xl font-semibold leading-[0.94] tracking-tight text-white md:text-5xl xl:text-[4.5rem]"
              initial={{ opacity: 0, y: 14 }}
              transition={{ duration: 0.5 }}
            >
              {branding.heroTitle}
            </motion.h1>
            <p className="max-w-2xl text-base leading-8 text-slate-200/95">
              {branding.heroDescription}
            </p>
            <GlobalSearch
              className="max-w-3xl"
              data={data}
              onQueryChange={setQuery}
              query={query}
            />
            <div className="flex flex-wrap gap-3">
              <Link
                className="inline-flex items-center rounded-2xl bg-cyan-400 px-5 py-3 text-sm font-medium text-slate-950 shadow-glow"
                to="/assistant"
              >
                Open assistant
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
              <Link
                className="inline-flex items-center rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-white"
                to="/research"
              >
                Browse research
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.18em] text-slate-400">
              <span className="text-slate-500">Power-user views</span>
              <Link className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-slate-300 transition hover:bg-white/[0.06] hover:text-white" to="/articles">Articles</Link>
              <Link className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-slate-300 transition hover:bg-white/[0.06] hover:text-white" to="/documents">Documents</Link>
              <Link className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-slate-300 transition hover:bg-white/[0.06] hover:text-white" to="/transcripts">Transcripts</Link>
              <Link className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-slate-300 transition hover:bg-white/[0.06] hover:text-white" to="/sources">Sources</Link>
              <Link className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-slate-300 transition hover:bg-white/[0.06] hover:text-white" to="/packs">Packs</Link>
            </div>
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3 text-sm text-slate-300">
                <span className="font-medium text-white">Trending:</span>
                {trendingPeptides.map((item) => (
                  <Link
                    className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-cyan-100 transition hover:bg-cyan-400/20"
                    key={item.id}
                    to={`/peptides/${item.slug}`}
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-sm text-slate-300">
                <span className="font-medium text-white">Categories:</span>
                {featuredCategories.map((item) => (
                  <Link
                    className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-slate-200 transition hover:bg-white/10"
                    key={item.id}
                    to={`/categories/${item.slug}`}
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            <Card className="space-y-3 p-5">
              <div className="eyebrow">Quick tools</div>
              <div className="grid gap-3">
                <Link
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-200 transition hover:bg-white/10"
                  to="/calculator"
                >
                  <span className="flex items-center gap-2">
                    <Calculator className="h-4 w-4 text-cyan-300" />
                    Calculator
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-200 transition hover:bg-white/10"
                  to="/notes"
                >
                  <span className="flex items-center gap-2">
                    <FileStack className="h-4 w-4 text-cyan-300" />
                    Notes
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-200 transition hover:bg-white/10"
                  to="/favorites"
                >
                  <span className="flex items-center gap-2">
                    <Star className="h-4 w-4 text-cyan-300" />
                    Favorites
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Card>

            <Card className="space-y-4 p-5">
              <div className="eyebrow">Source mix</div>
              <div className="space-y-3">
                {sourceMix.map((item) => (
                  <div key={item.label}>
                    <div className="mb-1 flex items-center justify-between text-sm text-slate-300">
                      <span>{item.label}</span>
                      <span>{item.value}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10">
                      <div
                        className={`${item.color} h-2 rounded-full`}
                        style={{
                          width: `${Math.max(10, (item.value / maxSourceMixValue) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard hint={stat.hint} key={stat.label} label={stat.label} value={stat.value} />
        ))}
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {qualityStats.map((stat) => (
          <StatCard hint={stat.hint} key={stat.label} label={stat.label} value={stat.value} />
        ))}
      </section>

      <div className="flex justify-end">
        <div className="flex flex-wrap gap-2">
          <Link to="/quality">
            <Button size="sm" variant="ghost">
              Open quality
            </Button>
          </Link>
          <Button
            onClick={() => downloadJson("research-vault-quality-report.json", qualityReport)}
            size="sm"
            variant="secondary"
          >
            Export quality report
          </Button>
        </div>
      </div>

      <section className="grid gap-8 xl:grid-cols-[1.4fr_0.8fr]">
        <div className="space-y-8">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="section-title">Featured compounds</h2>
              <Link className="text-sm text-cyan-300" to="/peptides">
                View all
              </Link>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {featuredCompoundCards.map(({ peptide, preview }) => (
                <PeptideCard key={peptide.id} peptide={peptide} preview={preview} />
              ))}
            </div>
          </div>

          <div className="grid gap-8 xl:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="section-title">Topics</h2>
                <Link className="text-sm text-cyan-300" to="/topics">
                  All topics
                </Link>
              </div>
              <div className="grid gap-4">
                {featured.topics.slice(0, 4).map((item) => (
                  <TopicCard key={item.id} topic={item} />
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="section-title">Vendors</h2>
                <Link className="text-sm text-cyan-300" to="/vendors">
                  Vendor atlas
                </Link>
              </div>
              <div className="grid gap-4">
                {featured.vendors.slice(0, 4).map((item) => (
                  <VendorCard
                    key={item.id}
                    summary={getVendorCoverageSummary(data, item)}
                    vendor={item}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="eyebrow">Curated corpus</div>
                <h3 className="text-lg font-semibold text-white">Imported packs</h3>
              </div>
              <Link className="text-sm text-cyan-300" to="/packs">
                Open packs
              </Link>
            </div>
            <div className="space-y-3">
              {importedPacks.map((pack) => {
                const recordCount = pack.articleCount + pack.documentCount + pack.transcriptCount;

                return (
                  <div
                    className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3"
                    key={pack.id}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium text-white">{pack.label}</div>
                        <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                          {recordCount} records / {pack.citationCount} citations
                        </div>
                      </div>
                      <Link className="text-sm text-cyan-300" to={`/packs/${pack.id}`}>
                        Open
                      </Link>
                    </div>
                    {pack.tags.length ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {pack.tags.slice(0, 3).map((tag) => (
                          <div
                            className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-slate-300"
                            key={tag}
                          >
                            {tag}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
              {!importedPacks.length ? (
                <div className="text-sm text-slate-400">
                  Load a curated pack to surface imported research themes here.
                </div>
              ) : null}
            </div>
            {packThemes.length ? (
              <div className="space-y-3 border-t border-white/10 pt-4">
                <div className="eyebrow">Top themes</div>
                <div className="flex flex-wrap gap-2">
                  {packThemes.map((theme) => (
                    <Link
                      className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] uppercase tracking-[0.18em] text-slate-300 transition hover:bg-white/10"
                      key={theme.tag}
                      to={`/packs?tag=${encodeURIComponent(theme.tag)}`}
                    >
                      {theme.tag} · {theme.packCount}
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center gap-3">
              <BrainCircuit className="h-5 w-5 text-cyan-300" />
              <div>
                <div className="eyebrow">Recent activity</div>
                <h3 className="text-lg font-semibold text-white">Research trail</h3>
              </div>
            </div>
            <div className="space-y-3">
              {data.recentViews.map((view) => (
                <div
                  className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-200"
                  key={view.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-medium">{view.title}</div>
                      {getEntityPackContext(data, view.entityType, view.entityId).packLabel ? (
                        <div className="mt-1 text-[10px] uppercase tracking-[0.18em] text-cyan-300">
                          {getEntityPackContext(data, view.entityType, view.entityId).packLabel}
                        </div>
                      ) : null}
                    </div>
                    {getEntityPackContext(data, view.entityType, view.entityId).packId ? (
                      <Link
                        className="text-xs uppercase tracking-[0.18em] text-cyan-300"
                        to={`/packs/${getEntityPackContext(data, view.entityType, view.entityId).packId}`}
                      >
                        Pack
                      </Link>
                    ) : null}
                  </div>
                  <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                    {view.entityType}
                  </div>
                </div>
              ))}
              {!data.recentViews.length ? (
                <div className="text-sm text-slate-400">
                  Detail pages you open are tracked here locally.
                </div>
              ) : null}
            </div>
          </Card>

          <Card className="space-y-4">
            <div className="eyebrow">Favorites preview</div>
            <div className="space-y-2">
              {favoriteEntities.map((favorite) => (
                <div
                  className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-200"
                  key={favorite.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-medium">{favorite.title}</div>
                      {favorite.packContext.packLabel ? (
                        <div className="mt-1 text-[10px] uppercase tracking-[0.18em] text-cyan-300">
                          {favorite.packContext.packLabel}
                        </div>
                      ) : null}
                    </div>
                    {favorite.packContext.packId ? (
                      <Link
                        className="text-xs uppercase tracking-[0.18em] text-cyan-300"
                        to={`/packs/${favorite.packContext.packId}`}
                      >
                        Pack
                      </Link>
                    ) : null}
                  </div>
                  <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                    {favorite.entityType}
                  </div>
                </div>
              ))}
              {!favoriteEntities.length ? (
                <div className="text-sm text-slate-400">
                  Favorite compounds and sources to keep a quick shortlist here.
                </div>
              ) : null}
            </div>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="eyebrow">Source quality</div>
                <h3 className="text-lg font-semibold text-white">Fallback watchlist</h3>
              </div>
              <Link className="text-sm text-cyan-300" to="/quality?scope=peptides">
                Review all
              </Link>
            </div>
            <div className="space-y-3">
              {fallbackWatchlist.map(({ peptide, vendorProductCount }) => {
                const coverage = getPeptideCoverageSnapshot(data, peptide);

                return (
                  <Link
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-200 transition hover:bg-white/10"
                    key={peptide.id}
                    to={`/quality?scope=peptides&q=${encodeURIComponent(peptide.name)}`}
                  >
                  <div>
                    <div className="font-medium text-white">{peptide.name}</div>
                    <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                      {vendorProductCount}{" "}
                      {coverage.hasLegacyOnlyVendorCoverage
                        ? "legacy-linked products"
                        : "fallback-linked products"}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                  </Link>
                );
              })}
              {!fallbackWatchlist.length ? (
                <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
                  No fallback-only compounds are currently surfacing in the watchlist.
                </div>
              ) : null}
            </div>
          </Card>

          <Card className="space-y-4">
            <div className="eyebrow">Recently added</div>
            <div className="space-y-3">
              {recentAdded.map((item) => (
                <div
                  className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-200"
                  key={item.id}
                >
                  <div className="font-medium">{item.title}</div>
                  <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                    Updated {new Date(item.updatedAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>

      <section className="grid gap-8 xl:grid-cols-4">
        <div className="space-y-4">
          <h2 className="section-title">Sources</h2>
          <div className="grid gap-4">
            {featured.sources.map((item) => (
              <SourceCard
                counts={{
                  ...getLinkedContentCounts(data, item.id),
                  importedRecords: sourceImportSummaries.get(item.id)?.importedRecords ?? 0,
                  citationChunks: sourceImportSummaries.get(item.id)?.citationChunks ?? 0,
                  importedPacks: sourceImportSummaries.get(item.id)?.packs.length ?? 0,
                  packThemes: sourceImportSummaries.get(item.id)?.packTags.length ?? 0,
                }}
                key={item.id}
                source={item}
              />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <h2 className="section-title">Articles</h2>
          <div className="grid gap-4">
            {featured.articles.map((item) => (
              <ArticleCard article={item} key={item.id} />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <h2 className="section-title">Documents</h2>
          <div className="grid gap-4">
            {featured.documents.map((item) => (
              <DocumentCard document={item} key={item.id} />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <h2 className="section-title">Transcripts</h2>
          <div className="grid gap-4">
            {featured.transcripts.map((item) => (
              <TranscriptCard key={item.id} transcript={item} />
            ))}
          </div>
        </div>
      </section>

      <footer className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 text-sm leading-7 text-slate-400">
        {branding.disclaimer}
      </footer>
    </div>
  );
}
