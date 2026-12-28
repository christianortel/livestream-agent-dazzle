import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Clock3,
  ExternalLink,
  FlaskConical,
  PackageCheck,
  ShieldCheck,
  Syringe,
} from "lucide-react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { ArticleCard, DocumentCard, PeptideCard, TranscriptCard, VendorLogoTile } from "@/components/cards";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { DetailSection } from "@/components/detail-section";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useVaultData } from "@/hooks/use-vault-data";
import { recordRecentView } from "@/lib/actions";
import {
  getPeptideCoverageSnapshot,
  getPeptidePresentation,
  getPeptideVendorContextLabel,
  getPeptideVendorContextMode,
  getVendorDetailAccessLabel,
  isChemistryReady,
  isPeptideFullyReady,
  isProtocolReady,
  productDetailRouteIsGated,
  productHasTestingHubEvidence,
} from "@/lib/catalog";
import {
  isLiteratureArticle,
  sortLiteratureArticles,
  sortPracticalArticles,
  sortTranscripts,
} from "@/lib/reading";
import { matchesSearchQueryText } from "@/lib/search";
import {
  cleanDisplayText,
  cleanVendorProductName,
  cn,
  getVendorProductSourceTier,
  hasPurityValue,
  isFallbackVendorProduct,
  isLegacyVendorProduct,
} from "@/lib/utils";
import type {
  PeptideCompoundGuide,
  PeptideDoseGuide,
  PeptidePharmacokineticProfile,
  PeptideResearchIndication,
  PeptideSideEffect,
} from "@/types/models";

const INITIAL_VISIBLE_PEPTIDES = 24;
const LOAD_MORE_PEPTIDES = 24;

function joinText(values: string[]) {
  return values.filter(Boolean).join(" / ");
}

