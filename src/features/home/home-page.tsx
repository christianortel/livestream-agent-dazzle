import {
  Activity,
  ArrowRight,
  Brain,
  Bot,
  BookOpenText,
  Calculator,
  Compass,
  Dumbbell,
  FlaskConical,
  HeartPulse,
  MoonStar,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useMemo, useState } from "react";
import { GlobalSearch } from "@/components/global-search";
import { CategoryCard, PeptideCard, VendorCard } from "@/components/cards";
import { Card } from "@/components/ui/card";
import { branding } from "@/data/branding";
import {
  getFeaturedCollections,
  getPeptidePresentation,
  getTrendingPeptides,
  getVendorCoverageSummary,
} from "@/lib/catalog";
import { useVaultData } from "@/hooks/use-vault-data";

export function HomePage() {
  const data = useVaultData();
  const featured = getFeaturedCollections(data);
  const [query, setQuery] = useState("");

  const featuredCompoundCards = useMemo(
    () =>
      featured.peptides
        .map((peptide) => ({
          peptide,
          preview: getPeptidePresentation(data, peptide),
        }))
        .slice(0, 3),
    [data, featured.peptides],
  );

  const trendingPeptideFeed = useMemo(() => getTrendingPeptides(data, 6), [data]);

  const featuredCategories = useMemo(() => {
    const prioritizedCategoryIds = [
      "cat-performance",
      "cat-endocrine",
      "cat-bloodwork",
      "cat-metabolic",
    ];

    const orderedCategories = [
      ...prioritizedCategoryIds
        .map((id) => data.categories.find((item) => item.id === id))
        .filter((item): item is (typeof data.categories)[number] => Boolean(item)),
      ...data.categories.filter(
        (item) => item.featured && !prioritizedCategoryIds.includes(item.id),
      ),
    ].slice(0, 4);

    return orderedCategories.map((category) => ({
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
    }));
  }, [data]);

  const researchLanes = [
    {
      title: "Studies",
      description:
        "PubMed-style literature and research-backed reading tied to compounds and health topics.",
      to: "/research?view=studies",
      icon: BookOpenText,
    },
    {
      title: "Creator insights",
      description:
        "Videos, transcripts, long-form articles, and explainers from the wider performance ecosystem.",
      to: "/research?view=creator-insights",
      icon: TrendingUp,
    },
    {
      title: "Guides",
      description:
        "Documents and practical reference material when you want deeper reading beyond headlines.",
      to: "/research?view=guides",
      icon: Compass,
    },
  ];

  const systemLanes = [
    {
      title: "Bloodwork",
      description: "Marker review, lab timing, and follow-through into endocrine and PED context.",
      to: "/bloodwork",
      icon: Activity,
    },
    {
      title: "Endocrine",
      description: "Suppression, recovery, fertility planning, and hormone-state troubleshooting.",
      to: "/endocrine",
      icon: HeartPulse,
    },
    {
      title: "Metabolic",
      description: "Appetite, insulin sensitivity, glucose control, and diet-phase bottlenecks.",
      to: "/metabolic",
      icon: FlaskConical,
    },
    {
      title: "Recovery",
      description: "Tissue repair, rehab quality, inflammation, and movement-friction context.",
      to: "/recovery",
      icon: Sparkles,
    },
    {
      title: "Training",
      description: "Hypertrophy, output, fatigue, conditioning, and practical return framing.",
      to: "/training",
      icon: Dumbbell,
    },
    {
      title: "Cognition",
      description: "Focus, calm, sleep-stress spillover, and nootropic comparison.",
      to: "/cognition",
      icon: Brain,
    },
    {
      title: "GH Axis",
      description: "Secretagogues, analogs, sleep-rhythm crossover, and growth-signaling expectations.",
      to: "/gh-axis",
      icon: TrendingUp,
    },
    {
      title: "Sleep and Stress",
      description: "Nighttime recovery, nervous-system drag, and rhythm-first troubleshooting.",
      to: "/sleep-stress",
      icon: MoonStar,
    },
  ];

  const deepDiveLanes = [
    { label: "Anabolic", to: "/anabolic" },
    { label: "Appearance", to: "/appearance" },
    { label: "Diet Phase", to: "/diet-phase" },
    { label: "Estrogen", to: "/estrogen" },
    { label: "Fertility", to: "/fertility" },
    { label: "Gut & Inflammation", to: "/gut-inflammation" },
    { label: "Immune", to: "/immune" },
    { label: "Insulin", to: "/insulin" },
    { label: "Longevity", to: "/longevity" },
    { label: "Nootropics", to: "/nootropics" },
    { label: "PED Education", to: "/ped-education" },
    { label: "Pharmacology", to: "/pharmacology" },
    { label: "Sexual Health", to: "/sexual-health" },
    { label: "Thyroid", to: "/thyroid" },
  ];

  const homeTileClassName =
    "group relative overflow-hidden border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.045),rgba(255,255,255,0.02))] shadow-[0_18px_45px_rgba(2,8,20,0.24)] transition duration-300 hover:-translate-y-1 hover:border-cyan-400/20 hover:bg-white/[0.07]";

  return (
    <div className="space-y-10 overflow-x-hidden 2xl:space-y-12">
      <section className="relative z-10 isolate -mx-4 w-auto min-w-0 overflow-hidden rounded-none border-y border-white/10 bg-[linear-gradient(180deg,rgba(29,37,71,0.96),rgba(10,14,26,0.96))] p-4 shadow-none sm:mx-0 sm:w-full sm:rounded-[2rem] sm:border sm:bg-mesh sm:p-6 sm:shadow-panel lg:p-8 xl:p-10 2xl:p-12">
        <div className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-24 bg-[linear-gradient(180deg,rgba(29,37,71,0.98),rgba(18,24,45,0.92)_55%,rgba(18,24,45,0)_100%)] sm:hidden" />
        <div className="absolute left-[-5%] top-[-10%] hidden h-56 w-56 rounded-full bg-cyan-400/15 blur-3xl sm:block" />
        <div className="absolute bottom-[-12%] right-[-4%] hidden h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl sm:block" />

        <div className="relative z-10 min-w-0 space-y-6 xl:max-w-[74rem] xl:space-y-7">
          <div className="eyebrow">Public peptide, PED, and performance knowledge site</div>
          <h1 className="max-w-[18rem] text-[clamp(2.12rem,8.2vw,4.95rem)] font-semibold leading-[0.94] tracking-tight text-white sm:max-w-full sm:text-5xl xl:max-w-5xl xl:text-[4.95rem]">
            {branding.heroTitle}
          </h1>
          <p className="max-w-[18rem] text-base leading-8 text-slate-200/95 sm:max-w-full xl:max-w-4xl">
            {branding.heroDescription}
          </p>

          <div className="flex flex-wrap gap-2">
            {["Peptides", "PED education", "Bloodwork", "Appearance", "Research-backed answers"].map(
              (item) => (
                <div
                  className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-200"
                  key={item}
                >
                  {item}
                </div>
              ),
            )}
          </div>

          <GlobalSearch className="max-w-4xl" data={data} onQueryChange={setQuery} query={query} />

          <div className="flex flex-wrap gap-3">
            <Link
              aria-label="Open assistant"
              className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400 text-slate-950 shadow-glow transition hover:bg-cyan-300"
              to="/assistant"
            >
              <Bot className="h-5 w-5" />
            </Link>
            <Link
              aria-label="Open calculator"
              className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white transition hover:bg-white/10"
              to="/calculator"
            >
              <Calculator className="h-5 w-5" />
            </Link>
            <Link
              className="inline-flex w-full items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-white sm:w-auto"
              to="/peptides"
            >
              Browse compounds
            </Link>
            <Link
              className="inline-flex w-full items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-white sm:w-auto"
              to="/research"
            >
              Explore research
            </Link>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-300">
              <span className="font-medium text-white">
                {trendingPeptideFeed.mode === "activity" ? "Trending now:" : "Popular compounds:"}
              </span>
              {trendingPeptideFeed.items.map((item) => (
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

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="eyebrow">System guides</div>
            <h2 className="section-title">Move through the site by body system</h2>
          </div>
          <Link className="text-sm text-cyan-300" to="/topics">
            All topic pages
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {systemLanes.map((item) => {
            const Icon = item.icon;
            return (
              <Card className={`${homeTileClassName} space-y-4 p-5`} key={item.title}>
                <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
                <div className="absolute right-[-16%] top-[-14%] hidden h-24 w-24 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15 sm:block" />
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="eyebrow">Education lane</div>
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
        <div className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-white">More deep dives:</span>
            {deepDiveLanes.map((item) => (
              <Link
                className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-sm text-slate-200 transition hover:bg-white/10"
                key={item.label}
                to={item.to}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="eyebrow">Research lanes</div>
            <h2 className="section-title">Move through the content the way you think</h2>
          </div>
          <Link className="text-sm text-cyan-300" to="/research">
            Open research hub
          </Link>
        </div>
        <div className="grid gap-4 xl:grid-cols-3">
          {researchLanes.map((item) => {
            const Icon = item.icon;
            return (
              <Card className={`${homeTileClassName} space-y-4 p-5`} key={item.title}>
                <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
                <div className="absolute right-[-20%] top-[-18%] hidden h-32 w-32 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15 sm:block" />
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
      </section>

      <section className="grid gap-8 2xl:grid-cols-[1.3fr_1fr]">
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
            {featured.vendors.slice(0, 3).map((item) => (
              <VendorCard
                key={item.id}
                summary={getVendorCoverageSummary(data, item)}
                vendor={item}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
