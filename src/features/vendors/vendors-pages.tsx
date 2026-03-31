import { useEffect, useMemo, useState } from "react";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ArticleCard, DocumentCard, PeptideCard, TranscriptCard, VendorCard, VendorLogoTile } from "@/components/cards";
import { DetailSection } from "@/components/detail-section";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useVaultData } from "@/hooks/use-vault-data";
import { recordRecentView } from "@/lib/actions";
import {
  formatVendorFreshnessDate,
  getPeptidePresentation,
  getTrendingPeptides,
  getVendorCoverageSummary,
  getVendorFreshnessRollup,
  getVendorFreshnessSummary,
} from "@/lib/catalog";
import {
  cleanDisplayText,
  cleanVendorProductName,
  hasPurityValue,
  isFallbackVendorProduct,
  isLegacyVendorProduct,
} from "@/lib/utils";

const INITIAL_VISIBLE_VENDORS = 18;
const LOAD_MORE_VENDORS = 18;

function ratingRows(vendor: ReturnType<typeof useVaultData>["vendors"][number]) {
  return [
    { label: "Quality", value: vendor.ratings.quality },
    { label: "Affordability", value: vendor.ratings.affordability },
    { label: "Shipping", value: vendor.ratings.shipping },
    { label: "Service", value: vendor.ratings.service },
  ].filter((item) => typeof item.value === "number");
}

function hasPublicVendorCoverage(
  data: ReturnType<typeof useVaultData>,
  vendorId: string,
) {
  return data.vendorProducts.some((product) => product.vendorId === vendorId);
}

function hasTrackedVendorPresence(
  vendor: ReturnType<typeof useVaultData>["vendors"][number],
) {
  return Boolean(vendor.websiteUrl || vendor.contact.length || vendor.sourceId);
}

function getSourceBackedVendorPeptideIds(
  data: ReturnType<typeof useVaultData>,
  vendor: ReturnType<typeof useVaultData>["vendors"][number],
) {
  if (!vendor.sourceId) return [];

  const peptideIds = new Set<string>();
  data.articles
    .filter((item) => item.sourceId === vendor.sourceId)
    .forEach((item) => item.relatedPeptideIds.forEach((peptideId) => peptideIds.add(peptideId)));
  data.transcripts
    .filter((item) => item.sourceId === vendor.sourceId)
    .forEach((item) => item.relatedPeptideIds.forEach((peptideId) => peptideIds.add(peptideId)));
  data.documents
    .filter((item) => item.sourceId === vendor.sourceId)
    .forEach((item) =>
      item.relatedEntityIds.forEach((entityId) => {
        if (data.peptides.some((peptide) => peptide.id === entityId)) peptideIds.add(entityId);
      }),
    );

  return [...peptideIds];
}

function getVendorSource(
  data: ReturnType<typeof useVaultData>,
  vendor: ReturnType<typeof useVaultData>["vendors"][number],
) {
  if (!vendor.sourceId) return undefined;
  return data.sources.find((item) => item.id === vendor.sourceId);
}

function getVendorAdjacentExtras(
  vendor: ReturnType<typeof useVaultData>["vendors"][number],
) {
  return (
    Number(vendor.importMeta?.attributes?.importedSupportProducts ?? 0) +
    Number(vendor.importMeta?.attributes?.importedExosomeProducts ?? 0)
  );
}

function getVendorTestingHubUrl(
  vendor: ReturnType<typeof useVaultData>["vendors"][number],
) {
  return vendor.contact.find((item) => /testing/i.test(item.label))?.url;
}

function getVendorDetailAccessLabel(
  vendor: ReturnType<typeof useVaultData>["vendors"][number],
) {
  const gate = vendor.importMeta?.attributes?.detailShellGate;
  if (gate === "register") return "Register-gated detail shell";
  if (gate === "provider-access") return "Provider-only detail shell";
  if (vendor.slug === "activepharm") return "Provider-only detail shell";
  return "Public detail pages";
}

function getVendorDetailAccessSummary(
  vendor: ReturnType<typeof useVaultData>["vendors"][number],
) {
  const gate = vendor.importMeta?.attributes?.detailShellGate;
  if (gate === "register") {
    return "Exact product routes are public, but direct detail fetches currently resolve through the register shell.";
  }
  if (gate === "provider-access" || vendor.slug === "activepharm") {
    return "Public marketing and trust messaging are visible, but deeper product detail still sits behind provider access.";
  }
  return "Mapped product detail is publicly reachable from the current vendor surface.";
}

function productHasTestingHubEvidence(
  product: ReturnType<typeof useVaultData>["vendorProducts"][number],
  testingHubUrl?: string,
) {
  return Boolean(product.importMeta?.attributes?.publicTestingEvidence && testingHubUrl);
}

function productDetailRouteIsGated(
  product: ReturnType<typeof useVaultData>["vendorProducts"][number],
  vendor: ReturnType<typeof useVaultData>["vendors"][number],
) {
  return Boolean(
    product.importMeta?.notes?.toLowerCase().includes("register shell") ||
      (vendor.slug === "activepharm" &&
        product.importMeta?.notes?.toLowerCase().includes("provider")) ||
      vendor.importMeta?.attributes?.detailShellGate === "register" ||
      vendor.importMeta?.attributes?.detailShellGate === "provider-access",
  );
}

