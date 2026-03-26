import {
  ArrowRight,
  BookOpenText,
  BrainCircuit,
  Calculator,
  Compass,
  FlaskConical,
  Scale,
  ShieldCheck,
  Store,
  TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import { GlobalSearch } from "@/components/global-search";
import {
  ArticleCard,
  CategoryCard,
  DocumentCard,
  PeptideCard,
  TopicCard,
  TranscriptCard,
  VendorCard,
} from "@/components/cards";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/stat-card";
import { branding } from "@/data/branding";
import {
  getFeaturedCollections,
  getPeptidePresentation,
  getVendorCoverageSummary,
} from "@/lib/catalog";
import { useVaultData } from "@/hooks/use-vault-data";

export function HomePage() {
  const data = useVaultData();
  const featured = getFeaturedCollections(data);
  const [query, setQuery] = useState("");

  const featuredCompoundCards = useMemo(
    () =>
      featured.peptides.map((peptide) => ({
        peptide,
        preview: getPeptidePresentation(data, peptide),
      })),
    [data, featured.peptides],
  );

  const trendingPeptides = useMemo(
    () =>
      [...data.peptides]
        .sort((left, right) => {
          const leftCoverage = getPeptidePresentation(data, left).coverage;
          const rightCoverage = getPeptidePresentation(data, right).coverage;
          const exactDelta =
            Number(rightCoverage.hasExactVendorCoverage) -
            Number(leftCoverage.hasExactVendorCoverage);
          if (exactDelta !== 0) return exactDelta;
          const completenessDelta =
            rightCoverage.completenessScore - leftCoverage.completenessScore;
          if (completenessDelta !== 0) return completenessDelta;
          return (right.vendorIds?.length ?? 0) - (left.vendorIds?.length ?? 0);
        })
        .slice(0, 6),
    [data],
  );

  const featuredCategories = useMemo(
    () =>
      data.categories
        .filter((item) => item.featured)
        .slice(0, 4)
        .map((category) => ({
          category,
          count:
            data.peptides.filter((item) => item.categoryIds.includes(category.id)).length +
            data.articles.filter((item) => item.categoryIds.includes(category.id)).length +
            data.documents.filter((item) => item.categoryIds.includes(category.id)).length,
          imageUrls: data.peptides
            .filter((item) => item.categoryIds.includes(category.id))
            .slice(0, 3)
            .map((peptide) => getPeptidePresentation(data, peptide).displayImageUrl)
            .filter(Boolean) as string[],
        })),
    [data.articles, data.categories, data.documents, data.peptides],
  );

  const researchHighlights = useMemo(
    () =>
      [...data.articles, ...data.documents, ...data.transcripts]
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
        .slice(0, 6),
    [data.articles, data.documents, data.transcripts],
  );

  const publicStats = [
    {
      label: "Compounds",
      value: data.peptides.length,
      hint: "Peptides, PED-adjacent compounds, and profile pages",
    },
    {
      label: "Research",
      value: data.articles.length + data.documents.length + data.transcripts.length,
      hint: "Studies, guides, creator articles, and transcript-backed material",
    },
    {
      label: "Vendors",
      value: data.vendors.length,
      hint: "Supplier profiles and product shelves",
    },
    {
      label: "Categories",
      value: data.categories.length,
      hint: "Recovery, endocrine, metabolic, performance, and more",
    },
  ];

  const researchLanes = [
    {
      title: "Studies",
      description: "PubMed-style literature and research-backed reading tied to compounds and health topics.",
      to: "/research?view=studies",
      icon: BookOpenText,
    },
    {
      title: "Creator insights",
      description: "Videos, transcripts, long-form articles, and explainers from the wider performance ecosystem.",
      to: "/research?view=creator-insights",
      icon: TrendingUp,
    },
    {
      title: "Guides",
      description: "Documents and practical reference material when you want deeper reading beyond headlines.",
      to: "/research?view=guides",
      icon: Compass,
    },
    {
      title: "AI research",
      description: "Ask questions across peptides, PEDs, bloodwork, recovery, training, and performance themes.",
      to: "/assistant",
      icon: BrainCircuit,
    },
  ];

  const practicalShortcuts = [
    {
      title: "Reconstitution math",
      description: "Open the main vial calculator when you need the dose, concentration, and estimated uses fast.",
      to: "/calculator#dose-math",
      icon: Calculator,
    },
    {
      title: "Draw guides",
      description: "Jump straight to the insulin and IM syringe visuals when you want to see where the plunger should land.",
      to: "/calculator#draw-guides",
      icon: FlaskConical,
    },
    {
      title: "Bloodwork checkpoints",
      description: "Use the quick reference for the markers people usually care about around recovery, PEDs, and endocrine questions.",
      to: "/calculator#bloodwork-checkpoints",
      icon: ShieldCheck,
    },
    {
      title: "Compare compounds",
      description: "Put compounds side by side when you need the mechanism, use-case, and vendor differences quickly.",
      to: "/compare",
      icon: Scale,
    },
  ];

  const homeTileClassName =
    "group relative overflow-hidden border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.045),rgba(255,255,255,0.02))] shadow-[0_18px_45px_rgba(2,8,20,0.24)] transition duration-300 hover:-translate-y-1 hover:border-cyan-400/20 hover:bg-white/[0.07]";

  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-mesh p-6 shadow-panel lg:p-8 xl:p-10">
        <div className="absolute left-[-5%] top-[-10%] h-56 w-56 rounded-full bg-cyan-400/15 blur-3xl" />
        <div className="absolute bottom-[-12%] right-[-4%] h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" />

        <div className="grid gap-8 xl:grid-cols-[minmax(0,1.4fr)_380px]">
          <div className="space-y-6 xl:space-y-7">
            <div className="eyebrow">Public peptide, PED, and performance knowledge site</div>
            <motion.h1
              animate={{ opacity: 1, y: 0 }}
              className="max-w-4xl text-balance text-4xl font-semibold leading-[0.94] tracking-tight text-white md:text-5xl xl:text-[4.6rem]"
              initial={{ opacity: 0, y: 14 }}
              transition={{ duration: 0.5 }}
            >
              {branding.heroTitle}
            </motion.h1>
            <p className="max-w-3xl text-base leading-8 text-slate-200/95">
              {branding.heroDescription}
            </p>

            <div className="flex flex-wrap gap-2">
              {["Peptides", "PED education", "Bloodwork", "Body composition", "Research-backed answers"].map(
                (item) => (
                  <div
                    className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs uppercase tracking-[0.18em] text-slate-200"
                    key={item}
                  >
                    {item}
                  </div>
                ),
              )}
            </div>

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
                Ask the assistant
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
              <Link
                className="inline-flex items-center rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-white"
                to="/peptides"
              >
                Browse compounds
              </Link>
              <Link
                className="inline-flex items-center rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-white"
                to="/research"
              >
                Explore research
              </Link>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3 text-sm text-slate-300">
                <span className="font-medium text-white">Trending compounds:</span>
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
                <span className="font-medium text-white">Popular categories:</span>
                {featuredCategories.map(({ category }) => (
                  <Link
                    className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-slate-200 transition hover:bg-white/10"
                    key={category.id}
                    to={`/categories/${category.slug}`}
                  >
                    {category.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <Card className={`${homeTileClassName} space-y-4 p-5`}>
              <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
              <div className="absolute right-[-20%] top-[-18%] h-32 w-32 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15" />
              <div className="eyebrow">Start here</div>
              <h2 className="text-xl font-semibold text-white">Use the site by outcome, not by tool</h2>
              <div className="space-y-3 text-sm leading-7 text-slate-300">
                <p>Browse compounds when you want the profile, mechanism, use-case context, and vendor coverage.</p>
                <p>Use research when you want studies, creator insights, guides, and deeper reading without digging through raw source systems.</p>
                <p>Open the assistant when you want faster answers across compounds, bloodwork, recovery, PED, and performance topics.</p>
              </div>
            </Card>

            <Card className={`${homeTileClassName} space-y-4 p-5`}>
              <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
              <div className="absolute right-[-20%] top-[-18%] h-32 w-32 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15" />
              <div className="eyebrow">Practical shortcuts</div>
              <p className="text-sm leading-7 text-slate-300">
                Start with the tools that answer the most common practical questions first: how much
                to draw, what that looks like on the syringe, which markers to review, and how two
                compounds differ side by side.
              </p>
              <div className="grid gap-3">
                {practicalShortcuts.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      className="group/shortcut flex items-start justify-between rounded-[1.35rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.055),rgba(255,255,255,0.02))] px-4 py-3 text-sm text-slate-200 transition duration-300 hover:-translate-y-0.5 hover:border-cyan-400/20 hover:bg-white/10"
                      key={item.title}
                      to={item.to}
                    >
                      <div className="flex gap-3">
                        <div className="rounded-[1rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.03))] p-2 text-cyan-300 transition group-hover/shortcut:border-cyan-400/25 group-hover/shortcut:bg-cyan-400/10">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="font-medium text-white">{item.title}</div>
                          <div className="mt-1 text-xs leading-6 text-slate-400">{item.description}</div>
                        </div>
                      </div>
                      <ArrowRight className="mt-1 h-4 w-4 text-slate-500 transition group-hover/shortcut:text-cyan-300" />
                    </Link>
                  );
                })}
              </div>
            </Card>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {publicStats.map((stat) => (
          <StatCard hint={stat.hint} key={stat.label} label={stat.label} value={stat.value} />
        ))}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="eyebrow">Explore by goal</div>
            <h2 className="section-title">Start with a category</h2>
          </div>
          <Link className="text-sm text-cyan-300" to="/categories">
            All categories
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {featuredCategories.map(({ category, count, imageUrls }) => (
            <CategoryCard category={category} count={count} imageUrls={imageUrls} key={category.id} />
          ))}
        </div>
      </section>

      <section className="grid gap-8 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">Research lanes</div>
              <h2 className="section-title">Move through the content the way you think</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/research">
              Open research hub
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {researchLanes.map((item) => {
              const Icon = item.icon;
              return (
                <Card className={`${homeTileClassName} space-y-4 p-5`} key={item.title}>
                  <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
                  <div className="absolute right-[-20%] top-[-18%] h-32 w-32 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15" />
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="eyebrow">{item.title}</div>
                      <h3 className="text-xl font-semibold text-white">{item.title}</h3>
                    </div>
                    <div className="rounded-[1.15rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.03))] p-3 text-cyan-300 transition group-hover:border-cyan-400/25 group-hover:bg-cyan-400/10">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="text-sm leading-7 text-slate-300">{item.description}</p>
                  <Link className="inline-flex items-center text-sm font-medium text-cyan-300" to={item.to}>
                    Open {item.title.toLowerCase()}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Card>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <Card className={`${homeTileClassName} space-y-4 p-5`}>
            <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
            <div className="absolute right-[-20%] top-[-18%] h-32 w-32 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15" />
            <div className="flex items-center gap-3">
              <div className="rounded-[1.15rem] border border-cyan-400/20 bg-cyan-400/10 p-3 text-cyan-200">
                <BrainCircuit className="h-5 w-5" />
              </div>
              <div>
                <div className="eyebrow">Assistant</div>
                <h2 className="text-2xl font-semibold text-white">Ask about compounds and performance</h2>
              </div>
            </div>
            <div className="space-y-3 text-sm leading-7 text-slate-300">
              <p>Use the assistant to compare compounds, review evidence, and move faster through bloodwork, recovery, PED, and training questions.</p>
              <p>It works best when you want a quick direction first and then the underlying studies, guides, or transcripts after that.</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">
              <div className="mb-2 flex items-center gap-2 text-white">
                <ShieldCheck className="h-4 w-4 text-cyan-300" />
                Research-oriented, not prescriptive
              </div>
              The site is built for education, comparison, and evidence review. It is not a substitute for medical advice.
            </div>
            <Link to="/assistant">
              <Button variant="secondary">Open assistant</Button>
            </Link>
          </Card>

          <Card className={`${homeTileClassName} space-y-4 p-5`}>
            <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
            <div className="absolute right-[-20%] top-[-18%] h-32 w-32 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15" />
            <div className="eyebrow">Popular themes</div>
            <h2 className="text-2xl font-semibold text-white">Follow the bigger conversations</h2>
            <div className="grid gap-4">
              {featured.topics.slice(0, 3).map((topic) => (
                <TopicCard key={topic.id} topic={topic} />
              ))}
            </div>
          </Card>
        </div>
      </section>

      <section className="grid gap-8 xl:grid-cols-[1.25fr_0.95fr]">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">Compound discovery</div>
              <h2 className="section-title">Featured compounds</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/peptides">
              View all compounds
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {featuredCompoundCards.map(({ peptide, preview }) => (
              <PeptideCard key={peptide.id} peptide={peptide} preview={preview} />
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">Vendor discovery</div>
              <h2 className="section-title">Featured vendors</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/vendors">
              All vendors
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
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="eyebrow">Current reading</div>
            <h2 className="section-title">Latest research highlights</h2>
          </div>
          <Link className="text-sm text-cyan-300" to="/research">
            Browse all research
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {researchHighlights.map((item) => {
            if ("bodyText" in item) {
              return <ArticleCard article={item} key={item.id} />;
            }
            if ("extractedText" in item) {
              return <DocumentCard document={item} key={item.id} />;
            }
            return <TranscriptCard key={item.id} transcript={item} />;
          })}
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <Card className={`${homeTileClassName} space-y-3 p-5`}>
          <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
          <div className="absolute right-[-20%] top-[-18%] h-32 w-32 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15" />
          <div className="flex items-center gap-2 text-white">
            <Calculator className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Dose math and practical tools</h3>
          </div>
          <p className="text-sm leading-7 text-slate-300">
            Use the calculator and compare tools when you need practical help alongside the research.
          </p>
          <Link className="inline-flex items-center text-sm font-medium text-cyan-300" to="/calculator">
            Open calculator
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Card>

        <Card className={`${homeTileClassName} space-y-3 p-5`}>
          <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
          <div className="absolute right-[-20%] top-[-18%] h-32 w-32 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15" />
          <div className="flex items-center gap-2 text-white">
            <FlaskConical className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Compound-first learning</h3>
          </div>
          <p className="text-sm leading-7 text-slate-300">
            Jump from a compound into categories, vendors, studies, and related topics without leaving the main flow.
          </p>
          <Link className="inline-flex items-center text-sm font-medium text-cyan-300" to="/peptides">
            Explore compounds
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Card>

        <Card className={`${homeTileClassName} space-y-3 p-5`}>
          <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
          <div className="absolute right-[-20%] top-[-18%] h-32 w-32 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15" />
          <div className="flex items-center gap-2 text-white">
            <Store className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Vendor and product context</h3>
          </div>
          <p className="text-sm leading-7 text-slate-300">
            Compare supplier coverage and use vendor pages as part of research, not as a disconnected shopping list.
          </p>
          <Link className="inline-flex items-center text-sm font-medium text-cyan-300" to="/vendors">
            Explore vendors
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Card>
      </section>
    </div>
  );
}
