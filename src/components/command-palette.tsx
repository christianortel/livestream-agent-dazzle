import { Search, X } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { buildSearchIndex } from "@/lib/catalog";
import { runSearch } from "@/lib/search";
import { useVaultData } from "@/hooks/use-vault-data";
import { useUiStore } from "@/store/use-ui-store";
import type { SearchResult } from "@/types/models";

export function CommandPalette() {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const data = useVaultData();
  const setCommandPaletteOpen = useUiStore((state) => state.setCommandPaletteOpen);
  const navigate = useNavigate();
  const hasQuery = deferredQuery.trim().length > 0;
  const hiddenPrefixes = ["/sources", "/notes", "/saved", "/favorites", "/packs", "/quality", "/internal"];

  const quickLinks = [
    { label: "Open Home", href: "/" },
    { label: "Open Compounds", href: "/peptides" },
    { label: "Open Research", href: "/research" },
    { label: "Open Vendors", href: "/vendors" },
    { label: "Open Calculator", href: "/calculator" },
    { label: "Open Assistant", href: "/assistant" },
  ];

  const routeShortcuts = useMemo(() => {
    if (!hasQuery) return [];
    const normalizedQuery = deferredQuery.trim().toLowerCase();
    return quickLinks
      .filter((item) => item.label.toLowerCase().includes(normalizedQuery))
      .map<SearchResult>((item) => ({
        id: `page-${item.href}`,
        entityType: "workspace",
        title: item.label.replace("Open ", ""),
        subtitle: "site shortcut",
        href: item.href,
        matchText: item.label,
        tags: ["page"],
        packLabel: undefined,
        packTags: [],
        score: 0,
      }));
  }, [deferredQuery, hasQuery]);

  const searchIndex = useMemo(() => {
    if (!hasQuery) return [];
    return buildSearchIndex(data);
  }, [data, hasQuery]);
  const searchResults = useMemo(() => {
    if (!hasQuery) return [];
    return [...routeShortcuts, ...runSearch(searchIndex, deferredQuery)]
      .filter((item) => !hiddenPrefixes.some((prefix) => item.href.startsWith(prefix)))
      .slice(0, 10);
  }, [deferredQuery, hasQuery, routeShortcuts, searchIndex]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/70 p-4 pt-20 backdrop-blur-xl">
      <div className="w-full max-w-3xl overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/95 shadow-panel">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <Search className="h-5 w-5 text-cyan-300" />
          <input
            autoFocus
            className="h-12 flex-1 bg-transparent text-base text-white outline-none placeholder:text-slate-500"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search compounds, vendors, research, or jump to a public page"
            value={query}
          />
          <button
            className="rounded-xl border border-white/10 p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
            onClick={() => setCommandPaletteOpen(false)}
            type="button"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!hasQuery ? (
          <div className="grid gap-2 p-4">
            {quickLinks.map((item) => (
              <button
                className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left text-sm text-slate-200 transition hover:bg-white/10"
                key={item.href}
                onClick={() => {
                  navigate(item.href);
                  setCommandPaletteOpen(false);
                }}
                type="button"
              >
                <span>{item.label}</span>
                <span className="text-xs uppercase tracking-[0.18em] text-slate-500">
                  Jump
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="max-h-[60vh] overflow-y-auto p-3">
            {searchResults.map((result) => (
              <button
                className="block w-full rounded-2xl px-4 py-3 text-left transition hover:bg-white/5"
                key={`${result.entityType}-${result.id}`}
                onClick={() => {
                  navigate(result.href);
                  setCommandPaletteOpen(false);
                  setQuery("");
                }}
                type="button"
              >
                <div className="text-sm font-semibold text-white">{result.title}</div>
                <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                  {(result.entityType === "workspace" ? "page" : result.entityType)} / {result.subtitle}
                </div>
                {result.packLabel ? (
                  <div className="mt-1 text-[10px] uppercase tracking-[0.18em] text-cyan-300">
                    {result.packLabel}
                  </div>
                ) : null}
                {result.packTags?.length ? (
                  <div className="mt-2 flex flex-wrap gap-2">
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
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
