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
      { id: "workspace-research", entityType: "workspace" as const, title: "Research", subtitle: "workspace shortcut", href: "/research", matchText: "research hub articles documents transcripts sources packs", tags: ["research"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "workspace-articles", entityType: "workspace" as const, title: "Articles", subtitle: "advanced workbench", href: "/articles", matchText: "articles literature imported articles advanced workbench", tags: ["articles"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "workspace-documents", entityType: "workspace" as const, title: "Documents", subtitle: "advanced workbench", href: "/documents", matchText: "documents files ingestion import workbench", tags: ["documents"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "workspace-transcripts", entityType: "workspace" as const, title: "Transcripts", subtitle: "advanced workbench", href: "/transcripts", matchText: "transcripts youtube vigorous steve mpmd advanced workbench", tags: ["transcripts"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "workspace-sources", entityType: "workspace" as const, title: "Sources", subtitle: "provenance workbench", href: "/sources", matchText: "sources provenance origins registry", tags: ["sources"], packLabel: undefined, packTags: [] as string[], score: 0 },
      { id: "workspace-packs", entityType: "workspace" as const, title: "Packs", subtitle: "collection workbench", href: "/packs", matchText: "packs collections themed research", tags: ["packs"], packLabel: undefined, packTags: [] as string[], score: 0 },
    ].filter((item) => `${item.title} ${item.matchText}`.toLowerCase().includes(normalizedQuery));

    return [...routeShortcuts, ...runSearch(searchIndex, deferredQuery)].slice(0, 8);
  }, [deferredQuery, hasQuery, searchIndex]);

  return (
    <div className={cn("relative", className)}>
      <label className="relative block">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          className="h-14 w-full rounded-3xl border border-white/10 bg-slate-950/70 pl-12 pr-5 text-sm text-white outline-none ring-0 placeholder:text-slate-500 focus:border-cyan-300/50"
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search compounds, vendors, notes, and research workbenches"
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
                  {result.entityType}
                </div>
              </div>
            </Link>
          ))}
          {!results.length ? (
            <div className="px-4 py-5 text-sm text-slate-400">
              No matches in the current offline vault.
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
