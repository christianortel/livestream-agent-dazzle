import Fuse from "fuse.js";
import type { SearchResult } from "@/types/models";

const fuseCache = new WeakMap<SearchResult[], Fuse<SearchResult>>();

const SEARCH_SYNONYM_MAP: Record<string, string[]> = {
  "pt141": ["pt-141", "pt 141", "bremelanotide"],
  "mt1": ["mt-1", "mt 1", "melanotan i", "melanotan 1"],
  "mt2": ["mt-2", "mt 2", "melanotan ii", "melanotan 2"],
  "ghkcu": ["ghk-cu", "ghk cu", "copper peptide"],
  "bpc157": ["bpc-157", "bpc 157"],
  "tb500": ["tb-500", "tb 500", "thymosin beta 4", "thymosin beta-4"],
  "ghrp2": ["ghrp-2", "ghrp 2"],
  "ghrp6": ["ghrp-6", "ghrp 6"],
  "cjc1295": ["cjc-1295", "cjc 1295"],
  "igf1": ["igf-1", "igf 1"],
  "igf1lr3": ["igf-1 lr3", "igf 1 lr3", "igf-1-lr3"],
  "igf1des": ["igf-1 des", "igf 1 des", "igf des"],
  "glp1": ["glp-1", "glp 1"],
  "bacwater": ["bac water", "bacteriostatic water"],
  "hcg": ["human chorionic gonadotropin"],
  "hmg": ["human menopausal gonadotropin"],
  "hgh": ["growth hormone", "human growth hormone", "gh"],
  "gh": ["growth hormone", "hgh"],
  "sema": ["semaglutide"],
  "tirz": ["tirzepatide"],
  "triz": ["tirzepatide"],
  "reta": ["retatrutide"],
  "enclo": ["enclomiphene"],
  "vip": ["vasoactive intestinal peptide"],
  "na semax amidate": ["na-semax amidate", "n acetyl semax amidate"],
};

const SEARCH_ENTITY_PRIORITY: Record<SearchResult["entityType"], number> = {
  peptide: 0,
  topic: 1,
  category: 2,
  vendor: 3,
  article: 4,
  transcript: 5,
  document: 6,
  source: 7,
  note: 8,
  workspace: 9,
};

interface SearchVariant {
  normalized: string;
  compact: string;
  penalty: number;
}

