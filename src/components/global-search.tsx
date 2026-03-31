import { useDeferredValue, useMemo } from "react";
import { Search } from "lucide-react";
import { Link } from "react-router-dom";
import { buildSearchIndex } from "@/lib/catalog";
import { runSearch } from "@/lib/search";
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
      { id: "page-assistant", entityType: "workspace" as const, title: "Assistant", subtitle: "site page", href: "/assistant", matchText: "assistant chat peptides peds bloodwork training", tags: ["page", "assistant"], packLabel: undefined, packTags: [] as string[], score: 0 },
    ].filter((item) => `${item.title} ${item.matchText}`.toLowerCase().includes(normalizedQuery));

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
