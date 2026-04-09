import { useDeferredValue, useMemo } from "react";
import { Search } from "lucide-react";
import { Link } from "react-router-dom";
import { buildSearchIndex } from "@/lib/catalog";
import { matchesSearchQueryText, runSearch } from "@/lib/search";
import { cn, truncate } from "@/lib/utils";
import type { Favorite, RecentView, UserNote } from "@/types/models";
import type {
  Article,
  Category,
  Document,
  PeptideCompound,
  Source,
  Topic,
  Transcript,
  Vendor,
  VendorProduct,
} from "@/types/models";
import type { SearchResult } from "@/types/models";

interface GlobalSearchProps {
  query: string;
  onQueryChange: (value: string) => void;
  className?: string;
  showResults?: boolean;
  data: {
    categories: Category[];
    topics: Topic[];
    sources: Source[];
    vendors: Vendor[];
    vendorProducts: VendorProduct[];
    peptides: PeptideCompound[];
    articles: Article[];
    documents: Document[];
    transcripts: Transcript[];
    notes: UserNote[];
    favorites: Favorite[];
    recentViews: RecentView[];
  };
}

export function GlobalSearch({
  query,
  onQueryChange,
  className,
  showResults = true,
  data,
}: GlobalSearchProps) {
  const hiddenPrefixes = ["/sources", "/notes", "/saved", "/favorites", "/packs", "/quality", "/internal"];
  const deferredQuery = useDeferredValue(query);
  const hasQuery = deferredQuery.trim().length > 0;
  const searchIndex = useMemo(() => {
    if (!hasQuery) return [];
    return buildSearchIndex(data);
  }, [data, hasQuery]);
  const results = useMemo(() => {
    if (!hasQuery) return [];
    const normalizedQuery = deferredQuery.trim().toLowerCase();
    const routeShortcuts: SearchResult[] = [
      { id: "page-home", entityType: "workspace" as const, title: "Home", subtitle: "site page", href: "/", matchText: "home trending compounds categories vendors assistant", tags: ["page", "home"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-compounds", entityType: "workspace" as const, title: "Compounds", subtitle: "site page", href: "/peptides", matchText: "compounds peptides directory mechanisms categories", tags: ["page", "compounds"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-research", entityType: "workspace" as const, title: "Research", subtitle: "site page", href: "/research", matchText: "research studies creator insights guides ai research", tags: ["page", "research"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-vendors", entityType: "workspace" as const, title: "Vendors", subtitle: "site page", href: "/vendors", matchText: "vendors supplier products peptides coa quality", tags: ["page", "vendors"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-calculator", entityType: "workspace" as const, title: "Calculator", subtitle: "site page", href: "/calculator", matchText: "calculator vial draw reconstitution dosage", tags: ["page", "calculator"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-bloodwork", entityType: "workspace" as const, title: "Bloodwork", subtitle: "site page", href: "/bloodwork", matchText: "bloodwork labs cbc cmp lipids endocrine markers estradiol fertility hematocrit", tags: ["page", "bloodwork"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-metabolic", entityType: "workspace" as const, title: "Metabolic", subtitle: "site page", href: "/metabolic", matchText: "metabolic appetite glp-1 insulin sensitivity glucose thyroid diet phase cutting semaglutide tirzepatide metformin", tags: ["page", "metabolic"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-insulin", entityType: "workspace" as const, title: "Insulin", subtitle: "site page", href: "/insulin", matchText: "insulin sensitivity glucose fasting glucose a1c glp-1 metformin nutrient partitioning appetite glycemic control", tags: ["page", "insulin"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-endocrine", entityType: "workspace" as const, title: "Endocrine", subtitle: "site page", href: "/endocrine", matchText: "endocrine fertility estrogen hcg hmg enclomiphene suppression recovery prolactin libido bloodwork", tags: ["page", "endocrine"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-estrogen", entityType: "workspace" as const, title: "Estrogen", subtitle: "site page", href: "/estrogen", matchText: "estrogen estradiol aromatization ai overcorrection symptom overlap endocrine water retention libido bloodwork", tags: ["page", "estrogen"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-recovery", entityType: "workspace" as const, title: "Recovery", subtitle: "site page", href: "/recovery", matchText: "recovery rehab tissue repair injury healing bpc-157 tb-500 ghk-cu cartalax inflammation", tags: ["page", "recovery"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-longevity", entityType: "workspace" as const, title: "Longevity", subtitle: "site page", href: "/longevity", matchText: "longevity healthspan bioregulators resilience thymalin epitalon pinealon cardiogen metformin aging", tags: ["page", "longevity"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-cognition", entityType: "workspace" as const, title: "Cognition", subtitle: "site page", href: "/cognition", matchText: "cognition nootropics semax selank na-semax amidate focus memory calm dihexa cerebrolysin methylene blue", tags: ["page", "cognition"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-nootropics", entityType: "workspace" as const, title: "Nootropics", subtitle: "site page", href: "/nootropics", matchText: "nootropics peptide nootropics semax selank na-semax amidate calm focus mental load stress cognition", tags: ["page", "nootropics"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-gh-axis", entityType: "workspace" as const, title: "GH Axis", subtitle: "site page", href: "/gh-axis", matchText: "gh axis secretagogues sermorelin cjc-1295 ipamorelin tesamorelin mk-677 igf-1 lr3 growth hormone", tags: ["page", "gh-axis"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-appearance", entityType: "workspace" as const, title: "Appearance", subtitle: "site page", href: "/appearance", matchText: "appearance aesthetics skin tanning ghk-cu melanotan pt-141 cosmetic copper peptide looksmaxing", tags: ["page", "appearance"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-sexual-health", entityType: "workspace" as const, title: "Sexual Health", subtitle: "site page", href: "/sexual-health", matchText: "sexual health libido pt-141 oxytocin hcg hmg enclomiphene fertility estrogen endocrine", tags: ["page", "sexual-health"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-ped-education", entityType: "workspace" as const, title: "PED Education", subtitle: "site page", href: "/ped-education", matchText: "ped education harm reduction protocols bloodwork fertility endocrine steroids risk monitoring", tags: ["page", "ped-education"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-training", entityType: "workspace" as const, title: "Training", subtitle: "site page", href: "/training", matchText: "training performance hypertrophy conditioning anabolic output cardarine l-carnitine mk-677 igf-1 lr3", tags: ["page", "training"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-anabolic", entityType: "workspace" as const, title: "Anabolic", subtitle: "site page", href: "/anabolic", matchText: "anabolic signaling igf myostatin hypertrophy mk-677 follistatin igf-1 lr3 mechanism", tags: ["page", "anabolic"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-immune", entityType: "workspace" as const, title: "Immune Support", subtitle: "site page", href: "/immune", matchText: "immune support thymosin alpha-1 thymalin resilience gut inflammation recovery stress zinc thymulin", tags: ["page", "immune"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-sleep-stress", entityType: "workspace" as const, title: "Sleep and Stress", subtitle: "site page", href: "/sleep-stress", matchText: "sleep stress recovery rhythm nighttime anxiety overreaching calm focus gh axis sleep architecture dsip semax selank", tags: ["page", "sleep-stress"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-thyroid", entityType: "workspace" as const, title: "Thyroid", subtitle: "site page", href: "/thyroid", matchText: "thyroid metabolism diet phase fatigue output bottleneck insulin glucose t3 t4 metabolic pace cutting", tags: ["page", "thyroid"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-gut-inflammation", entityType: "workspace" as const, title: "Gut and Inflammation", subtitle: "site page", href: "/gut-inflammation", matchText: "gut inflammation barrier stress digestive irritation bpc-157 vip recovery immune support gi tract gut health", tags: ["page", "gut-inflammation"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-fertility", entityType: "workspace" as const, title: "Fertility", subtitle: "site page", href: "/fertility", matchText: "fertility planning hcg hmg serm enclomiphene suppression restoration preservation semen lh fsh estrogen endocrine", tags: ["page", "fertility"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-diet-phase", entityType: "workspace" as const, title: "Diet Phase", subtitle: "site page", href: "/diet-phase", matchText: "diet phase cutting fat loss adherence appetite plateau glucose insulin thyroid slowdown metabolic friction", tags: ["page", "diet-phase"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-pharmacology", entityType: "workspace" as const, title: "Pharmacology", subtitle: "site page", href: "/pharmacology", matchText: "pharmacology mechanism receptor half-life timing interactions overlap evidence confidence mechanism reading", tags: ["page", "pharmacology"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "page-assistant", entityType: "workspace" as const, title: "Assistant", subtitle: "site page", href: "/assistant", matchText: "assistant chat peptides peds bloodwork training", tags: ["page", "assistant"], packLabel: undefined, packTags: [] as string[], score: 0 },
    ].filter((item) => matchesSearchQueryText([item.title, item.matchText], normalizedQuery));

    return [...routeShortcuts, ...runSearch(searchIndex, deferredQuery)]
      .filter((item) => !hiddenPrefixes.some((prefix) => item.href.startsWith(prefix)))
      .slice(0, 8);
  }, [deferredQuery, hasQuery, searchIndex]);

  return (
    <div className={cn("relative", className)}>
      <label className="relative block">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          className="h-14 w-full rounded-3xl border border-white/10 bg-slate-950/70 pl-12 pr-5 text-sm text-white outline-none ring-0 placeholder:text-slate-500 focus:border-cyan-300/50"
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search compounds, vendors, research, topics, and public pages"
          value={query}
        />
      </label>

      {showResults && hasQuery ? (
        <div className="absolute top-[calc(100%+0.75rem)] z-40 w-full overflow-hidden rounded-3xl border border-white/10 bg-slate-950/95 shadow-panel backdrop-blur-2xl">
          {results.map((result) => (
            <Link
              className="block border-b border-white/5 px-4 py-3 transition hover:bg-white/5"
              key={`${result.entityType}-${result.id}`}
              to={result.href}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                <div className="text-sm font-semibold text-white">{result.title}</div>
                <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                  {result.subtitle || result.entityType}
                  </div>
                  {result.packLabel ? (
                    <div className="text-[10px] uppercase tracking-[0.18em] text-cyan-300">
                      {result.packLabel}
                    </div>
                  ) : null}
                  <div className="text-sm text-slate-300">{truncate(result.matchText, 120)}</div>
                  {result.packTags?.length ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {result.packTags.slice(0, 3).map((tag) => (
                        <span
                          className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-slate-400"
                          key={tag}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="text-xs uppercase tracking-[0.18em] text-cyan-300">
                  {result.entityType === "workspace" ? "page" : result.entityType}
                </div>
              </div>
            </Link>
          ))}
          {!results.length ? (
            <div className="px-4 py-5 text-sm text-slate-400">
              No matches in the current site index.
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