export function VendorsPage() {
  const data = useVaultData();
  const [params, setParams] = useSearchParams();
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_VENDORS);
  const query = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const featured = params.get("featured") === "true";
  const adjacentOnly = params.get("adjacent") === "true";
  const audit = params.get("audit") ?? "";

  const coverage = useMemo(() => {
    const publicVendors = data.vendors.filter((vendor) => hasPublicVendorCoverage(data, vendor.id));
    const mappedPeptideIds = new Set(data.vendorProducts.map((product) => product.peptideId));

    const counts = {
      vendorsWithContact: publicVendors.filter((vendor) => vendor.contact.length > 0).length,
      vendorsWithProducts: publicVendors.length,
      vendorsWithProductImages: publicVendors.filter((vendor) =>
        data.vendorProducts.some((product) => product.vendorId === vendor.id && product.imageUrl),
      ).length,
      vendorsWithCoa: publicVendors.filter((vendor) =>
        data.vendorProducts.some(
          (product) => product.vendorId === vendor.id && product.certificateUrl,
        ),
      ).length,
      vendorsWithPurity: publicVendors.filter((vendor) =>
        data.vendorProducts.some((product) => product.vendorId === vendor.id && hasPurityValue(product.purity)),
      ).length,
      productsWithImages: data.vendorProducts.filter((product) => Boolean(product.imageUrl)).length,
      productsWithCoa: data.vendorProducts.filter((product) => Boolean(product.certificateUrl)).length,
      productsWithPurity: data.vendorProducts.filter((product) => hasPurityValue(product.purity)).length,
      productsUsingLegacyLinks: data.vendorProducts.filter((product) =>
        isLegacyVendorProduct(product.importMeta?.sourceSite, product.productUrl),
      ).length,
      productsUsingFallbackLinks: data.vendorProducts.filter((product) =>
        isFallbackVendorProduct(product.importMeta?.sourceSite, product.productUrl),
      ).length,
      adjacentExtras: publicVendors.reduce(
        (sum, vendor) => sum + getVendorAdjacentExtras(vendor),
        0,
      ),
      vendorsWithAdjacentExtras: publicVendors.filter((vendor) => getVendorAdjacentExtras(vendor) > 0)
        .length,
      mappedPeptides: mappedPeptideIds.size,
      fullyPopulatedVendors: publicVendors.filter((vendor) => {
        const vendorProducts = data.vendorProducts.filter((product) => product.vendorId === vendor.id);
        return (
          vendor.contact.length > 0 &&
          vendorProducts.length > 0 &&
          vendorProducts.some((product) => Boolean(product.imageUrl)) &&
          vendorProducts.some((product) => Boolean(product.certificateUrl))
        );
      }).length,
    };

    return counts;
  }, [data]);
  const vendors = useMemo(
    () =>
      data.vendors
        .filter((vendor) => {
          const vendorProducts = data.vendorProducts.filter(
            (product) => product.vendorId === vendor.id,
          );
          const sourceBackedPeptideIds = getSourceBackedVendorPeptideIds(data, vendor);
          if (!vendorProducts.length && !sourceBackedPeptideIds.length && !hasTrackedVendorPresence(vendor)) {
            return false;
          }
          const hasContact = vendor.contact.length > 0;
          const hasProductImages = vendorProducts.some((product) => Boolean(product.imageUrl));
          const hasCoa = vendorProducts.some((product) => Boolean(product.certificateUrl));
          const hasLegacyProducts = vendorProducts.some((product) =>
            isLegacyVendorProduct(product.importMeta?.sourceSite, product.productUrl),
          );
          const hasFallbackProducts = vendorProducts.some((product) =>
            isFallbackVendorProduct(product.importMeta?.sourceSite, product.productUrl),
          );
          const hasAdjacentExtras = getVendorAdjacentExtras(vendor) > 0;
          const isFullyPopulated =
            hasContact && vendorProducts.length > 0 && hasProductImages && hasCoa;
          const matchesQuery =
            !query ||
            `${vendor.name} ${vendor.description} ${vendor.categories.join(" ")} ${vendor.couponCodes.join(" ")}`
              .toLowerCase()
              .includes(query.toLowerCase());
          const matchesCategory = !category || vendor.categories.includes(category);
          const matchesAudit =
            !audit ||
            (audit === "missing-contact" && !hasContact) ||
            (audit === "missing-product-images" &&
              vendorProducts.length > 0 &&
              !hasProductImages) ||
            (audit === "missing-coa" && vendorProducts.length > 0 && !hasCoa) ||
            (audit === "legacy-product-links" && hasLegacyProducts) ||
            (audit === "fallback-product-links" && hasFallbackProducts) ||
            (audit === "fully-populated" && isFullyPopulated);

          return (
            matchesQuery &&
            matchesCategory &&
            (!featured || vendor.featured) &&
            (!adjacentOnly || hasAdjacentExtras) &&
            matchesAudit
          );
        })
        .sort((left, right) => {
          const leftSummary = getVendorCoverageSummary(data, left);
          const rightSummary = getVendorCoverageSummary(data, right);

          if (audit === "fallback-product-links" || audit === "legacy-product-links") {
            if (leftSummary.fallbackProducts !== rightSummary.fallbackProducts) {
              return rightSummary.fallbackProducts - leftSummary.fallbackProducts;
            }
            if (leftSummary.legacyProducts !== rightSummary.legacyProducts) {
              return rightSummary.legacyProducts - leftSummary.legacyProducts;
            }
          }

          if (rightSummary.exactProducts !== leftSummary.exactProducts) {
            return rightSummary.exactProducts - leftSummary.exactProducts;
          }

          if (leftSummary.fallbackProducts !== rightSummary.fallbackProducts) {
            return leftSummary.fallbackProducts - rightSummary.fallbackProducts;
          }

          return right.peptideCount - left.peptideCount;
        }),
    [adjacentOnly, audit, category, data, featured, query],
  );

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_VENDORS);
  }, [adjacentOnly, audit, category, featured, query, vendors.length]);

  const visibleVendors = useMemo(() => vendors.slice(0, visibleCount), [vendors, visibleCount]);
  const hasMoreVendors = visibleVendors.length < vendors.length;
  const adjacentVendorSpotlight = useMemo(
    () => vendors.filter((vendor) => getVendorAdjacentExtras(vendor) > 0).slice(0, 4),
    [vendors],
  );
  const vendorFreshnessRollup = useMemo(() => getVendorFreshnessRollup(data), [data]);
  const trendingPeptideFeed = useMemo(() => getTrendingPeptides(data, 4), [data]);
  const showTrendingPeptideFeed = !query && !category && !featured && !adjacentOnly && !audit;

  const categories = [...new Set(data.vendors.flatMap((vendor) => vendor.categories))].sort();
  const featuredCategories = categories.slice(0, 6);
  const activeFilterBadges = [
    category || null,
    featured ? "Featured only" : null,
    adjacentOnly ? "Support / adjacent only" : null,
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-8">
      <section className="panel space-y-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <div className="eyebrow">Vendor explorer</div>
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">Vendors</h1>
            <p className="text-sm leading-7 text-slate-300">
              Compare suppliers by product coverage, public ratings, COA availability, compound
              support, and adjacent support items. The goal here is to make vendor research easier
              without forcing you to open ten sites side by side.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/peptides">
              <Button variant="secondary">Browse compounds</Button>
            </Link>
            <Link to="/research">
              <Button variant="ghost">Open research</Button>
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {featuredCategories.map((item) => (
            <button
              className={`rounded-full border px-3 py-1 text-xs uppercase tracking-[0.18em] transition ${
                category === item
                  ? "border-cyan-300/40 bg-cyan-400/10 text-cyan-100"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.06]"
              }`}
              key={item}
              onClick={() =>
                setParams((current) => {
                  if (category === item) current.delete("category");
                  else current.set("category", item);
                  return current;
                })
              }
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
          <div className="eyebrow">Vendors</div>
          <div className="mt-3 text-2xl font-semibold text-white">{coverage.vendorsWithProducts}</div>
          <div className="mt-1 text-sm text-slate-400">Suppliers with mapped public coverage</div>
        </div>
        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
          <div className="eyebrow">Products</div>
          <div className="mt-3 text-2xl font-semibold text-white">{data.vendorProducts.length}</div>
          <div className="mt-1 text-sm text-slate-400">Mapped product cards across the vendor base</div>
        </div>
        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
          <div className="eyebrow">COA coverage</div>
          <div className="mt-3 text-2xl font-semibold text-white">
            {coverage.productsWithCoa}/{data.vendorProducts.length}
          </div>
          <div className="mt-1 text-sm text-slate-400">Products with a public certificate link</div>
        </div>
        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
          <div className="eyebrow">Purity listed</div>
          <div className="mt-3 text-2xl font-semibold text-white">
            {coverage.productsWithPurity}/{data.vendorProducts.length}
          </div>
          <div className="mt-1 text-sm text-slate-400">Products exposing a public purity figure</div>
        </div>
        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
          <div className="eyebrow">Mapped compounds</div>
          <div className="mt-3 text-2xl font-semibold text-white">
            {coverage.mappedPeptides}/{data.peptides.length}
          </div>
          <div className="mt-1 text-sm text-slate-400">Compounds already tied to vendor listings</div>
        </div>
        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
          <div className="eyebrow">Support items</div>
          <div className="mt-3 text-2xl font-semibold text-white">{coverage.adjacentExtras}</div>
          <div className="mt-1 text-sm text-slate-400">
            {coverage.vendorsWithAdjacentExtras} suppliers carry tracked support or exosome extras
          </div>
        </div>
      </section>

      <section className="panel space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl space-y-2">
            <div className="eyebrow">Vendor freshness</div>
            <h2 className="text-2xl font-semibold text-white">How current the mapped shelves are</h2>
            <p className="text-sm leading-7 text-slate-300">
              Public vendor coverage is stronger now, but shelf depth still changes over time. This keeps recent captures, aging shelves, and stale vendors visible instead of leaving freshness implied.
            </p>
          </div>
          <Link className="text-sm text-cyan-300" to="/research">
            Open research
          </Link>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4">
            <div className="eyebrow text-emerald-100">Recently refreshed</div>
            <div className="mt-2 text-2xl font-semibold text-white">{vendorFreshnessRollup.recent}</div>
            <div className="mt-2 text-sm text-slate-300">Vendor shelves refreshed recently enough to count as current coverage.</div>
          </div>
          <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-4">
            <div className="eyebrow text-amber-100">Aging coverage</div>
            <div className="mt-2 text-2xl font-semibold text-white">{vendorFreshnessRollup.aging}</div>
            <div className="mt-2 text-sm text-slate-300">Mapped shelves that are still usable but no longer freshly recaptured.</div>
          </div>
          <div className="rounded-2xl border border-rose-400/20 bg-rose-400/10 p-4">
            <div className="eyebrow text-rose-100">Refresh recommended</div>
            <div className="mt-2 text-2xl font-semibold text-white">{vendorFreshnessRollup.stale}</div>
            <div className="mt-2 text-sm text-slate-300">Tracked vendors drifting far enough behind that a fresh shelf capture is recommended across {vendorFreshnessRollup.tracked} public shelves.</div>
          </div>
        </div>
      </section>

      {adjacentVendorSpotlight.length ? (
        <section className="panel space-y-5 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl space-y-2">
              <div className="eyebrow">Support and adjacent suppliers</div>
              <h2 className="text-2xl font-semibold text-white">Recovery, support, and exosome-adjacent coverage</h2>
              <p className="text-sm leading-7 text-slate-300">
                Some vendors carry adjacent items beyond the main peptide shelf. This spotlight
                keeps those suppliers easy to find without forcing the extras into the primary
                compound catalog.
              </p>
            </div>
            {!adjacentOnly ? (
              <Button
                onClick={() =>
                  setParams((current) => {
                    current.set("adjacent", "true");
                    return current;
                  })
                }
                variant="secondary"
              >
                Show support-only vendors
              </Button>
            ) : (
              <Button
                onClick={() =>
                  setParams((current) => {
                    current.delete("adjacent");
                    return current;
                  })
                }
                variant="ghost"
              >
                Clear support filter
              </Button>
            )}
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {adjacentVendorSpotlight.map((vendor) => (
              <VendorCard
                key={`adjacent-${vendor.id}`}
                summary={hasPublicVendorCoverage(data, vendor.id) ? getVendorCoverageSummary(data, vendor) : undefined}
                vendor={vendor}
              />
            ))}
          </div>
        </section>
      ) : null}

      {showTrendingPeptideFeed ? (
        <section className="panel space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl space-y-2">
              <div className="eyebrow">Current demand signals</div>
              <h2 className="text-2xl font-semibold text-white">Compounds shaping current vendor browsing</h2>
              <p className="text-sm leading-7 text-slate-300">
                {trendingPeptideFeed.mode === "activity"
                  ? `Based on recent local browsing across ${trendingPeptideFeed.activePeptideCount} compounds and related vendor, topic, category, and research pages.`
                  : "Built from stronger starter-compound coverage until there is enough recent local browsing activity to rank live vendor-facing trends."}
              </p>
            </div>
            <Link className="text-sm text-cyan-300" to="/peptides">
              Browse compounds
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {trendingPeptideFeed.items.map((peptide) => (
              <PeptideCard
                key={`vendors-trend-${peptide.id}`}
                peptide={peptide}
                preview={getPeptidePresentation(data, peptide)}
              />
            ))}
          </div>
        </section>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[0.82fr_2fr]">
        <div className="panel space-y-4 p-5 xl:sticky xl:top-24 xl:h-fit">
          <div>
            <div className="eyebrow">Filter vendors</div>
            <div className="mt-2 text-sm leading-7 text-slate-300">
              Narrow by vendor name, category, or featured status. This page stays focused on
              supplier comparison, product shelves, purity visibility, public COA access, and
              support-item visibility where vendors carry adjacent products.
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
            placeholder="Search vendors, categories, or coupon codes"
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
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-3 text-sm text-slate-300">
            <input
              checked={featured}
              onChange={(event) =>
                setParams((current) => {
                  if (event.target.checked) current.set("featured", "true");
                  else current.delete("featured");
                  return current;
                })
              }
              type="checkbox"
            />
            Featured only
          </label>
          <label className="flex items-center gap-3 text-sm text-slate-300">
            <input
              checked={adjacentOnly}
              onChange={(event) =>
                setParams((current) => {
                  if (event.target.checked) current.set("adjacent", "true");
                  else current.delete("adjacent");
                  return current;
                })
              }
              type="checkbox"
            />
            Support / adjacent only
          </label>
          <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">
            <div className="mb-2 flex items-center gap-2 text-white">
              <ShieldCheck className="h-4 w-4 text-cyan-300" />
              Public vendor research
            </div>
            These vendor pages prioritize product shelves, purity visibility, COA access, and
            compound coverage so you can compare suppliers faster.
          </div>
        </div>

        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge variant="muted">{vendors.length} results</Badge>
            {vendors.length ? (
              <Badge variant="muted">
                Showing {visibleVendors.length} of {vendors.length}
              </Badge>
            ) : null}
            {activeFilterBadges.map((item) => (
              <Badge key={item} variant="muted">
                {item}
              </Badge>
            ))}
          </div>
          {vendors.length ? (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {visibleVendors.map((vendor) => (
                  <VendorCard
                    key={vendor.id}
                    summary={hasPublicVendorCoverage(data, vendor.id) ? getVendorCoverageSummary(data, vendor) : undefined}
                    vendor={vendor}
                  />
                ))}
              </div>
              {hasMoreVendors ? (
                <div className="mt-5 flex justify-center">
                  <Button
                    onClick={() => setVisibleCount((current) => current + LOAD_MORE_VENDORS)}
                    variant="secondary"
                  >
                    Load more vendors
                  </Button>
                </div>
              ) : null}
            </>
          ) : (
            <EmptyState
              description="Try widening the query or clearing a category filter."
              title="No vendors matched"
            />
          )}
        </div>
      </div>
    </div>
  );
}

export function VendorDetailPage() {
  const { slug = "" } = useParams();
  const data = useVaultData();
  const vendor = data.vendors.find((item) => item.slug === slug);

  useEffect(() => {
    if (vendor) void recordRecentView("vendor", vendor.id, vendor.name, vendor.slug);
  }, [vendor]);

  if (!vendor) {
    return (
      <EmptyState
        description="This vendor record is not available in the current supplier directory."
        title="Vendor not found"
      />
    );
  }

  const vendorProducts = [...data.vendorProducts.filter((item) => item.vendorId === vendor.id)].sort(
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
  const sourceBackedPeptideIds = getSourceBackedVendorPeptideIds(data, vendor);
  const sourceBackedPeptides = data.peptides.filter((item) => sourceBackedPeptideIds.includes(item.id));
  const sourceArticles = data.articles.filter((item) => item.sourceId === vendor.sourceId);
  const sourceDocuments = data.documents.filter((item) => item.sourceId === vendor.sourceId);
  const sourceTranscripts = data.transcripts.filter((item) => item.sourceId === vendor.sourceId);
  const vendorSource = getVendorSource(data, vendor);
  const relatedReadingCount =
    sourceArticles.length + sourceDocuments.length + sourceTranscripts.length;
  const hasSourceContext =
    Boolean(vendorSource) ||
    Boolean(sourceBackedPeptides.length) ||
    Boolean(relatedReadingCount);
  const vendorFreshness = getVendorFreshnessSummary(vendor);
  const vendorFreshnessTone =
    vendorFreshness.status === "recent"
      ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-100"
      : vendorFreshness.status === "aging"
        ? "border-amber-400/20 bg-amber-400/10 text-amber-100"
        : vendorFreshness.status === "stale"
          ? "border-rose-400/20 bg-rose-400/10 text-rose-100"
          : "border-white/10 bg-white/[0.03] text-slate-300";

  if (!vendorProducts.length) {
    return (
      <div className="space-y-6">
        <Breadcrumbs items={[{ label: "Vendors", href: "/vendors" }, { label: vendor.name }]} />
        <section className="panel p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-4">
                <VendorLogoTile vendor={vendor} />
                <div>
                  <div className="eyebrow">Vendor profile</div>
                  <h1 className="text-3xl font-semibold text-white sm:text-4xl">{vendor.name}</h1>
                </div>
              </div>
              <p className="max-w-3xl text-sm leading-7 text-slate-300">{vendor.description}</p>
              <div className="flex flex-wrap gap-2">
                {vendor.categories.slice(0, 3).map((item) => (
                  <Badge key={item} variant="muted">
                    {item}
                  </Badge>
                ))}
                {vendorSource ? <Badge variant="muted">{vendorSource.trustLevel}</Badge> : null}
                {vendorSource ? (
                  <Badge variant="muted">{cleanDisplayText(vendorSource.evidenceStyle)}</Badge>
                ) : null}
              </div>
              <div
                className={`rounded-2xl p-4 text-sm leading-7 ${
                  hasSourceContext
                    ? "border border-cyan-400/20 bg-cyan-400/10 text-cyan-50"
                    : "border border-amber-400/20 bg-amber-400/10 text-amber-100"
                }`}
              >
                {hasSourceContext
                  ? `This vendor is already represented through related reading${sourceBackedPeptides.length ? `, ${sourceBackedPeptides.length} mapped compounds` : ""}${relatedReadingCount ? `, and ${relatedReadingCount} linked reading records` : ""}. A broader public shelf is still being added.`
                  : "This vendor profile is live so people can track the supplier while the broader public shelf is still being mapped."}
              </div>
            </div>
            {vendor.websiteUrl ? (
              <a href={vendor.websiteUrl} rel="noreferrer" target="_blank">
                <Button variant="secondary">
                  Open site
                  <ExternalLink className="ml-2 h-4 w-4" />
                </Button>
              </a>
            ) : null}
          </div>
        </section>
        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            <DetailSection eyebrow="Coverage status" title="What is public already">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="eyebrow">Product shelf</div>
                  <div className="mt-3 text-2xl font-semibold text-white">Coming online</div>
                  <div className="mt-1 text-sm text-slate-400">Public profile is live even though the broader shelf is still being mapped</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="eyebrow">Mapped compounds</div>
                  <div className="mt-3 text-2xl font-semibold text-white">{sourceBackedPeptides.length}</div>
                  <div className="mt-1 text-sm text-slate-400">Compound context already linked through source coverage</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="eyebrow">Reading records</div>
                  <div className="mt-3 text-2xl font-semibold text-white">{relatedReadingCount}</div>
                  <div className="mt-1 text-sm text-slate-400">Articles, documents, or transcripts tied to this vendor source</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="eyebrow">Site access</div>
                  <div className="mt-3 text-2xl font-semibold text-white">{vendor.websiteUrl ? "Public" : "Tracked"}</div>
                  <div className="mt-1 text-sm text-slate-400">Supplier site is visible while product coverage keeps filling in</div>
                </div>
              </div>
            </DetailSection>
        {sourceBackedPeptides.length ? (
          <DetailSection eyebrow="Mapped compounds" title={`${sourceBackedPeptides.length} source-backed compounds`}>
            <div className="grid gap-4 md:grid-cols-2">
              {sourceBackedPeptides.map((peptide) => (
                <PeptideCard key={peptide.id} peptide={peptide} preview={getPeptidePresentation(data, peptide)} />
              ))}
            </div>
          </DetailSection>
        ) : null}
        {sourceArticles.length ? (
          <DetailSection eyebrow="Articles" title="Linked reading">
            <div className="grid gap-4 md:grid-cols-2">
              {sourceArticles.map((article) => (
                <ArticleCard article={article} key={article.id} />
              ))}
            </div>
          </DetailSection>
        ) : null}
        {sourceDocuments.length ? (
          <DetailSection eyebrow="Documents" title="Guides and reading">
            <div className="grid gap-4 md:grid-cols-2">
              {sourceDocuments.map((document) => (
                <DocumentCard document={document} key={document.id} />
              ))}
            </div>
          </DetailSection>
        ) : null}
        {sourceTranscripts.length ? (
          <DetailSection eyebrow="Transcripts" title="Recorded coverage">
            <div className="grid gap-4 md:grid-cols-2">
              {sourceTranscripts.map((transcript) => (
                <TranscriptCard key={transcript.id} transcript={transcript} />
              ))}
            </div>
          </DetailSection>
        ) : null}
          </div>
          <aside className="space-y-6 xl:sticky xl:top-24 xl:h-fit">
            <DetailSection eyebrow="Source transparency" title="How this vendor is represented">
              <div className="space-y-3 text-sm text-slate-300">
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Source status</div>
                  <div className="mt-2 text-base font-semibold text-white">
                    {vendorSource ? vendorSource.name : "Vendor-only profile"}
                  </div>
                  <div className="mt-2 leading-7">
                    {vendorSource
                      ? vendorSource.shortDescription
                      : "This record stays public so supplier context is still visible while the fuller shelf keeps growing."}
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                    <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Trust context</div>
                    <div className="mt-2 text-sm font-medium text-white">
                      {vendorSource?.trustLevel ?? "Public supplier profile"}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                    <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Evidence style</div>
                    <div className="mt-2 text-sm font-medium text-white">
                      {vendorSource ? cleanDisplayText(vendorSource.evidenceStyle) : "Commercial"}
                    </div>
                  </div>
                  <div className={`rounded-2xl border p-4 ${vendorFreshnessTone}`}>
                    <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Shelf freshness</div>
                    <div className="mt-2 text-sm font-medium text-white">{vendorFreshness.label}</div>
                    <div className="mt-2 text-sm">
                      Last capture {formatVendorFreshnessDate(vendorFreshness.anchor)}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                    <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Days since refresh</div>
                    <div className="mt-2 text-sm font-medium text-white">
                      {Number.isFinite(vendorFreshness.daysOld) ? `${vendorFreshness.daysOld} days` : "Unknown"}
                    </div>
                  </div>
                </div>
                <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-4 text-sm leading-7 text-cyan-50">
                  Some vendor pages go live before every product, COA, and purity field is mapped. That keeps the supplier visible while the catalog fills in.
                </div>
              </div>
            </DetailSection>
          </aside>
        </div>
      </div>
    );
  }

  const vendorPeptides = data.peptides.filter((item) =>
    vendorProducts.some((product) => product.peptideId === item.id),
  );
  const importedMappedProducts = Number(vendor.importMeta?.attributes?.importedMappedProducts ?? vendorProducts.length);
  const importedUnresolvedProducts = Number(vendor.importMeta?.attributes?.importedUnresolvedProducts ?? 0);
  const importedBlendProducts = Number(vendor.importMeta?.attributes?.importedBlendProducts ?? 0);
  const importedExosomeProducts = Number(vendor.importMeta?.attributes?.importedExosomeProducts ?? 0);
  const importedSupportProducts = Number(vendor.importMeta?.attributes?.importedSupportProducts ?? 0);
  const importedOpaqueProducts = Number(vendor.importMeta?.attributes?.importedOpaqueProducts ?? 0);
  const adjacentExtras = getVendorAdjacentExtras(vendor);
  const opaqueEntriesLabel =
    vendor.slug === "activepharm" ? "auth-gated opaque store entries" : "opaque store entries";
  const importedReadableUnresolvedProducts = Number(
    vendor.importMeta?.attributes?.importedReadableUnresolvedProducts ??
      Math.max(importedUnresolvedProducts - importedOpaqueProducts, 0),
  );
  const importedUnresolvedSamples = (vendor.importMeta?.attributes?.importedUnresolvedSamples ?? "")
    .split("|")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 6);
  const vendorCoverage = getVendorCoverageSummary(data, vendor);
  const publicExactSlugProducts = Number(
    vendor.importMeta?.attributes?.publicExactSlugProducts ?? vendorCoverage.exactProducts,
  );
  const publicTestingEvidenceCount = vendorProducts.filter((product) =>
    Boolean(product.importMeta?.attributes?.publicTestingEvidence),
  ).length;
  const testingHubUrl = getVendorTestingHubUrl(vendor);
  const detailAccessLabel = getVendorDetailAccessLabel(vendor);
  const detailAccessSummary = getVendorDetailAccessSummary(vendor);
  const productImageCount = vendorProducts.filter((product) => Boolean(product.imageUrl)).length;
  const certificateCount = vendorProducts.filter((product) => Boolean(product.certificateUrl)).length;
  const productsWithPurityCount = vendorProducts.filter((product) => hasPurityValue(product.purity)).length;
  const testingEvidenceProducts = vendorProducts.filter((product) =>
    productHasTestingHubEvidence(product, testingHubUrl),
  );
  const detailGatedProductCount = vendorProducts.filter((product) =>
    productDetailRouteIsGated(product, vendor),
  ).length;
  const certificateProducts = vendorProducts.filter((product) => Boolean(product.certificateUrl));

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Vendors", href: "/vendors" }, { label: vendor.name }]} />

      <section className="panel p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="eyebrow">Vendor profile</div>
              {vendor.categories.slice(0, 3).map((item) => (
                <Badge key={item} variant="muted">
                  {item}
                </Badge>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <VendorLogoTile vendor={vendor} />
              <h1 className="text-3xl font-semibold text-white sm:text-4xl">{vendor.name}</h1>
            </div>
            <p className="max-w-4xl text-sm leading-7 text-slate-300">{vendor.description}</p>
            <div className="flex flex-wrap gap-2">
              {vendor.couponCodes.map((code) => (
                <Badge key={code} variant="default">
                  Coupon: {code}
                </Badge>
              ))}
              {importedUnresolvedProducts ? (
                <Badge variant="muted">
                  {importedReadableUnresolvedProducts} named extras
                  {importedOpaqueProducts ? ` + ${importedOpaqueProducts} opaque entries` : ""}
                </Badge>
              ) : null}
              {adjacentExtras ? <Badge variant="muted">{adjacentExtras} support / adjacent</Badge> : null}
              {productImageCount ? <Badge variant="muted">{productImageCount} product images</Badge> : null}
              {certificateCount ? <Badge variant="muted">{certificateCount} COA links</Badge> : null}
              {productsWithPurityCount ? <Badge variant="muted">{productsWithPurityCount} purity listed</Badge> : null}
              {publicTestingEvidenceCount ? (
                <Badge variant="muted">{publicTestingEvidenceCount} testing-backed products</Badge>
              ) : null}
              {vendor.importMeta?.attributes?.detailShellGate || vendor.slug === "activepharm" ? (
                <Badge variant="muted">{detailAccessLabel}</Badge>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            {vendor.websiteUrl ? (
              <a href={vendor.websiteUrl} rel="noreferrer" target="_blank">
                <Button variant="secondary">
                  Open site
                  <ExternalLink className="ml-2 h-4 w-4" />
                </Button>
              </a>
            ) : null}
            {testingHubUrl ? (
              <a href={testingHubUrl} rel="noreferrer" target="_blank">
                <Button variant="ghost">
                  Open testing hub
                  <ExternalLink className="ml-2 h-4 w-4" />
                </Button>
              </a>
            ) : null}
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.45fr_0.85fr]">
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            {ratingRows(vendor).map((rating) => (
              <div className="panel p-5" key={rating.label}>
                <div className="eyebrow">{rating.label}</div>
                <div className="mt-3 text-3xl font-semibold text-white">
                  {rating.value?.toFixed(1)}
                </div>
                <div className="mt-1 text-sm text-slate-400">out of 5.0</div>
              </div>
            ))}
          </div>

          <DetailSection eyebrow="Transparency" title="Purity and COA visibility">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="eyebrow">Exact listings</div>
                <div className="mt-3 text-2xl font-semibold text-white">{vendorCoverage.exactProducts}</div>
                <div className="mt-1 text-sm text-slate-400">Products tied to direct current listing pages</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="eyebrow">Public slugs</div>
                <div className="mt-3 text-2xl font-semibold text-white">{publicExactSlugProducts}</div>
                <div className="mt-1 text-sm text-slate-400">Exact product routes publicly exposed from the current vendor surface</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="eyebrow">Testing-backed</div>
                <div className="mt-3 text-2xl font-semibold text-white">{publicTestingEvidenceCount}</div>
                <div className="mt-1 text-sm text-slate-400">Mapped products with separate public testing-page evidence</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="eyebrow">Tracked extras</div>
                <div className="mt-3 text-2xl font-semibold text-white">{importedUnresolvedProducts}</div>
                <div className="mt-1 text-sm text-slate-400">Additional offerings tracked but not yet safe to show as mapped product cards</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="eyebrow">Purity listed</div>
                <div className="mt-3 text-2xl font-semibold text-white">{vendorCoverage.productsWithPurity}</div>
                <div className="mt-1 text-sm text-slate-400">Products exposing a public purity figure</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="eyebrow">COA links</div>
                <div className="mt-3 text-2xl font-semibold text-white">{vendorCoverage.productsWithCoa}</div>
                <div className="mt-1 text-sm text-slate-400">Products with a public certificate or lab document link</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="eyebrow">Support / adjacent</div>
                <div className="mt-3 text-2xl font-semibold text-white">{adjacentExtras}</div>
                <div className="mt-1 text-sm text-slate-400">Named support or exosome extras tracked alongside the peptide shelf</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="eyebrow">Exact + COA</div>
                <div className="mt-3 text-2xl font-semibold text-white">{vendorCoverage.exactProductsWithCoa}</div>
                <div className="mt-1 text-sm text-slate-400">Strongest public combination in the current listings</div>
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm leading-7 text-slate-300">
              <div className="eyebrow">Access model</div>
              <div className="mt-2 text-base font-semibold text-white">{detailAccessLabel}</div>
              <div className="mt-2">
                {detailAccessSummary}
                {publicTestingEvidenceCount
                  ? ` ${publicTestingEvidenceCount} mapped products also have a separate public testing-page evidence trail.`
                  : ""}
              </div>
            </div>
            <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-4 text-sm leading-7 text-cyan-50">
              Purity and COA visibility are shown here as public research signals. They help users compare transparency across suppliers, but they are not substitutes for independent testing or medical guidance.
            </div>
            {importedUnresolvedProducts ? (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm leading-7 text-slate-300">
                This vendor currently has {importedMappedProducts} mapped product cards,{" "}
                {importedReadableUnresolvedProducts} named tracked extras, and {importedOpaqueProducts}{" "}
                {opaqueEntriesLabel} that stay outside the public shelf because they are blend-heavy,
                adjacent/support-oriented, auth-gated, or still too unclear for a safe peptide mapping.
              </div>
            ) : null}
          </DetailSection>

          <DetailSection eyebrow="Product shelf" title={`${vendorProducts.length} mapped products`}>
            <div className="grid gap-4 md:grid-cols-2">
              {vendorProducts.map((product) => {
                const peptide = data.peptides.find((item) => item.id === product.peptideId);
                const productLabel = cleanVendorProductName(product.name, vendor.name, peptide?.name);
                const categoryLabel =
                  peptide && data.categories.find((item) => peptide.categoryIds.includes(item.id))?.name;
                        const adminLabel =
                          peptide?.doseGuides?.find((guide) => guide.recommended)?.administrationMethod.name ??
                          peptide?.doseGuides?.[0]?.administrationMethod.name;
                        const hasPurity = hasPurityValue(product.purity);
                        const hasTestingHubEvidence = productHasTestingHubEvidence(product, testingHubUrl);
                        const detailRouteIsGated = productDetailRouteIsGated(product, vendor);

                return (
                  <div className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5" key={product.id}>
                    <div className="flex gap-4">
                      <div className="h-28 w-24 overflow-hidden rounded-2xl border border-white/10 bg-slate-950/60">
                        {product.imageUrl ? (
                          <img
                            alt={productLabel}
                            className="h-full w-full object-cover"
                            src={product.imageUrl}
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center px-3 text-center text-[11px] uppercase tracking-[0.18em] text-slate-500">
                            No image
                          </div>
                        )}
                      </div>
                      <div className="flex-1 space-y-3">
                        <div>
                          <div className="text-lg font-semibold text-white">{productLabel}</div>
                          {peptide && productLabel !== peptide.name ? (
                            <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                              Peptide: {peptide.name}
                            </div>
                          ) : null}
                          <div className="mt-3 flex flex-wrap gap-2">
                            {categoryLabel ? (
                              <Badge variant="muted">{categoryLabel}</Badge>
                            ) : null}
                            {adminLabel ? <Badge variant="default">{adminLabel}</Badge> : null}
                            {product.importMeta?.sourceSite ? (
                              <Badge variant="muted">{product.importMeta.sourceSite}</Badge>
                            ) : null}
                            {hasPurity ? <Badge variant="muted">{cleanDisplayText(product.purity)}</Badge> : null}
                            {hasTestingHubEvidence ? (
                              <Badge variant="muted">Public testing evidence</Badge>
                            ) : null}
                            {detailRouteIsGated ? (
                              <Badge variant="muted">{detailAccessLabel}</Badge>
                            ) : null}
                          </div>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
                            <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                              Weight
                            </div>
                            <div className="mt-2 text-sm font-medium text-white">
                              {cleanDisplayText(product.weight) ?? "Unknown"}
                            </div>
                          </div>
                          <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
                            <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                              Purity
                            </div>
                            <div className="mt-2 text-sm font-medium text-white">
                              {cleanDisplayText(product.purity) ?? "Not listed"}
                            </div>
                          </div>
                          <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
                            <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                              Testing / lab evidence
                            </div>
                            <div className="mt-2 text-sm font-medium text-white">
                              {product.certificateUrl
                                ? "Public COA link"
                                : hasTestingHubEvidence
                                  ? "Public testing page"
                                  : "No public lab link"}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {product.couponCode ? (
                            <Badge variant="default">{product.couponCode}</Badge>
                          ) : null}
                          {product.certificateUrl ? (
                            <Badge variant="muted">
                              <ShieldCheck className="mr-1 h-3 w-3" />
                              COA available
                            </Badge>
                          ) : (
                            <Badge variant="muted">No public COA</Badge>
                          )}
                          {hasTestingHubEvidence ? <Badge variant="muted">Testing page evidence</Badge> : null}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {peptide ? (
                            <Link to={`/peptides/${peptide.slug}`}>
                              <Button size="sm" variant="ghost">
                                View peptide
                              </Button>
                            </Link>
                          ) : null}
                          <a href={product.productUrl} rel="noreferrer" target="_blank">
                            <Button size="sm" variant="secondary">
                              Open product
                              <ExternalLink className="ml-2 h-4 w-4" />
                            </Button>
                          </a>
                          {product.certificateUrl ? (
                            <a href={product.certificateUrl} rel="noreferrer" target="_blank">
                              <Button size="sm" variant="ghost">
                                Open COA
                              </Button>
                            </a>
                          ) : null}
                          {hasTestingHubEvidence ? (
                            <a href={testingHubUrl ?? product.importMeta?.listUrl ?? product.productUrl} rel="noreferrer" target="_blank">
                              <Button size="sm" variant="ghost">
                                Open testing evidence
                              </Button>
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </DetailSection>

          {testingEvidenceProducts.length ? (
            <DetailSection eyebrow="Testing shelf" title="Products with public testing-page evidence">
              <div className="grid gap-4 md:grid-cols-2">
                {testingEvidenceProducts.map((product) => {
                  const peptide = data.peptides.find((item) => item.id === product.peptideId);
                  const productLabel = cleanVendorProductName(product.name, vendor.name, peptide?.name);

                  return (
                    <div className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5" key={`testing-${product.id}`}>
                      <div className="space-y-2">
                        <div className="text-lg font-semibold text-white">{productLabel}</div>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="muted">Public testing evidence</Badge>
                          {peptide ? <Badge variant="muted">{peptide.name}</Badge> : null}
                          {productDetailRouteIsGated(product, vendor) ? (
                            <Badge variant="muted">{detailAccessLabel}</Badge>
                          ) : null}
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <a href={product.productUrl} rel="noreferrer" target="_blank">
                          <Button size="sm" variant="secondary">
                            Open product
                            <ExternalLink className="ml-2 h-4 w-4" />
                          </Button>
                        </a>
                        <a href={testingHubUrl ?? product.importMeta?.listUrl ?? product.productUrl} rel="noreferrer" target="_blank">
                          <Button size="sm" variant="ghost">Open testing evidence</Button>
                        </a>
                        {product.certificateUrl ? (
                          <a href={product.certificateUrl} rel="noreferrer" target="_blank">
                            <Button size="sm" variant="ghost">Open COA</Button>
                          </a>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </DetailSection>
          ) : null}

          {certificateProducts.length ? (
            <DetailSection eyebrow="Certificate shelf" title="Products with public COA links">
              <div className="grid gap-4 md:grid-cols-2">
                {certificateProducts.map((product) => {
                  const peptide = data.peptides.find((item) => item.id === product.peptideId);
                  const productLabel = cleanVendorProductName(product.name, vendor.name, peptide?.name);

                  return (
                    <div className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5" key={`coa-${product.id}`}>
                      <div className="space-y-2">
                        <div className="text-lg font-semibold text-white">{productLabel}</div>
                        <div className="flex flex-wrap gap-2">
                          {hasPurityValue(product.purity) ? (
                            <Badge variant="muted">{cleanDisplayText(product.purity)}</Badge>
                          ) : null}
                          {peptide ? <Badge variant="muted">{peptide.name}</Badge> : null}
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <a href={product.productUrl} rel="noreferrer" target="_blank">
                          <Button size="sm" variant="secondary">
                            Open product
                            <ExternalLink className="ml-2 h-4 w-4" />
                          </Button>
                        </a>
                        <a href={product.certificateUrl} rel="noreferrer" target="_blank">
                          <Button size="sm" variant="ghost">Open COA</Button>
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </DetailSection>
          ) : null}

          <div className="space-y-4">
            <h2 className="section-title">Mapped compounds</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {vendorPeptides.map((peptide) => (
                <PeptideCard
                  key={peptide.id}
                  peptide={peptide}
                  preview={getPeptidePresentation(data, peptide)}
                />
              ))}
            </div>
          </div>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-24 xl:h-fit">
          <DetailSection eyebrow="Coverage" title="At a glance">
            <div className="space-y-3 text-sm text-slate-300">
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                <span>Mapped peptides</span>
                <span className="text-white">{vendor.peptideCount}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                <span>Mapped product cards</span>
                <span className="text-white">{vendorProducts.length}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                <span>Public exact slugs</span>
                <span className="text-white">{publicExactSlugProducts}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                <span>Product images</span>
                <span className="text-white">{productImageCount}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                <span>COA links</span>
                <span className="text-white">{certificateCount}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                <span>Purity listed</span>
                <span className="text-white">{productsWithPurityCount}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                <span>Testing-backed</span>
                <span className="text-white">{testingEvidenceProducts.length}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                <span>Support / adjacent</span>
                <span className="text-white">{adjacentExtras}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                <span>Gated detail routes</span>
                <span className="text-white">{detailGatedProductCount}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                <span>Exact listings with COA</span>
                <span className="text-white">{vendorCoverage.exactProductsWithCoa}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                <span>Linked reading</span>
                <span className="text-white">{relatedReadingCount}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span>Coupon codes</span>
                <span className="text-white">{vendor.couponCodes.join(", ") || "None"}</span>
              </div>
            </div>
          </DetailSection>

          <DetailSection eyebrow="Source transparency" title="Source and evidence context">
            <div className="space-y-4 text-sm text-slate-300">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Source context</div>
                <div className="mt-2 text-base font-semibold text-white">
                  {vendorSource ? vendorSource.name : "Direct vendor shelf"}
                </div>
                <div className="mt-2 leading-7">
                  {vendorSource
                    ? vendorSource.description
                    : "This vendor is represented directly through mapped product pages, public contact links, and current listing coverage."}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Trust context</div>
                  <div className="mt-2 text-sm font-medium text-white">
                    {vendorSource?.trustLevel ?? "Direct vendor listing"}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Evidence style</div>
                  <div className="mt-2 text-sm font-medium text-white">
                    {vendorSource ? cleanDisplayText(vendorSource.evidenceStyle) : "Commercial"}
                  </div>
                </div>
                <div className={`rounded-2xl border p-4 ${vendorFreshnessTone}`}>
                  <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Shelf freshness</div>
                  <div className="mt-2 text-sm font-medium text-white">{vendorFreshness.label}</div>
                  <div className="mt-2 text-sm">
                    Last capture {formatVendorFreshnessDate(vendorFreshness.anchor)}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Days since refresh</div>
                  <div className="mt-2 text-sm font-medium text-white">
                    {Number.isFinite(vendorFreshness.daysOld) ? `${vendorFreshness.daysOld} days` : "Unknown"}
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Related reading</div>
                <div className="mt-2 text-sm leading-7 text-slate-300">
                  {relatedReadingCount
                    ? `${relatedReadingCount} linked reading records connect this vendor to broader research and educational context.`
                    : "This vendor is currently represented mainly through product-shelf coverage rather than a linked reading library."}
                </div>
              </div>
            </div>
          </DetailSection>

          <DetailSection eyebrow="Transparency notes" title="Public transparency snapshot">
            <div className="space-y-4 text-sm text-slate-300">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-emerald-200">
                    Exact products
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-white">{vendorCoverage.exactProducts}</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                    Public slugs
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-white">{publicExactSlugProducts}</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                    Testing-backed
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-white">{publicTestingEvidenceCount}</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                    Tracked extras
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-white">
                    {importedReadableUnresolvedProducts}
                  </div>
                </div>
                <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-cyan-200">
                    Purity listed
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-white">{productsWithPurityCount}</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                    COA links
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-white">{certificateCount}</div>
                </div>
                {importedOpaqueProducts ? (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                      Opaque entries
                    </div>
                    <div className="mt-2 text-2xl font-semibold text-white">{importedOpaqueProducts}</div>
                  </div>
                ) : null}
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Public transparency snapshot</div>
                <div className="mt-2 text-sm leading-7 text-slate-300">
                  This vendor currently exposes {productsWithPurityCount} purity figures, {certificateCount} public COA links, and {publicTestingEvidenceCount} mapped products with separate public testing-page evidence across {vendorProducts.length} mapped products.
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Detail access model</div>
                <div className="mt-2 text-sm leading-7 text-slate-300">
                  {detailAccessSummary}
                </div>
              </div>

              {importedUnresolvedProducts ? (
                <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Normalization status</div>
                  <div className="mt-2 text-sm leading-7 text-slate-300">
                    {importedBlendProducts} blend-heavy listings, {importedExosomeProducts} exosome-focused entries,{" "}
                    {importedSupportProducts} support or adjacent items, and {importedOpaqueProducts}{" "}
                    {vendor.slug === "activepharm"
                      ? "auth-gated opaque store records"
                      : "opaque/private-label listings"}{" "}
                    are still tracked separately while safe product normalization catches up. The readable extras are
                    surfaced here first; the opaque slug-only entries stay counted but de-emphasized until they can be
                    identified safely.
                  </div>
                  {importedUnresolvedSamples.length ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {importedUnresolvedSamples.map((sample) => (
                        <Badge key={sample} variant="muted">
                          {sample}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </DetailSection>

          <DetailSection eyebrow="Contact" title="Vendor contact">
            <div className="space-y-3">
              {vendor.importMeta?.fieldOrigins?.contact ? (
                <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                  Source: {vendor.importMeta.fieldOrigins.contact}
                </div>
              ) : null}
              {vendor.contact.length ? (
                vendor.contact.map((item) => (
                  <a
                    className="block rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/10"
                    href={item.url ?? item.value}
                    key={item.label}
                    rel="noreferrer"
                    target="_blank"
                  >
                    <div className="font-semibold text-white">{item.label}</div>
                    <div className="mt-2 text-slate-300">{item.value}</div>
                  </a>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-slate-400">
                  No public contact link was exposed on the imported vendor pages.
                </div>
              )}
            </div>
          </DetailSection>
        </aside>
      </div>

      {sourceArticles.length ? (
        <DetailSection eyebrow="Articles" title="Related reading">
          <div className="grid gap-4 md:grid-cols-2">
            {sourceArticles.map((article) => (
              <ArticleCard article={article} key={article.id} />
            ))}
          </div>
        </DetailSection>
      ) : null}

      {sourceDocuments.length ? (
        <DetailSection eyebrow="Documents" title="Guides and notes">
          <div className="grid gap-4 md:grid-cols-2">
            {sourceDocuments.map((document) => (
              <DocumentCard document={document} key={document.id} />
            ))}
          </div>
        </DetailSection>
      ) : null}

      {sourceTranscripts.length ? (
        <DetailSection eyebrow="Transcripts" title="Recorded coverage">
          <div className="grid gap-4 md:grid-cols-2">
            {sourceTranscripts.map((transcript) => (
              <TranscriptCard key={transcript.id} transcript={transcript} />
            ))}
          </div>
        </DetailSection>
      ) : null}
    </div>
  );
}
