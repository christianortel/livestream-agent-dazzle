import Fuse from "fuse.js";
import type { SearchResult } from "@/types/models";

const fuseCache = new WeakMap<SearchResult[], Fuse<SearchResult>>();

export function runSearch(items: SearchResult[], query: string) {
  if (!query.trim()) {
    return items.slice(0, 12);
  }

  let fuse = fuseCache.get(items);
  if (!fuse) {
    fuse = new Fuse(items, {
      threshold: 0.32,
      includeScore: true,
      keys: [
        { name: "title", weight: 0.45 },
        { name: "subtitle", weight: 0.1 },
        { name: "matchText", weight: 0.35 },
        { name: "tags", weight: 0.1 },
      ],
    });
    fuseCache.set(items, fuse);
  }

  return fuse.search(query).map((result) => ({
    ...result.item,
    score: result.score ?? 0,
  }));
}