function normalizeSearchValue(value: string) {
  return value
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function compactSearchValue(value: string) {
  return normalizeSearchValue(value).replace(/\s+/g, "");
}

function addVariant(variants: Set<string>, value?: string) {
  if (!value) return;
  const normalized = normalizeSearchValue(value);
  if (normalized) variants.add(normalized);
  const compact = compactSearchValue(value);
  if (compact) variants.add(compact);
}

function pushQueryVariant(
  variants: Map<string, SearchVariant>,
  value: string | undefined,
  penalty: number,
) {
  if (!value) return;
  const normalized = normalizeSearchValue(value);
  const compact = compactSearchValue(value);
  if (!normalized && !compact) return;

  const key = `${normalized}::${compact}`;
  const existing = variants.get(key);
  if (!existing || penalty < existing.penalty) {
    variants.set(key, { normalized, compact, penalty });
  }
}

function getQueryVariants(query: string) {
  const variants = new Map<string, SearchVariant>();
  const normalized = normalizeSearchValue(query);
  const compact = compactSearchValue(query);
  pushQueryVariant(variants, query, 0);
  pushQueryVariant(variants, normalized, 0);
  pushQueryVariant(variants, compact, 0);

  const keys = [normalized, compact, ...normalized.split(" ").filter(Boolean)];
  for (const key of keys) {
    const matches = SEARCH_SYNONYM_MAP[key];
    if (!matches?.length) continue;
    for (const match of matches) {
      pushQueryVariant(variants, match, 1);
    }
  }

  return [...variants.values()].sort(
    (left, right) =>
      left.penalty - right.penalty ||
      right.normalized.length - left.normalized.length ||
      right.compact.length - left.compact.length,
  );
}

function getDirectMatchRank(texts: Array<string | undefined>, query: string) {
  const normalizedFields = texts
    .map((text) => normalizeSearchValue(text ?? ""))
    .filter(Boolean);
  const compactFields = normalizedFields.map((field) => field.replace(/\s+/g, ""));
  let bestRank = Number.POSITIVE_INFINITY;

  for (const variant of getQueryVariants(query)) {
    const normalizedVariant = variant.normalized;
    const compactVariant = variant.compact;
    if (!normalizedVariant && !compactVariant) continue;

    for (let index = 0; index < normalizedFields.length; index += 1) {
      const field = normalizedFields[index];
      const compactField = compactFields[index];

      if (
        (normalizedVariant && field === normalizedVariant) ||
        (compactVariant && compactField === compactVariant)
      ) {
        bestRank = Math.min(bestRank, variant.penalty);
        continue;
      }
      if (
        (normalizedVariant &&
          (field.startsWith(`${normalizedVariant} `) ||
            field.endsWith(` ${normalizedVariant}`) ||
            field.includes(` ${normalizedVariant} `))) ||
        (compactVariant && compactVariant.length >= 5 && compactField.startsWith(compactVariant))
      ) {
        bestRank = Math.min(bestRank, variant.penalty + 1);
        continue;
      }
      if (normalizedVariant && normalizedVariant.length >= 5 && field.includes(normalizedVariant)) {
        bestRank = Math.min(bestRank, variant.penalty + 2);
        continue;
      }
      if (compactVariant && compactVariant.length >= 5 && compactField.includes(compactVariant)) {
        bestRank = Math.min(bestRank, variant.penalty + 3);
      }
    }
  }

  return bestRank;
}

function getSearchItemDirectMatchRank(item: SearchResult, query: string) {
  const identityRank = getDirectMatchRank([item.title, item.subtitle, ...(item.searchTerms ?? [])], query);
  const contextRank = getDirectMatchRank([item.matchText, ...(item.tags ?? [])], query);
  const entityPenalty = SEARCH_ENTITY_PRIORITY[item.entityType] / 100;

  if (Number.isFinite(identityRank)) return identityRank + entityPenalty;
  if (Number.isFinite(contextRank)) return contextRank + 20 + entityPenalty;
  return Number.POSITIVE_INFINITY;
}

export function matchesSearchQueryText(texts: Array<string | undefined>, query: string) {
  if (!query.trim()) return true;
  return Number.isFinite(getDirectMatchRank(texts, query));
}

export function runSearch(items: SearchResult[], query: string) {
  if (!query.trim()) {
    return items.slice(0, 12);
  }

  let fuse = fuseCache.get(items);
  if (!fuse) {
    fuse = new Fuse(items, {
      threshold: 0.3,
      includeScore: true,
      ignoreLocation: true,
      keys: [
        { name: "title", weight: 0.42 },
        { name: "searchTerms", weight: 0.32 },
        { name: "subtitle", weight: 0.08 },
        { name: "matchText", weight: 0.12 },
        { name: "tags", weight: 0.08 },
      ],
    });
    fuseCache.set(items, fuse);
  }

  const directMatches = items
    .map((item) => ({
      item,
      rank: getSearchItemDirectMatchRank(item, query),
    }))
    .filter((entry) => Number.isFinite(entry.rank))
    .map((item) => ({
      ...item.item,
      score: -100 + item.rank,
    }));

  const seen = new Set(directMatches.map((item) => `${item.entityType}:${item.id}`));
  const fuzzyResults = new Map<string, SearchResult>();
  for (const variant of getQueryVariants(query).slice(0, 8)) {
    const queryText = variant.normalized || variant.compact;
    if (!queryText) continue;
    for (const result of fuse.search(queryText)) {
      const key = `${result.item.entityType}:${result.item.id}`;
      if (seen.has(key)) continue;
      const candidate = {
        ...result.item,
        score:
          (result.score ?? 0) +
          variant.penalty / 100 +
          SEARCH_ENTITY_PRIORITY[result.item.entityType] / 1000,
      };
      const existing = fuzzyResults.get(key);
      if (!existing || candidate.score < existing.score) {
        fuzzyResults.set(key, candidate);
      }
    }
  }

  const sortedDirectMatches = [...directMatches].sort(
    (left, right) => left.score - right.score || left.title.localeCompare(right.title),
  );
  const sortedFuzzyResults = [...fuzzyResults.values()].sort(
    (left, right) => left.score - right.score || left.title.localeCompare(right.title),
  );

  return [...sortedDirectMatches, ...sortedFuzzyResults];
}