function splitSentences(text?: string) {
  if (!text) return [];
  return text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function findSignalSentence(texts: Array<string | undefined>, keywords: string[]) {
  const loweredKeywords = keywords.map((keyword) => keyword.toLowerCase());
  for (const text of texts) {
    for (const sentence of splitSentences(text)) {
      const lowered = sentence.toLowerCase();
      if (loweredKeywords.some((keyword) => lowered.includes(keyword))) {
        return sentence;
      }
    }
  }
  return undefined;
}

function findGuideFactValue(
  facts: Array<{ label: string; value: string }> | undefined,
  patterns: string[],
) {
  if (!facts?.length) return undefined;
  const normalizedPatterns = patterns.map((pattern) => pattern.toLowerCase());
  return (
    facts.find((fact) =>
      normalizedPatterns.some((pattern) => fact.label.toLowerCase().includes(pattern)),
    )?.value ?? facts[0]?.value
  );
}

function guideBadgeTone(level: string) {
  if (level.includes("critical") || level.includes("extreme")) return "default";
  if (level.includes("medium") || level.includes("moderate")) return "muted";
  return "default";
}

function collectGuideSideEffects(guide?: PeptideDoseGuide) {
  const effects = new Map<string, PeptideSideEffect>();
  for (const option of guide?.dosageOptions ?? []) {
    for (const effect of option.sideEffects) {
      if (!effects.has(effect.id)) effects.set(effect.id, effect);
    }
  }
  return [...effects.values()];
}

function uniqueGuideMethods(guides: PeptideDoseGuide[]) {
  return [...new Set(guides.map((guide) => guide.administrationMethod.name).filter(Boolean))];
}

function isChemistryFieldApplicable(item: { chemicalProfile?: { notes?: string } }, fieldValue?: string) {
  return Boolean(fieldValue || !item.chemicalProfile?.notes);
}

function indicationTone(status: string) {
  const normalized = status.toLowerCase();
  if (normalized.includes("most") || normalized.includes("primary") || normalized.includes("core")) {
    return "border-emerald-400/20 bg-emerald-400/10 text-emerald-100";
  }
  if (normalized.includes("high") || normalized.includes("effective")) {
    return "border-cyan-400/20 bg-cyan-400/10 text-cyan-100";
  }
  if (normalized.includes("support") || normalized.includes("moderate") || normalized.includes("common")) {
    return "border-amber-400/20 bg-amber-400/10 text-amber-100";
  }
  return "border-white/10 bg-white/[0.03] text-slate-300";
}

function buildPkCurvePath(profile: PeptidePharmacokineticProfile) {
  const width = 560;
  const height = 220;
  const paddingX = 18;
  const paddingY = 16;
  const maxHour = Math.max(...profile.points.map((point) => point.hour), 1);

  return profile.points
    .map((point, index) => {
      const x = paddingX + (point.hour / maxHour) * (width - paddingX * 2);
      const y =
        height -
        paddingY -
        (Math.max(Math.min(point.relativeLevel, 100), 0) / 100) * (height - paddingY * 2);
      return `${index === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

function PharmacokineticsCard({
  guide,
}: {
  guide: NonNullable<PeptideCompoundGuide["pharmacokinetics"]>;
}) {
  const path = buildPkCurvePath(guide);
  const lastHour = Math.max(...guide.points.map((point) => point.hour), 1);
  const endLabel = guide.window === "30d" ? "30d" : `${Math.round(lastHour)}h`;

  return (
    <div className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5">
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Peak</div>
          <div className="mt-2 text-lg font-semibold text-white">{guide.peak}</div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Half-life</div>
          <div className="mt-2 text-lg font-semibold text-white">{guide.halfLife}</div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Cleared</div>
          <div className="mt-2 text-lg font-semibold text-white">{guide.clearance}</div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Window</div>
          <div className="mt-2 text-lg font-semibold text-white">{guide.window}</div>
        </div>
      </div>
      <div className="mt-5 overflow-hidden rounded-[1.5rem] border border-white/10 bg-slate-950/50 p-4">
        <svg className="h-auto w-full" viewBox="0 0 560 220">
          {[25, 50, 75].map((level) => {
            const y = 220 - 16 - (level / 100) * (220 - 32);
            return (
              <line
                key={level}
                x1="18"
                x2="542"
                y1={y}
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeDasharray="6 8"
              />
            );
          })}
          <path d={path} fill="none" stroke="rgb(34 211 238)" strokeWidth="4" strokeLinecap="round" />
          {guide.points.map((point) => {
            const x = 18 + (point.hour / lastHour) * (560 - 36);
            const y = 220 - 16 - (Math.max(Math.min(point.relativeLevel, 100), 0) / 100) * (220 - 32);
            return <circle key={`${point.hour}-${point.relativeLevel}`} cx={x} cy={y} r="4.5" fill="white" />;
          })}
        </svg>
        <div className="mt-3 flex items-center justify-between text-xs uppercase tracking-[0.18em] text-slate-500">
          <span>Dose</span>
          <span>{Math.round(lastHour / 2)}h</span>
          <span>{endLabel}</span>
        </div>
      </div>
      {(guide.referenceLabel || guide.referenceUrl) ? (
        <div className="mt-3 text-xs text-slate-400">
          {guide.referenceUrl ? (
            <a className="text-cyan-300 hover:text-cyan-200" href={guide.referenceUrl} rel="noreferrer" target="_blank">
              {guide.referenceLabel ?? "Open timing reference"}
            </a>
          ) : (
            <span>{guide.referenceLabel}</span>
          )}
        </div>
      ) : null}
    </div>
  );
}

function getVendorProductPrimaryAction(
  product: NonNullable<ReturnType<typeof useVaultData>["vendorProducts"][number]>,
  vendor?: ReturnType<typeof useVaultData>["vendors"][number],
) {
  const sourceTier = getVendorProductSourceTier(product.importMeta?.sourceSite, product.productUrl);
  const isArchivedLegacyRoute =
    sourceTier === "legacy-exact" &&
    /No current public main-site route was verified/i.test(product.importMeta?.notes ?? "");
  const testingHubUrl = vendor?.contact.find((item) => /testing/i.test(item.label))?.url;
  const detailRouteIsGated = vendor ? productDetailRouteIsGated(product, vendor) : false;
  const hasTestingHubEvidence = productHasTestingHubEvidence(product, testingHubUrl);
  if (detailRouteIsGated && hasTestingHubEvidence) {
    return {
      href: testingHubUrl ?? product.importMeta?.listUrl ?? product.productUrl,
      label: "Open testing evidence",
      detailRouteIsGated,
      hasTestingHubEvidence,
    };
  }
  if (detailRouteIsGated) {
    return {
      href: product.productUrl,
      label: "Open gated detail",
      detailRouteIsGated,
      hasTestingHubEvidence,
    };
  }
  if (isArchivedLegacyRoute) {
    return {
      href: product.productUrl,
      label: "Open archived route",
      detailRouteIsGated,
      hasTestingHubEvidence,
    };
  }
  if (sourceTier === "legacy-exact") {
    return {
      href: product.productUrl,
      label: "Open legacy route",
      detailRouteIsGated,
      hasTestingHubEvidence,
    };
  }
  return {
    href: product.productUrl,
    label: "Open product",
    detailRouteIsGated,
    hasTestingHubEvidence,
  };
}

export function PeptidesPage() {
  const data = useVaultData();
  const [params, setParams] = useSearchParams();
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_PEPTIDES);
  const query = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const vendor = params.get("vendor") ?? "";
  const favoritesOnly = params.get("favorites") === "true";
  const sort = params.get("sort") ?? "featured";
  const audit = params.get("audit") ?? "";

  const items = useMemo(() => {
    const filtered = data.peptides.filter((item) => {
      const itemVendorIds = new Set([
        ...(item.vendorIds ?? []),
        ...data.vendorProducts
          .filter((product) => product.peptideId === item.id)
          .map((product) => product.vendorId),
      ]);
      const matchesQuery =
        !query ||
        matchesSearchQueryText(
          [
            item.name,
            item.slug,
            ...item.aliases,
            ...(item.peptipediaEnrichment?.matchedAliases ?? []),
            item.summary,
            item.overview,
            item.mechanism,
            ...(item.potentialResearchFields ?? []),
            ...(item.researchApplications ?? []),
            ...(item.tagIds ?? []),
            ...item.categoryIds
              .map((categoryId) => data.categories.find((entry) => entry.id === categoryId)?.name)
              .filter(Boolean),
            ...item.topicIds
              .map((topicId) => data.topics.find((entry) => entry.id === topicId)?.name)
              .filter(Boolean),
          ],
          query,
        );
      const matchesCategory = !category || item.categoryIds.includes(category);
      const matchesVendor = !vendor || itemVendorIds.has(vendor);
      const isFavorite = data.favorites.some(
        (favorite) => favorite.entityType === "peptide" && favorite.entityId === item.id,
      );
      const coverage = getPeptideCoverageSnapshot(data, item);
      const matchesAudit =
        !audit ||
        (audit === "missing-image" && !coverage.hasProductImage && !coverage.hasStructureImage) ||
        (audit === "missing-chemistry" && !isChemistryReady(item)) ||
        (audit === "missing-protocol" && !isProtocolReady(item, coverage)) ||
        (audit === "missing-structure-image" && !item.chemicalProfile?.structureImageUrl) ||
        (audit === "missing-iupac" &&
          !item.chemicalProfile?.iupacName &&
          !item.chemicalProfile?.notes) ||
        (audit === "missing-molecular-mass" &&
          !item.chemicalProfile?.molecularMass &&
          !item.chemicalProfile?.notes) ||
        (audit === "missing-formula" &&
          !item.chemicalProfile?.chemicalFormula &&
          !item.chemicalProfile?.notes) ||
        (audit === "missing-dose-guide" && !coverage.hasDoseGuides) ||
        (audit === "missing-vendor-coverage" && !coverage.hasVendorCoverage) ||
        (audit === "missing-direct-exact-vendor" && !coverage.hasDirectExactVendorCoverage) ||
        (audit === "missing-disclaimer" && !item.medicalDisclaimer) ||
        (audit === "legacy-vendor-coverage" && coverage.hasLegacyOnlyVendorCoverage) ||
        (audit === "fallback-vendor-coverage" && coverage.hasFallbackOnlyVendorCoverage) ||
        (audit === "missing-side-effects" && !coverage.hasSideEffects) ||
        (audit === "fully-populated" && coverage.completenessScore === 4) ||
        (audit === "baseline-complete" && isPeptideFullyReady(item, coverage));

      return (
        matchesQuery &&
        matchesCategory &&
        matchesVendor &&
        (!favoritesOnly || isFavorite) &&
        matchesAudit
      );
    });

    if (sort === "name") {
      return filtered.sort((left, right) => left.name.localeCompare(right.name));
    }
    if (sort === "updated") {
      return filtered.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
    }
    if (sort === "vendors") {
      return filtered.sort((left, right) => {
        const leftCoverage = getPeptideCoverageSnapshot(data, left);
        const rightCoverage = getPeptideCoverageSnapshot(data, right);
        const directDelta =
          Number(rightCoverage.hasDirectVendorProducts) - Number(leftCoverage.hasDirectVendorProducts);
        if (directDelta !== 0) return directDelta;
        const contextDelta = (right.vendorIds?.length ?? 0) - (left.vendorIds?.length ?? 0);
        if (contextDelta !== 0) return contextDelta;
        return Number(rightCoverage.hasVendorCoverage) - Number(leftCoverage.hasVendorCoverage);
      });
    }
    return filtered.sort((left, right) => Number(right.featured) - Number(left.featured));
  }, [audit, category, data, favoritesOnly, query, sort, vendor]);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_PEPTIDES);
  }, [audit, category, favoritesOnly, items.length, query, sort, vendor]);

  const visibleItems = useMemo(() => items.slice(0, visibleCount), [items, visibleCount]);
  const hasMoreItems = visibleItems.length < items.length;
  const featuredCategories = useMemo(
    () =>
      data.categories
        .filter((item) => item.featured)
        .slice(0, 6),
    [data.categories],
  );
  const activeFilterBadges = [
    category ? data.categories.find((item) => item.id === category)?.name : null,
    vendor ? data.vendors.find((item) => item.id === vendor)?.name : null,
    favoritesOnly ? "Favorites only" : null,
    sort !== "featured" ? sort.replace(/-/g, " ") : null,
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-8">
      <section className="panel space-y-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <div className="eyebrow">Compound explorer</div>
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">Peptides & compounds</h1>
            <p className="text-sm leading-7 text-slate-300">
              Browse compounds by category, mechanism, vendor context, dose guidance, and related
              research. This page is built for public exploration first, so you can move from a
              compound name to the right profile, reading, and vendor context quickly.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/compare">
              <Button variant="secondary">Compare compounds</Button>
            </Link>
            <Link to="/categories">
              <Button variant="ghost">Explore categories</Button>
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {featuredCategories.map((item) => (
            <button
              className={`rounded-full border px-3 py-1 text-xs uppercase tracking-[0.18em] transition ${
                category === item.id
                  ? "border-cyan-300/40 bg-cyan-400/10 text-cyan-100"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.06]"
              }`}
              key={item.id}
              onClick={() =>
                setParams((current) => {
                  if (category === item.id) current.delete("category");
                  else current.set("category", item.id);
                  return current;
                })
              }
              type="button"
            >
              {item.name}
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[0.84fr_2fr]">
        <div className="panel space-y-4 p-5 xl:sticky xl:top-24 xl:h-fit">
          <div>
            <div className="eyebrow">Filter compounds</div>
            <div className="mt-2 text-sm leading-7 text-slate-300">
              Narrow by compound name, category, vendor, or favorites. The main public filters stay
              focused on browsing and comparison instead of admin-style workflows.
            </div>
          </div>
          <input
            className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
            onChange={(event) =>
              setParams((current) => {
                if (event.target.value) current.set("q", event.target.value);
                else current.delete("q");
                return current;
              })
            }
            placeholder="Search compounds, aliases, mechanisms, or use cases"
            value={query}
          />
          <select
            className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
            onChange={(event) =>
              setParams((current) => {
                if (event.target.value) current.set("category", event.target.value);
                else current.delete("category");
                return current;
              })
            }
            value={category}
          >
            <option value="">All categories</option>
            {data.categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
            onChange={(event) =>
              setParams((current) => {
                if (event.target.value) current.set("vendor", event.target.value);
                else current.delete("vendor");
                return current;
              })
            }
            value={vendor}
          >
            <option value="">All vendors</option>
            {data.vendors.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
            onChange={(event) =>
              setParams((current) => {
                current.set("sort", event.target.value);
                return current;
              })
            }
            value={sort}
          >
            <option value="featured">Featured</option>
            <option value="name">Name</option>
            <option value="vendors">Vendor coverage</option>
            <option value="updated">Recently updated</option>
          </select>
          <label className="flex items-center gap-3 text-sm text-slate-300">
            <input
              checked={favoritesOnly}
              onChange={(event) =>
                setParams((current) => {
                  if (event.target.checked) current.set("favorites", "true");
                  else current.delete("favorites");
                  return current;
                })
              }
              type="checkbox"
            />
            Favorites only
          </label>
          <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">
            <div className="mb-2 flex items-center gap-2 text-white">
              <ShieldCheck className="h-4 w-4 text-cyan-300" />
              Research-first browsing
            </div>
            Use categories and compare mode when you want a faster public browsing path. Category,
            evidence, and vendor-coverage filters are there when you need to narrow the list further.
          </div>
        </div>

        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge variant="muted">{items.length} results</Badge>
            {items.length ? (
              <Badge variant="muted">
                Showing {visibleItems.length} of {items.length}
              </Badge>
            ) : null}
            {activeFilterBadges.map((item) => (
              <Badge key={item} variant="muted">
                {item}
              </Badge>
            ))}
          </div>
          {items.length ? (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visibleItems.map((item) => (
                  <PeptideCard
                    key={item.id}
                    peptide={item}
                    preview={getPeptidePresentation(data, item)}
                  />
                ))}
              </div>
              {hasMoreItems ? (
                <div className="mt-5 flex justify-center">
                  <Button
                    onClick={() => setVisibleCount((current) => current + LOAD_MORE_PEPTIDES)}
                    variant="secondary"
                  >
                    Load more compounds
                  </Button>
                </div>
              ) : null}
            </>
          ) : (
            <EmptyState
              description="Try widening the search or clearing one of the active filters."
              title="No compounds matched"
            />
          )}
        </div>
      </div>
    </div>
  );
}

export function PeptideDetailPage() {
  const { slug = "" } = useParams();
  const location = useLocation();
  const data = useVaultData();
  const item = data.peptides.find((entry) => entry.slug === slug);
  const [selectedVendorId, setSelectedVendorId] = useState("");
  const [selectedGuideId, setSelectedGuideId] = useState("");

  useEffect(() => {
    if (item) void recordRecentView("peptide", item.id, item.name, item.slug);
  }, [item]);

  if (!item) {
    return (
      <EmptyState
        description="The requested compound was not found in the current knowledge base."
        title="Compound not found"
      />
    );
  }

  const relatedArticles = data.articles.filter((article) =>
    article.relatedPeptideIds.includes(item.id),
  );
  const literatureArticles = sortLiteratureArticles(
    relatedArticles.filter((article) => isLiteratureArticle(article, data.sources)),
    data.sources,
  );
  const generalArticles = sortPracticalArticles(relatedArticles.filter(
    (article) => !literatureArticles.some((entry) => entry.id === article.id),
  ), data.sources);
  const featuredLiteratureArticles = literatureArticles.slice(0, 4);
  const featuredPracticalArticles = generalArticles.slice(0, 4);
  const remainingPracticalArticles = generalArticles.slice(featuredPracticalArticles.length);
  const relatedDocuments = data.documents.filter((document) =>
    document.relatedEntityIds.includes(item.id),
  );
  const relatedTranscripts = sortTranscripts(
    data.transcripts.filter((transcript) =>
      transcript.relatedPeptideIds.includes(item.id),
    ),
    data.sources,
  );
  const featuredTranscripts = relatedTranscripts.slice(0, 4);
  const remainingTranscripts = relatedTranscripts.slice(featuredTranscripts.length);
  const relatedTopics = data.topics.filter((topic) => item.topicIds.includes(topic.id));
  const relatedPeptides = data.peptides.filter((entry) => item.relatedPeptideIds.includes(entry.id));
  const categoryBadges = data.categories.filter((category) => item.categoryIds.includes(category.id));
  const vendorProducts = [...data.vendorProducts.filter((product) => product.peptideId === item.id)].sort(
    (left, right) => {
      const leftExact = Number(
        !isFallbackVendorProduct(left.importMeta?.sourceSite, left.productUrl),
      );
      const rightExact = Number(
        !isFallbackVendorProduct(right.importMeta?.sourceSite, right.productUrl),
      );
      if (leftExact !== rightExact) return rightExact - leftExact;
      const leftImage = Number(Boolean(left.imageUrl));
      const rightImage = Number(Boolean(right.imageUrl));
      return rightImage - leftImage;
    },
  );
  const directVendorIds = new Set(vendorProducts.map((product) => product.vendorId));
  const directVendors = data.vendors
    .filter((vendor) => directVendorIds.has(vendor.id))
    .sort((left, right) => {
      const leftProduct = vendorProducts.find((product) => product.vendorId === left.id);
      const rightProduct = vendorProducts.find((product) => product.vendorId === right.id);
      const leftExact = Number(
        leftProduct &&
          !isFallbackVendorProduct(leftProduct.importMeta?.sourceSite, leftProduct.productUrl),
      );
      const rightExact = Number(
        rightProduct &&
          !isFallbackVendorProduct(rightProduct.importMeta?.sourceSite, rightProduct.productUrl),
      );
      if (leftExact !== rightExact) return rightExact - leftExact;
      const leftImage = Number(Boolean(leftProduct?.imageUrl));
        const rightImage = Number(Boolean(rightProduct?.imageUrl));
        return rightImage - leftImage;
      });
  const inheritedVendorContextVendors = data.vendors
    .filter((vendor) => item.vendorIds?.includes(vendor.id) && !directVendorIds.has(vendor.id))
    .sort((left, right) => left.name.localeCompare(right.name));

  useEffect(() => {
    if (!vendorProducts.length) {
      setSelectedVendorId("");
      return;
    }

    if (!vendorProducts.some((product) => product.vendorId === selectedVendorId)) {
      setSelectedVendorId(vendorProducts[0].vendorId);
    }
  }, [selectedVendorId, vendorProducts]);

  useEffect(() => {
    const guides = item.doseGuides ?? [];
    if (!guides.length) {
      setSelectedGuideId("");
      return;
    }

    if (!guides.some((guide) => guide.id === selectedGuideId)) {
      setSelectedGuideId(guides[0].id);
    }
  }, [item.doseGuides, selectedGuideId]);

  useEffect(() => {
    const hashTarget = location.hash.replace(/^#/, "");
    if (!hashTarget) return;
    const target = document.getElementById(hashTarget);
    if (!target) return;
    window.requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [location.hash, item.id]);

  function jumpToDetailSection(href: string) {
    const targetId = href.replace(/^#/, "");
    if (!targetId) return;
    const target = document.getElementById(targetId);
    if (target) {
      window.requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
    if (window.location.hash !== `#${targetId}`) {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${targetId}`);
    }
  }

  const selectedProduct =
    vendorProducts.find((product) => product.vendorId === selectedVendorId) ?? vendorProducts[0];
  const vendorCoverage = getPeptideCoverageSnapshot(data, item);
  const vendorContextMode = getPeptideVendorContextMode(item, vendorCoverage);
  const hasDirectVendorOptions = vendorProducts.length > 0;
  const hasInheritedVendorContext = vendorContextMode === "inherited-context";
  const vendors = hasDirectVendorOptions ? directVendors : inheritedVendorContextVendors;
  const selectedVendor = vendors.find((vendor) => vendor.id === selectedProduct?.vendorId);
  const selectedProductLabel = selectedProduct
    ? cleanVendorProductName(selectedProduct.name, selectedVendor?.name, item.name)
    : undefined;
  const selectedProductAction = selectedProduct
    ? getVendorProductPrimaryAction(selectedProduct, selectedVendor)
    : undefined;
  const selectedProductDetailGated = selectedProductAction?.detailRouteIsGated ?? false;
  const selectedProductHasTestingEvidence = selectedProductAction?.hasTestingHubEvidence ?? false;
  const selectedVendorTestingHubUrl = selectedVendor?.contact.find((entry) => /testing/i.test(entry.label))?.url;
  const selectedVendorDetailAccessLabel = selectedVendor
    ? getVendorDetailAccessLabel(selectedVendor)
    : "Gated detail";
  const productsWithCertificateCount = vendorProducts.filter((product) => Boolean(product.certificateUrl)).length;
  const productsWithPurityCount = vendorProducts.filter((product) => hasPurityValue(product.purity)).length;
  const selectedGuide =
    item.doseGuides?.find((guide) => guide.id === selectedGuideId) ?? item.doseGuides?.[0];
  const selectedGuideEffects = useMemo(
    () => collectGuideSideEffects(selectedGuide),
    [selectedGuide],
  );
  const primaryDoseOption =
    selectedGuide?.dosageOptions.find((option) => option.isDefault) ?? selectedGuide?.dosageOptions[0];
  const guideMethods = uniqueGuideMethods(item.doseGuides ?? []);
  const compoundGuide = item.compoundGuide;
  const fieldOrigins = item.importMeta?.fieldOrigins ?? {};
  const peptipediaEnrichment = item.peptipediaEnrichment;
  const enrichmentDescriptors = Object.entries(peptipediaEnrichment?.descriptors ?? {});
  const enrichmentSequence =
    peptipediaEnrichment?.sequence && peptipediaEnrichment.sequence !== item.sequence
      ? peptipediaEnrichment.sequence
      : peptipediaEnrichment?.sequence;
  const storageSummary = findGuideFactValue(compoundGuide?.storage, ["storage temp", "storage", "handling"]);
  const topicFitSummary = findGuideFactValue(item.quickFacts, ["topic fit"]);
  const coverageSummary = findGuideFactValue(item.quickFacts, ["coverage"]);
  const cycleSummary =
    findGuideFactValue(compoundGuide?.protocolFacts, ["typical cycle", "cycle"]) ??
    primaryDoseOption?.schedule?.duration;
  const routeSummary =
    findGuideFactValue(compoundGuide?.protocolFacts, ["route"]) ?? selectedGuide?.administrationMethod.name;
  const guardrailSummary =
    findGuideFactValue(compoundGuide?.protocolFacts, ["guardrail", "warning", "caution"]) ??
    findGuideFactValue(item.quickFacts, ["guardrail", "warning", "caution"]);
  const reconstitutionSummary = compoundGuide?.reconstitutionSteps?.length
    ? `${compoundGuide.reconstitutionSteps.length} step${compoundGuide.reconstitutionSteps.length === 1 ? "" : "s"} attached`
    : selectedGuide
      ? "Protocol attached"
      : undefined;
  const pharmacokineticsSummary = compoundGuide?.pharmacokinetics
    ? `${compoundGuide.pharmacokinetics.peak} peak / ${compoundGuide.pharmacokinetics.halfLife} t1/2`
    : undefined;
  const evidenceSummaryCards = [
    coverageSummary ? { label: "Coverage", value: coverageSummary } : null,
    {
      label: "Reading depth",
      value: `${literatureArticles.length} lit / ${generalArticles.length} practical / ${relatedTranscripts.length} transcripts`,
    },
    routeSummary ? { label: "Primary route", value: routeSummary } : null,
    { label: "Vendor context", value: getPeptideVendorContextLabel(vendorContextMode) },
  ].filter(Boolean) as Array<{ label: string; value: string }>;
  const fitHighlights = [...new Set([
    topicFitSummary ? `Topic fit: ${topicFitSummary}` : null,
    ...(compoundGuide?.researchIndications
      ?.slice(0, 3)
      .map((indication) => `${indication.label} (${indication.status})`) ?? []),
    ...item.researchApplications.slice(0, 2),
  ].filter(Boolean))] as string[];
  const misconceptionSummary =
    guardrailSummary ??
    findSignalSentence(
      [
        item.summary,
        item.overview,
        item.mechanism,
        ...(compoundGuide?.researchIndications?.map((indication) => indication.note) ?? []),
      ],
      ["evidence", "narrow", "bounded", "tradeoff", "instead of", "fit", "tolerability", "overlap"],
    ) ??
    (coverageSummary
      ? /high/i.test(coverageSummary)
        ? "Higher public coverage still does not make this a universal fit. Route, timing, and adjacent-lane overlap still matter before the signal gets widened into a broad solution."
        : "This lane has enough public signal to study, but not enough to read as broad certainty or a one-compound fix. Keep the interpretation tied to narrow fit, context, and tradeoffs."
      : undefined);
  const overlapNames = relatedPeptides.slice(0, 3).map((entry) => entry.name);
  const overlapWarningSummary = overlapNames.length
    ? `Closest adjacent comparisons: ${joinText(overlapNames)}${
        relatedPeptides.length > overlapNames.length ? ` / +${relatedPeptides.length - overlapNames.length} more` : ""
      }. Keep comparisons narrow so overlapping lane effects do not get credited to the wrong compound.`
    : undefined;
  const misuseRiskSummary =
    findSignalSentence(
      [
        ...selectedGuideEffects.map((effect) => effect.protocolNotes),
        ...selectedGuideEffects.map((effect) => effect.description),
        ...(compoundGuide?.reconstitutionSteps?.map((step) => step.detail) ?? []),
      ],
      ["track", "interaction", "overlap", "tradeoff", "tolerability", "risk", "sleep", "pressure", "rebound", "stack", "monitor"],
    ) ??
    (selectedGuideEffects.length
      ? `${selectedGuideEffects
          .slice(0, 3)
          .map((effect) => effect.name)
          .join(", ")} are the first structured side-effect flags on the current guide.`
      : undefined);
  const evidenceFitReady =
    evidenceSummaryCards.length > 0 ||
    fitHighlights.length > 0 ||
    Boolean(misconceptionSummary || overlapWarningSummary || misuseRiskSummary);
  const guideSummaryCards = [
    storageSummary ? { label: "Storage", value: storageSummary } : null,
    cycleSummary ? { label: "Typical cycle", value: cycleSummary } : null,
    routeSummary ? { label: "Route", value: routeSummary } : null,
    reconstitutionSummary ? { label: "Reconstitution", value: reconstitutionSummary } : null,
    pharmacokineticsSummary ? { label: "PK", value: pharmacokineticsSummary } : null,
  ].filter(Boolean) as Array<{ label: string; value: string }>;
  const guideJumpHref =
    compoundGuide?.protocolFacts?.length || compoundGuide?.reconstitutionSteps?.length
      ? "#protocols"
      : relatedDocuments.length
        ? "#related-documents"
        : undefined;
  const researchFlowLinks = [
    { label: "Overview", href: "#overview", meta: "Start here" },
    ...(literatureArticles.length
      ? [{ label: "Studies", href: "#literature-links", meta: `${literatureArticles.length} linked` }]
      : []),
    ...(generalArticles.length
      ? [{ label: "Creator insights", href: "#creator-insights", meta: `${generalArticles.length} linked` }]
      : []),
    ...(guideJumpHref ? [{ label: "Guides", href: guideJumpHref, meta: "Protocols and docs" }] : []),
    ...(relatedTranscripts.length
      ? [{ label: "Transcripts", href: "#transcript-links", meta: `${relatedTranscripts.length} linked` }]
      : []),
    ...(vendorProducts.length
      ? [{ label: "Vendor options", href: "#product", meta: `${vendorProducts.length} options` }]
      : []),
    ...(!vendorProducts.length && vendors.length
      ? [{ label: "Vendor context", href: "#vendor-context", meta: `${vendors.length} profiles` }]
      : []),
  ];
  const sectionLinks = [
    ["Overview", "#overview"] as const,
    ...(evidenceFitReady ? [["Fit & guardrails", "#evidence-fit"] as const] : []),
    ["Chemical info", "#chemical-info"] as const,
    ...(peptipediaEnrichment ? [["Sequence metadata", "#sequence-metadata"] as const] : []),
    ["Mechanism", "#mechanism"] as const,
    ...(item.potentialResearchFields?.length ? [["Research", "#research"] as const] : []),
    ...(compoundGuide?.researchIndications?.length ? [["Indications", "#indications"] as const] : []),
    ...(literatureArticles.length ? [["Studies", "#literature-links"] as const] : []),
    ...(generalArticles.length ? [["Creator insights", "#creator-insights"] as const] : []),
    ...(relatedTranscripts.length ? [["Transcripts", "#transcript-links"] as const] : []),
    ...(guideJumpHref ? [["Guides", guideJumpHref] as const] : []),
    ...(compoundGuide?.pharmacokinetics ? [["PK", "#pharmacokinetics"] as const] : []),
    ...(vendorProducts.length ? [["Vendor options", "#product"] as const] : []),
    ...(!vendorProducts.length && vendors.length ? [["Vendor context", "#vendor-context"] as const] : []),
    ...(relatedPeptides.length ? [["Related compounds", "#related"] as const] : []),
    ...(remainingPracticalArticles.length ? [["More creator reads", "#related-articles"] as const] : []),
    ...(relatedDocuments.length ? [["More guides", "#related-documents"] as const] : []),
    ...(remainingTranscripts.length ? [["More transcripts", "#related-transcripts"] as const] : []),
  ];

  return (
    <div className="space-y-6 [&_[id]]:scroll-mt-24">
      <Breadcrumbs items={[{ label: "Peptides", href: "/peptides" }, { label: item.name }]} />

      <section className="panel space-y-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <div className="eyebrow">Compound profile</div>
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">{item.name}</h1>
            {item.aliases.length ? (
              <p className="text-sm text-slate-400">{joinText(item.aliases)}</p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {categoryBadges.map((category) => (
                <Badge key={category.id} variant="default">
                  {category.name}
                </Badge>
              ))}
              {guideMethods.map((method) => (
                <Badge key={method} variant="muted">
                  {method}
                </Badge>
              ))}
              {hasDirectVendorOptions ? <Badge variant="muted">{vendors.length} vendor profiles</Badge> : null}
              {!hasDirectVendorOptions && vendors.length ? (
                <Badge variant="muted">{vendors.length} vendor context profiles</Badge>
              ) : null}
              {!vendors.length && vendorContextMode === "not-applicable" ? (
                <Badge variant="muted">{getPeptideVendorContextLabel(vendorContextMode)}</Badge>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={`/compare?selected=${item.id}`}>
              <Button variant="secondary">Compare this compound</Button>
            </Link>
            <Link to="/assistant">
              <Button variant="ghost">Ask assistant</Button>
            </Link>
          </div>
        </div>
        <p className="max-w-5xl text-base leading-8 text-slate-200">{item.summary}</p>
        {researchFlowLinks.length ? (
          <div className="space-y-3">
            <div className="eyebrow">Research flow</div>
            <div className="text-sm text-slate-300">
              Start with the overview, then move through studies, creator insights, guides, and vendor context without hunting through the page.
            </div>
            <div className="flex flex-wrap gap-2">
              {researchFlowLinks.map((entry) => (
                <button
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
                  key={entry.href}
                  onClick={() => jumpToDetailSection(entry.href)}
                  type="button"
                >
                  <span>{entry.label}</span>
                  <span className="text-[11px] uppercase tracking-[0.16em] text-slate-500">{entry.meta}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {evidenceFitReady ? (
        <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]" id="evidence-fit">
          <div className="panel space-y-5 p-6">
            <div className="space-y-3">
              <div className="eyebrow">What matters first</div>
              <h2 className="text-2xl font-semibold text-white">Evidence fit and guardrails</h2>
              <p className="max-w-4xl text-sm leading-7 text-slate-300">
                This layer surfaces the strongest current fit for {item.name}, where interpretation usually drifts,
                and where overlap or misuse risk can blur the signal before you dive into the deeper reading modules.
              </p>
            </div>

            {fitHighlights.length ? (
              <div className="rounded-[1.5rem] border border-emerald-400/20 bg-emerald-400/10 p-5">
                <div className="text-xs uppercase tracking-[0.18em] text-emerald-100/80">Best current fit</div>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {fitHighlights.slice(0, 4).map((entry) => (
                    <div className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm leading-6 text-slate-100" key={entry}>
                      {entry}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="grid gap-4 md:grid-cols-2">
              {misconceptionSummary ? (
                <div className="rounded-[1.5rem] border border-amber-400/20 bg-amber-400/10 p-5">
                  <div className="text-xs uppercase tracking-[0.18em] text-amber-100/80">Common misconception</div>
                  <div className="mt-3 text-sm leading-7 text-amber-50">{misconceptionSummary}</div>
                </div>
              ) : null}
              {overlapWarningSummary ? (
                <div className="rounded-[1.5rem] border border-rose-400/20 bg-rose-400/10 p-5">
                  <div className="text-xs uppercase tracking-[0.18em] text-rose-100/80">Overlap warning</div>
                  <div className="mt-3 text-sm leading-7 text-rose-50">{overlapWarningSummary}</div>
                </div>
              ) : null}
            </div>
          </div>

          <div className="panel space-y-4 p-6">
            <div>
              <div className="eyebrow">Evidence summary</div>
              <h2 className="mt-2 text-2xl font-semibold text-white">Read the lane before you widen it</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
              {evidenceSummaryCards.map((card) => (
                <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.03] p-4" key={card.label}>
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{card.label}</div>
                  <div className="mt-2 text-sm font-medium leading-6 text-white">{card.value}</div>
                </div>
              ))}
            </div>
            {misuseRiskSummary ? (
              <div className="rounded-[1.5rem] border border-cyan-400/20 bg-cyan-400/10 p-5">
                <div className="text-xs uppercase tracking-[0.18em] text-cyan-100/80">Misuse risk</div>
                <div className="mt-3 text-sm leading-7 text-slate-100">{misuseRiskSummary}</div>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {guideSummaryCards.length ? (
        <section className="grid gap-6 xl:grid-cols-[1.45fr_0.82fr]">
          <div className="panel space-y-4 p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="eyebrow">Compound guide</div>
                <h2 className="mt-2 text-2xl font-semibold text-white">Storage, cycle, route, and handling at a glance</h2>
              </div>
              {selectedGuide ? (
                <Badge variant="muted">{selectedGuide.administrationMethod.name}</Badge>
              ) : null}
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {guideSummaryCards.map((card) => (
                <div className="rounded-[1.4rem] border border-white/10 bg-white/[0.03] p-4" key={card.label}>
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{card.label}</div>
                  <div className="mt-2 text-sm font-medium leading-6 text-white">{card.value}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel space-y-4 p-6">
            <div className="eyebrow">Companion actions</div>
            <h2 className="text-2xl font-semibold text-white">Review research without losing your place</h2>
            <p className="text-sm leading-7 text-slate-300">
              Keep the assistant open in a second tab while you review the compound guide, public product context
              when it exists, and linked studies on this page.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link rel="noreferrer" target="_blank" to="/assistant">
                <Button size="sm" variant="secondary">
                  Open assistant in new tab
                  <ExternalLink className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Button onClick={() => jumpToDetailSection("#protocols")} size="sm" type="button" variant="ghost">
                Jump to protocols
              </Button>
              {compoundGuide?.pharmacokinetics ? (
                <Button
                  onClick={() => jumpToDetailSection("#pharmacokinetics")}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  Jump to PK
                </Button>
              ) : null}
            </div>
            {(literatureArticles.length || generalArticles.length || relatedDocuments.length || relatedTranscripts.length) ? (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {literatureArticles.length ? (
                  <button
                    className="rounded-[1.35rem] border border-cyan-400/20 bg-cyan-400/10 p-4 text-left transition hover:bg-cyan-400/15"
                    onClick={() => jumpToDetailSection("#literature-links")}
                    type="button"
                  >
                    <div className="text-xs uppercase tracking-[0.18em] text-cyan-100/80">Literature</div>
                    <div className="mt-2 text-lg font-semibold text-white">{literatureArticles.length}</div>
                    <div className="mt-1 text-sm text-slate-200">Open study-linked reads</div>
                  </button>
                ) : null}
                {generalArticles.length ? (
                  <button
                    className="rounded-[1.35rem] border border-emerald-400/20 bg-emerald-400/10 p-4 text-left transition hover:bg-emerald-400/15"
                    onClick={() => jumpToDetailSection("#creator-insights")}
                    type="button"
                  >
                    <div className="text-xs uppercase tracking-[0.18em] text-emerald-100/80">Creator insights</div>
                    <div className="mt-2 text-lg font-semibold text-white">{generalArticles.length}</div>
                    <div className="mt-1 text-sm text-slate-200">Open creator and practical reads</div>
                  </button>
                ) : null}
                {relatedDocuments.length ? (
                  <button
                    className="rounded-[1.35rem] border border-white/10 bg-white/[0.03] p-4 text-left transition hover:bg-white/10"
                    onClick={() => jumpToDetailSection("#related-documents")}
                    type="button"
                  >
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Guides</div>
                    <div className="mt-2 text-lg font-semibold text-white">{relatedDocuments.length}</div>
                    <div className="mt-1 text-sm text-slate-300">Open guides and notes</div>
                  </button>
                ) : null}
                {relatedTranscripts.length ? (
                  <button
                    className="rounded-[1.35rem] border border-fuchsia-400/20 bg-fuchsia-400/10 p-4 text-left transition hover:bg-fuchsia-400/15"
                    onClick={() => jumpToDetailSection("#transcript-links")}
                    type="button"
                  >
                    <div className="text-xs uppercase tracking-[0.18em] text-fuchsia-100/80">Transcripts</div>
                    <div className="mt-2 text-lg font-semibold text-white">{relatedTranscripts.length}</div>
                    <div className="mt-1 text-sm text-slate-200">Open creator transcript context</div>
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.58fr_0.84fr]">
        <div className="space-y-6">
          <section className="grid gap-6 xl:grid-cols-[1.04fr_0.96fr]">
            <DetailSection eyebrow="Overview" title="Research context">
              <div className="space-y-4" id="overview">
                <p>{item.overview}</p>
                {item.sequence ? (
                  <p>
                    <span className="font-semibold text-white">Sequence:</span> {item.sequence}
                  </p>
                ) : null}
              </div>
            </DetailSection>

            <div className="panel space-y-4 p-6" id="chemical-info">
              <div className="eyebrow">Chemical profile</div>
              <div className="space-y-4">
                <div className="grid gap-3 text-sm text-slate-300">
                  <div>
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                      IUPAC name
                    </div>
                    <div className="mt-1 text-white">
                      {item.chemicalProfile?.iupacName ||
                        (item.chemicalProfile?.notes
                          ? "Complex biologic or preparation"
                          : "Not specified")}
                    </div>
                    {fieldOrigins["chemicalProfile.iupacName"] === "pubchem" ? (
                      <div className="mt-1 text-xs text-cyan-300">Enriched from PubChem</div>
                    ) : null}
                    {!isChemistryFieldApplicable(item, item.chemicalProfile?.iupacName) ? (
                      <div className="mt-1 text-xs text-amber-300">Not represented as a single small-molecule IUPAC profile</div>
                    ) : null}
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                      Molecular mass
                    </div>
                    <div className="mt-1 text-white">
                      {item.chemicalProfile?.molecularMass ||
                        (item.chemicalProfile?.notes ? "Preparation-specific / not canonical" : "Not specified")}
                    </div>
                    {fieldOrigins["chemicalProfile.molecularMass"] === "pubchem" ? (
                      <div className="mt-1 text-xs text-cyan-300">Enriched from PubChem</div>
                    ) : null}
                    {!isChemistryFieldApplicable(item, item.chemicalProfile?.molecularMass) ? (
                      <div className="mt-1 text-xs text-amber-300">Public sources usually describe this by biologic identity or IU potency</div>
                    ) : null}
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                      Chemical formula
                    </div>
                    <div className="mt-1 text-white">
                      {item.chemicalProfile?.chemicalFormula ||
                        (item.chemicalProfile?.notes ? "Not a single fixed small-molecule formula" : "Not specified")}
                    </div>
                    {fieldOrigins["chemicalProfile.chemicalFormula"] === "pubchem" ? (
                      <div className="mt-1 text-xs text-cyan-300">Enriched from PubChem</div>
                    ) : null}
                    {!isChemistryFieldApplicable(item, item.chemicalProfile?.chemicalFormula) ? (
                      <div className="mt-1 text-xs text-amber-300">Complex peptide or mixed preparation context</div>
                    ) : null}
                  </div>
                </div>
                {item.chemicalProfile?.structureImageUrl ? (
                  <div className="overflow-hidden rounded-[1.6rem] border border-white/10 bg-slate-950/60">
                    <img
                      alt={`${item.name} structure`}
                      className="h-64 w-full object-contain"
                      src={item.chemicalProfile.structureImageUrl}
                    />
                  </div>
                ) : (
                  <div className="rounded-[1.6rem] border border-dashed border-white/10 bg-slate-950/40 p-6 text-sm text-slate-400">
                    {item.chemicalProfile?.notes
                      ? "This record is represented as a biologic, analog, or mixed preparation rather than a single canonical structure image."
                      : "No public structure image was exposed on the baseline source or PubChem lookup."}
                  </div>
                )}
                {fieldOrigins["chemicalProfile.structureImageUrl"] === "pubchem" ? (
                  <div className="text-xs text-cyan-300">Structure image enriched from PubChem</div>
                ) : null}
                {item.chemicalProfile?.notes ? (
                  <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-100">
                    {item.chemicalProfile.notes}
                  </div>
                ) : null}
              </div>
            </div>
          </section>

          {peptipediaEnrichment ? (
            <DetailSection eyebrow="Secondary enrichment" title="Sequence metadata">
              <div className="space-y-5" id="sequence-metadata">
                <div className="rounded-[1.5rem] border border-cyan-400/15 bg-cyan-400/5 p-4 text-sm leading-7 text-slate-300">
                  This section is secondary research enrichment. It adds sequence and descriptor data
                  for context, but it does not replace the main compound profile or drive dosing or
                  vendor claims.
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                      Matched record
                    </div>
                    <div className="mt-2 text-lg font-semibold text-white">
                      {peptipediaEnrichment.matchedName}
                    </div>
                    <div className="mt-2 text-sm text-slate-300">
                      Confidence {(peptipediaEnrichment.confidence * 100).toFixed(0)}%
                    </div>
                    {peptipediaEnrichment.matchedAliases.length ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {peptipediaEnrichment.matchedAliases.map((alias) => (
                          <Badge key={alias} variant="muted">
                            {alias}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                      Sequence
                    </div>
                    <div className="mt-2 break-all font-mono text-sm text-white">
                      {enrichmentSequence ?? "No matched sequence exposed in the current enrichment payload."}
                    </div>
                  </div>
                </div>

                {peptipediaEnrichment.activities.length ? (
                  <div className="space-y-3">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                      Biological activity labels
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {peptipediaEnrichment.activities.map((activity) => (
                        <Badge key={activity} variant="muted">
                          {activity}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ) : null}

                {enrichmentDescriptors.length ? (
                  <div className="grid gap-3 md:grid-cols-2">
                    {enrichmentDescriptors.map(([label, value]) => (
                      <div
                        className="rounded-[1.25rem] border border-white/10 bg-white/[0.03] p-4"
                        key={label}
                      >
                        <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                          {cleanDisplayText(label)}
                        </div>
                        <div className="mt-2 text-sm text-white">{value}</div>
                      </div>
                    ))}
                  </div>
                ) : null}

                {(peptipediaEnrichment.externalLinks.length || peptipediaEnrichment.sourceAttribution.source) ? (
                  <div className="space-y-3">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                      Attribution
                    </div>
                    <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4 text-sm leading-7 text-slate-300">
                      <div>
                        Source:{" "}
                        <span className="font-medium text-white">
                          {peptipediaEnrichment.sourceAttribution.source}
                        </span>
                      </div>
                      {peptipediaEnrichment.sourceAttribution.license ? (
                        <div>License note: {peptipediaEnrichment.sourceAttribution.license}</div>
                      ) : null}
                      {peptipediaEnrichment.sourceAttribution.note ? (
                        <div>{peptipediaEnrichment.sourceAttribution.note}</div>
                      ) : null}
                      {peptipediaEnrichment.externalLinks.length ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {peptipediaEnrichment.externalLinks.map((link) => (
                            <a href={link.url} key={link.url} rel="noreferrer" target="_blank">
                              <Button size="sm" variant="ghost">
                                {link.label}
                                <ExternalLink className="ml-2 h-4 w-4" />
                              </Button>
                            </a>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            </DetailSection>
          ) : null}

          <DetailSection eyebrow="Mechanism" title="Mechanism of action">
            <div className="space-y-4" id="mechanism">
              <p>{item.mechanism}</p>
            </div>
          </DetailSection>

          {item.potentialResearchFields?.length ? (
            <DetailSection eyebrow="Research" title="Potential research fields">
              <div className="space-y-4" id="research">
                <div className="flex flex-wrap gap-2">
                  {item.potentialResearchFields.map((field) => (
                    <Badge key={field} variant="muted">
                      {field}
                    </Badge>
                  ))}
                </div>
              </div>
            </DetailSection>
          ) : null}

          {compoundGuide?.researchIndications?.length ? (
            <DetailSection eyebrow="Research indications" title="Where it shows up most">
              <div className="grid gap-4 md:grid-cols-2" id="indications">
                {compoundGuide.researchIndications.map((indication: PeptideResearchIndication) => (
                  <div
                    className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4"
                    key={indication.label}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="font-semibold text-white">{indication.label}</div>
                      <div className={cn("rounded-full border px-3 py-1 text-xs uppercase tracking-[0.18em]", indicationTone(indication.status))}>
                        {indication.status}
                      </div>
                    </div>
                    {indication.note ? (
                      <div className="mt-3 text-sm leading-6 text-slate-300">{indication.note}</div>
                    ) : null}
                  </div>
                ))}
              </div>
            </DetailSection>
          ) : null}

          {literatureArticles.length ? (
            <DetailSection eyebrow="Literature" title="Study-linked reading">
              <div className="space-y-5" id="literature-links">
                <div className="rounded-[1.5rem] border border-cyan-400/20 bg-cyan-400/10 p-4 text-sm leading-7 text-slate-200">
                  Start here when you want the direct literature backbone for {item.name}. This
                  module surfaces the strongest study-linked reads on the compound page first instead
                  of hiding them inside broader research browsing.
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Study-linked reads</div>
                    <div className="mt-2 text-lg font-semibold text-white">{literatureArticles.length}</div>
                  </div>
                  <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Shown here</div>
                    <div className="mt-2 text-lg font-semibold text-white">{featuredLiteratureArticles.length}</div>
                  </div>
                  <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Additional reads</div>
                    <div className="mt-2 text-lg font-semibold text-white">{Math.max(literatureArticles.length - featuredLiteratureArticles.length, 0)}</div>
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  {featuredLiteratureArticles.map((entry) => (
                    <ArticleCard article={entry} key={entry.id} />
                  ))}
                </div>
              </div>
            </DetailSection>
          ) : null}

          {generalArticles.length ? (
            <DetailSection eyebrow="Creator insights" title="Creator and practical article links">
              <div className="space-y-5" id="creator-insights">
                <div className="rounded-[1.5rem] border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm leading-7 text-slate-200">
                  This section surfaces the strongest creator-backed and practical article reads for {item.name}
                  without mixing them into the literature module. Use it when you want applied framing, implementation
                  context, or public educational walkthroughs after checking the direct literature backbone.
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Creator reads</div>
                    <div className="mt-2 text-lg font-semibold text-white">{generalArticles.length}</div>
                  </div>
                  <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Shown here</div>
                    <div className="mt-2 text-lg font-semibold text-white">{featuredPracticalArticles.length}</div>
                  </div>
                  <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Additional reads</div>
                    <div className="mt-2 text-lg font-semibold text-white">{remainingPracticalArticles.length}</div>
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  {featuredPracticalArticles.map((entry) => (
                    <ArticleCard article={entry} key={entry.id} />
                  ))}
                </div>
              </div>
            </DetailSection>
          ) : null}

          {relatedTranscripts.length ? (
            <DetailSection eyebrow="Transcript reading" title="Creator transcript links">
              <div className="space-y-5" id="transcript-links">
                <div className="rounded-[1.5rem] border border-fuchsia-400/20 bg-fuchsia-400/10 p-4 text-sm leading-7 text-slate-200">
                  This section surfaces the strongest transcript-backed reads for {item.name} so
                  creator and interview context is visible directly on the compound page instead of
                  being hidden in broader source browsing.
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Transcript reads</div>
                    <div className="mt-2 text-lg font-semibold text-white">{relatedTranscripts.length}</div>
                  </div>
                  <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Shown here</div>
                    <div className="mt-2 text-lg font-semibold text-white">{featuredTranscripts.length}</div>
                  </div>
                  <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Additional reads</div>
                    <div className="mt-2 text-lg font-semibold text-white">{remainingTranscripts.length}</div>
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  {featuredTranscripts.map((entry) => (
                    <TranscriptCard key={entry.id} transcript={entry} />
                  ))}
                </div>
              </div>
            </DetailSection>
          ) : null}

          {(compoundGuide?.protocolFacts?.length || compoundGuide?.reconstitutionSteps?.length) ? (
            <DetailSection eyebrow="Protocol snapshot" title="Cycle, timing, and reconstitution">
              <div className="space-y-5" id="protocols">
                {compoundGuide?.protocolFacts?.length ? (
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                    {compoundGuide.protocolFacts.map((fact) => (
                      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={fact.label}>
                        <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{fact.label}</div>
                        <div className="mt-2 text-sm font-medium text-white">{fact.value}</div>
                      </div>
                    ))}
                  </div>
                ) : null}
                {compoundGuide?.reconstitutionSteps?.length ? (
                  <div className="grid gap-4 md:grid-cols-3">
                    {compoundGuide.reconstitutionSteps.map((step) => (
                      <div className="rounded-[1.5rem] border border-white/10 bg-slate-950/45 p-4" key={step.id}>
                        <div className="flex items-center gap-2 text-sm font-semibold text-white">
                          <Syringe className="h-4 w-4 text-cyan-300" />
                          {step.title}
                        </div>
                        <div className="mt-3 text-sm leading-6 text-slate-300">{step.detail}</div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </DetailSection>
          ) : null}

          {compoundGuide?.pharmacokinetics ? (
            <DetailSection eyebrow="Pharmacokinetics" title="Exposure snapshot">
              <div className="space-y-4" id="pharmacokinetics">
                <PharmacokineticsCard guide={compoundGuide.pharmacokinetics} />
              </div>
            </DetailSection>
          ) : null}

          {vendorProducts.length ? (
            <div className="space-y-4" id="product">
              <div className="flex items-center justify-between">
                <h2 className="section-title">Vendor options</h2>
                <Link to="/assistant">
                  <Button size="sm" variant="secondary">
                    Ask assistant
                  </Button>
                </Link>
              </div>

              <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.03] p-5">
                <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                    <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                      Vendor options
                    </div>
                    <div className="mt-2 text-2xl font-semibold text-white">
                      {vendorProducts.length}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                    <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                      COA links
                    </div>
                    <div className="mt-2 text-2xl font-semibold text-white">
                      {productsWithCertificateCount}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                    <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                      Purity listed
                    </div>
                    <div className="mt-2 text-2xl font-semibold text-white">
                      {productsWithPurityCount}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  {vendors.map((vendor) => {
                    const vendorProduct =
                      vendorProducts.find((product) => product.vendorId === vendor.id) ?? null;

                    return (
                      <button
                        className={`rounded-[1.4rem] border px-4 py-3 text-left text-sm transition ${
                          vendor.id === selectedVendorId
                            ? "border-cyan-300/40 bg-cyan-400/10 text-white"
                            : "border-white/10 bg-slate-950/40 text-slate-300"
                        }`}
                        key={vendor.id}
                        onClick={() => setSelectedVendorId(vendor.id)}
                        type="button"
                      >
                        <div className="flex items-center gap-3">
                          <VendorLogoTile size="sm" vendor={vendor} />
                          <div className="min-w-0">
                            <div className="font-semibold">{vendor.name}</div>
                            <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                              {vendor.peptideCount} peptides
                            </div>
                            {vendorProduct?.couponCode ? (
                              <div className="mt-2 text-[11px] uppercase tracking-[0.18em] text-slate-500">
                                Coupon available
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selectedProduct ? (
                  <div className="mt-5 grid gap-4 md:grid-cols-[0.36fr_0.64fr]">
                    <div className="overflow-hidden rounded-[1.6rem] border border-white/10 bg-slate-950/60">
                      {selectedProduct.imageUrl ? (
                        <img
                          alt={selectedProductLabel ?? selectedProduct.name}
                          className="h-full min-h-64 w-full object-contain"
                          src={selectedProduct.imageUrl}
                        />
                      ) : (
                        <div className="flex h-full min-h-64 items-center justify-center text-sm text-slate-500">
                          No public product image
                        </div>
                      )}
                    </div>

                    <div
                      className="space-y-4 rounded-[1.6rem] border border-white/10 bg-slate-950/35 p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          {selectedVendor ? <VendorLogoTile size="sm" vendor={selectedVendor} /> : null}
                          <div>
                            <div className="text-xl font-semibold text-white">
                              {selectedProductLabel ?? item.name}
                            </div>
                            <div className="mt-1 text-sm text-slate-400">
                              {selectedVendor?.name ?? "Vendor"}
                            </div>
                            <div className="mt-1 text-sm text-slate-400">
                              {cleanDisplayText(selectedProduct.weight) ?? "Weight unknown"}
                              {selectedProduct.purity ? ` / ${selectedProduct.purity}` : ""}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {selectedProduct.couponCode ? (
                            <Badge variant="default">{selectedProduct.couponCode}</Badge>
                          ) : null}
                          {selectedProduct.importMeta?.sourceSite ? (
                            <Badge variant="muted">{selectedProduct.importMeta.sourceSite}</Badge>
                          ) : null}
                          {selectedProductHasTestingEvidence ? (
                            <Badge variant="muted">Public testing evidence</Badge>
                          ) : null}
                          {selectedProductDetailGated ? (
                            <Badge variant="muted">{selectedVendorDetailAccessLabel}</Badge>
                          ) : null}
                          {selectedProduct.certificateUrl ? (
                            <Badge variant="muted">
                              <ShieldCheck className="mr-1 h-3 w-3" />
                              Certificate verified
                            </Badge>
                          ) : null}
                        </div>
                      </div>

                      {selectedVendor ? (
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                            <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                              Quality
                            </div>
                            <div className="mt-2 text-2xl font-semibold text-white">
                              {selectedVendor.ratings.quality?.toFixed(1) ?? "N/A"}
                            </div>
                          </div>
                          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                            <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                              Affordability
                            </div>
                            <div className="mt-2 text-2xl font-semibold text-white">
                              {selectedVendor.ratings.affordability?.toFixed(1) ?? "N/A"}
                            </div>
                          </div>
                        </div>
                      ) : null}

                      <div className="space-y-2 text-sm text-slate-300">
                        {selectedVendor?.websiteUrl ? (
                          <div>
                            <span className="text-slate-500">Website:</span> {selectedVendor.websiteUrl}
                          </div>
                        ) : null}
                        {selectedProduct.importMeta?.sourceSite ? (
                          <div>
                            <span className="text-slate-500">Product source:</span>{" "}
                            {selectedProduct.importMeta.sourceSite}
                          </div>
                        ) : null}
                          {isLegacyVendorProduct(selectedProduct.importMeta?.sourceSite, selectedProduct.productUrl) ? (
                            <div>
                              <span className="text-slate-500">Route status:</span>{" "}
                              {/No current public main-site route was verified/i.test(selectedProduct.importMeta?.notes ?? "")
                                ? "Archived staging capture with no verified current public route"
                                : "Legacy staged route from an older vendor capture"}
                            </div>
                          ) : null}
                        {selectedProductDetailGated ? (
                          <div>
                            <span className="text-slate-500">Detail access:</span> {selectedVendorDetailAccessLabel}
                          </div>
                        ) : null}
                        {selectedProductHasTestingEvidence ? (
                          <div>
                            <span className="text-slate-500">Public evidence:</span> Testing-page evidence is public even though fuller product detail is gated
                          </div>
                        ) : null}
                        {selectedProduct.certificateUrl ? (
                          <div>
                            <span className="text-slate-500">COA:</span> Public certificate link available
                          </div>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {selectedVendor ? (
                          <Link to={`/vendors/${selectedVendor.slug}`}>
                            <Button size="sm" variant="ghost">
                              View vendor
                            </Button>
                          </Link>
                        ) : null}
                        <a href={selectedProductAction?.href ?? selectedProduct.productUrl} rel="noreferrer" target="_blank">
                          <Button size="sm" variant="secondary">
                            {selectedProductAction?.label ?? "Open product"}
                            <ExternalLink className="ml-2 h-4 w-4" />
                          </Button>
                        </a>
                        {selectedProductDetailGated && selectedProductHasTestingEvidence ? (
                          <a href={selectedProduct.productUrl} rel="noreferrer" target="_blank">
                            <Button size="sm" variant="ghost">
                              Open gated detail
                            </Button>
                          </a>
                        ) : null}
                        {selectedProductHasTestingEvidence && !selectedProductDetailGated ? (
                          <a href={selectedVendorTestingHubUrl ?? selectedProduct.importMeta?.listUrl ?? selectedProduct.productUrl} rel="noreferrer" target="_blank">
                            <Button size="sm" variant="ghost">
                              Open testing evidence
                            </Button>
                          </a>
                        ) : null}
                        {selectedProduct.certificateUrl ? (
                          <a href={selectedProduct.certificateUrl} rel="noreferrer" target="_blank">
                            <Button size="sm" variant="ghost">
                              Open COA
                            </Button>
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : vendorContextMode === "not-applicable" ? (
            <DetailSection eyebrow="Public shelf" title="No honest public vendor shelf">
              <div className="rounded-[1.6rem] border border-amber-400/20 bg-amber-400/10 p-5 text-sm leading-7 text-amber-50">
                This compound is tracked as a real educational entity, but not as a peptide-shelf shopping result.
                No vendor options are shown here because forcing public shelf context where no honest shelf exists
                would be misleading.
              </div>
            </DetailSection>
          ) : null}

          {relatedTopics.length ? (
            <DetailSection eyebrow="Linked topics" title="Connected knowledge">
              <div className="grid gap-4 md:grid-cols-2">
                {relatedTopics.map((topic) => (
                  <Link
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/10"
                    key={topic.id}
                    to={`/topics/${topic.slug}`}
                  >
                    <div className="font-semibold text-white">{topic.name}</div>
                    <div className="mt-2 text-slate-300">{topic.description}</div>
                  </Link>
                ))}
              </div>
            </DetailSection>
          ) : null}

          {relatedPeptides.length ? (
            <div className="space-y-4" id="related">
              <h2 className="section-title">Related peptides</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {relatedPeptides.map((entry) => (
                  <PeptideCard key={entry.id} peptide={entry} preview={getPeptidePresentation(data, entry)} />
                ))}
              </div>
            </div>
          ) : null}

          {remainingPracticalArticles.length ? (
            <div className="space-y-4" id="related-articles">
              <h2 className="section-title">More creator and practical reads</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {remainingPracticalArticles.map((entry) => (
                  <ArticleCard article={entry} key={entry.id} />
                ))}
              </div>
            </div>
          ) : null}

          {relatedDocuments.length ? (
            <div className="space-y-4" id="related-documents">
              <h2 className="section-title">Guides and documents</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {relatedDocuments.map((entry) => (
                  <DocumentCard document={entry} key={entry.id} />
                ))}
              </div>
            </div>
          ) : null}

          {remainingTranscripts.length ? (
            <div className="space-y-4" id="related-transcripts">
              <h2 className="section-title">More transcript reading</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {remainingTranscripts.map((entry) => (
                  <TranscriptCard key={entry.id} transcript={entry} />
                ))}
              </div>
            </div>
          ) : null}

          {item.references.length ? (
            <DetailSection eyebrow="References" title="References">
              <ul className="space-y-3">
                {item.references.map((reference) => (
                  <li key={reference.label}>
                    <a
                      className="text-cyan-300 hover:text-cyan-200"
                      href={reference.url}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {reference.label}
                    </a>
                    <span className="ml-2 text-xs uppercase tracking-[0.18em] text-slate-500">
                      {reference.type}
                    </span>
                  </li>
                ))}
              </ul>
            </DetailSection>
          ) : null}

          {vendors.length ? (
            <DetailSection
              eyebrow={hasDirectVendorOptions ? "Vendors" : "Vendor context"}
              title={hasDirectVendorOptions ? "Vendor profiles" : "Related vendor profiles"}
            >
              {!hasDirectVendorOptions && hasInheritedVendorContext ? (
                <div
                  className="mb-4 rounded-[1.5rem] border border-sky-400/20 bg-sky-400/10 p-4 text-sm leading-7 text-sky-50"
                  id="vendor-context"
                >
                  This record carries public vendor context through alias, sibling, or imported-record mapping, but no
                  direct product listing for this exact public slug is exposed here.
                </div>
              ) : null}
              <div className="grid gap-4 md:grid-cols-2">
                {vendors.map((vendor) => (
                  <Link
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/10"
                    key={vendor.id}
                    to={`/vendors/${vendor.slug}`}
                  >
                    <div className="flex items-start gap-3">
                      <VendorLogoTile size="sm" vendor={vendor} />
                      <div className="min-w-0">
                        <div className="font-semibold text-white">{vendor.name}</div>
                        <div className="mt-2 text-slate-300">{vendor.shortDescription}</div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </DetailSection>
          ) : null}
        </div>

        <aside className="space-y-6 xl:sticky xl:top-24 xl:h-fit">
          <DetailSection eyebrow="Quick facts" title="Snapshot">
            {item.quickFacts.map((fact) => (
              <div
                className="flex items-center justify-between gap-4 border-b border-white/10 py-2 last:border-none"
                key={fact.label}
              >
                <span className="text-slate-400">{fact.label}</span>
                <span className="text-right text-white">{fact.value}</span>
              </div>
            ))}
          </DetailSection>

          {compoundGuide?.storage?.length ? (
            <DetailSection eyebrow="Storage" title="Handling & storage">
              <div className="space-y-3">
                {compoundGuide.storage.map((fact) => (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={fact.label}>
                    <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-slate-500">
                      <PackageCheck className="h-3.5 w-3.5" />
                      {fact.label}
                    </div>
                    <div className="mt-2 text-sm text-white">{fact.value}</div>
                  </div>
                ))}
              </div>
            </DetailSection>
          ) : null}

          {selectedGuide ? (
            <DetailSection eyebrow="Guide" title="Peptide information guide">
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-2">
                  {(item.doseGuides ?? []).map((guide) => (
                    <button
                      className={`rounded-2xl border px-3 py-3 text-sm transition ${
                        guide.id === selectedGuide.id
                          ? "border-cyan-300/40 bg-cyan-400/10 text-white"
                          : "border-white/10 bg-white/[0.03] text-slate-300"
                      }`}
                      key={guide.id}
                      onClick={() => setSelectedGuideId(guide.id)}
                      type="button"
                    >
                      {guide.administrationMethod.name}
                    </button>
                  ))}
                </div>

                <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
                  <div className="flex items-center gap-2">
                    <FlaskConical className="h-4 w-4 text-cyan-300" />
                    <div className="font-semibold text-white">{selectedGuide.administrationMethod.name}</div>
                    {selectedGuide.recommended ? <Badge variant="default">Recommended</Badge> : null}
                  </div>
                  {selectedGuide.description ? (
                    <p className="mt-3 text-sm leading-6 text-slate-300">{selectedGuide.description}</p>
                  ) : null}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-slate-500">
                    <Activity className="h-3.5 w-3.5" />
                    Dosage options
                  </div>
                  <div className="grid gap-3">
                    {selectedGuide.dosageOptions.map((option) => (
                      <div
                        className={`rounded-[1.3rem] border p-4 ${
                          option.isDefault
                            ? "border-cyan-300/30 bg-cyan-400/10"
                            : "border-white/10 bg-white/[0.03]"
                        }`}
                        key={option.id}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="font-semibold text-white">
                            {option.amount}
                            {option.unit}
                          </div>
                          <Badge variant={guideBadgeTone(option.severityLevel)}>
                            {option.severityLevel}
                          </Badge>
                          {option.isDefault ? <Badge variant="muted">Default</Badge> : null}
                        </div>
                        <div className="mt-2 text-sm text-slate-300">
                          {option.name}
                          {option.description ? ` / ${option.description}` : ""}
                        </div>
                        {option.notes ? (
                          <div className="mt-2 text-sm leading-6 text-slate-400">{option.notes}</div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>

                {primaryDoseOption?.schedule ? (
                  <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Clock3 className="h-4 w-4 text-cyan-300" />
                      Schedule
                    </div>
                    <div className="mt-3 space-y-2 text-sm text-slate-300">
                      <div>
                        <span className="text-white">{primaryDoseOption.schedule.frequency}</span>
                      </div>
                      {primaryDoseOption.schedule.timing ? (
                        <div>Timing: {primaryDoseOption.schedule.timing}</div>
                      ) : null}
                      {primaryDoseOption.schedule.duration ? (
                        <div>Duration: {primaryDoseOption.schedule.duration}</div>
                      ) : null}
                      {primaryDoseOption.schedule.instructions ? (
                        <div>Instructions: {primaryDoseOption.schedule.instructions}</div>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            </DetailSection>
          ) : (
            <DetailSection eyebrow="Guide" title="Peptide information guide">
              <div className="rounded-[1.5rem] border border-dashed border-white/10 bg-white/[0.03] p-4 text-sm leading-6 text-slate-300">
                No public administration or dosage protocol is currently attached to this record.
                For utility compounds such as solvents or BAC water, that may be intentional rather
                than a missing peptide protocol.
              </div>
            </DetailSection>
          )}

          {selectedGuideEffects.length ? (
            <DetailSection eyebrow="Side effects" title="Potential side effects">
              <div className="space-y-3">
                {selectedGuideEffects.map((effect) => (
                  <div
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                    key={effect.id}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="font-semibold text-white">{effect.name}</div>
                      <Badge variant={guideBadgeTone(effect.severityLevel)}>
                        {effect.severityLevel}
                      </Badge>
                      <Badge variant="muted">{effect.frequency}</Badge>
                    </div>
                    <div className="mt-2 text-sm text-slate-300">
                      {effect.description || effect.category}
                    </div>
                    {effect.protocolNotes ? (
                      <div className="mt-2 text-xs leading-6 text-slate-400">
                        {effect.protocolNotes}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </DetailSection>
          ) : selectedGuide ? (
            <DetailSection eyebrow="Side effects" title="Potential side effects">
              <div className="rounded-[1.5rem] border border-dashed border-white/10 bg-white/[0.03] p-4 text-sm leading-6 text-slate-300">
                This protocol currently has no structured side-effect cards attached. The dosing
                guide is present, but the side-effect layer still needs enrichment for this record.
              </div>
            </DetailSection>
          ) : null}

          {item.medicalDisclaimer ? (
            <DetailSection eyebrow="Disclaimer" title="Medical disclaimer">
              <div className="rounded-[1.5rem] border border-amber-400/20 bg-amber-400/10 p-4 text-sm leading-6 text-amber-100">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{item.medicalDisclaimer}</span>
                </div>
              </div>
            </DetailSection>
          ) : null}

          <DetailSection eyebrow="All section jumps" title="Everything on this page">
            <div className="space-y-2">
              {sectionLinks.map(([label, href]) => (
                <a
                  className="block rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white"
                  href={href}
                  key={href}
                >
                  {label}
                </a>
              ))}
            </div>
          </DetailSection>
        </aside>
      </div>
    </div>
  );
}
