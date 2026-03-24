import { useEffect, useMemo, useState } from "react";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PeptideCard, VendorCard } from "@/components/cards";
import { DetailSection } from "@/components/detail-section";
import { EmptyState } from "@/components/empty-state";
import { FavoritesToggle } from "@/components/favorites-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useVaultData } from "@/hooks/use-vault-data";
import { recordRecentView } from "@/lib/actions";
import { getPeptidePresentation, getVendorCoverageSummary } from "@/lib/catalog";
import {
  cleanDisplayText,
  cleanVendorProductName,
  getVendorProductSourceTier,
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

export function VendorsPage() {
  const data = useVaultData();
  const [params, setParams] = useSearchParams();
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_VENDORS);
  const query = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const featured = params.get("featured") === "true";
  const audit = params.get("audit") ?? "";

  const coverage = useMemo(() => {
    const mappedPeptideIds = new Set(data.vendorProducts.map((product) => product.peptideId));

    const counts = {
      vendorsWithContact: data.vendors.filter((vendor) => vendor.contact.length > 0).length,
      vendorsWithProducts: data.vendors.filter((vendor) =>
        data.vendorProducts.some((product) => product.vendorId === vendor.id),
      ).length,
      vendorsWithProductImages: data.vendors.filter((vendor) =>
        data.vendorProducts.some((product) => product.vendorId === vendor.id && product.imageUrl),
      ).length,
      vendorsWithCoa: data.vendors.filter((vendor) =>
        data.vendorProducts.some(
          (product) => product.vendorId === vendor.id && product.certificateUrl,
        ),
      ).length,
      productsWithImages: data.vendorProducts.filter((product) => Boolean(product.imageUrl)).length,
      productsWithCoa: data.vendorProducts.filter((product) => Boolean(product.certificateUrl)).length,
      productsUsingLegacyLinks: data.vendorProducts.filter((product) =>
        isLegacyVendorProduct(product.importMeta?.sourceSite, product.productUrl),
      ).length,
      productsUsingFallbackLinks: data.vendorProducts.filter((product) =>
        isFallbackVendorProduct(product.importMeta?.sourceSite, product.productUrl),
      ).length,
      mappedPeptides: mappedPeptideIds.size,
      fullyPopulatedVendors: data.vendors.filter((vendor) => {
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
  const fallbackVendorWatchlist = useMemo(
    () =>
      [...data.vendors]
        .map((vendor) => ({
          vendor,
          summary: getVendorCoverageSummary(data, vendor),
        }))
        .filter((entry) => entry.summary.legacyProducts > 0 || entry.summary.fallbackProducts > 0)
        .sort((left, right) => {
          if (left.summary.fallbackProducts !== right.summary.fallbackProducts) {
            return right.summary.fallbackProducts - left.summary.fallbackProducts;
          }
          if (left.summary.legacyProducts !== right.summary.legacyProducts) {
            return right.summary.legacyProducts - left.summary.legacyProducts;
          }
          if (left.summary.fallbackProducts !== right.summary.fallbackProducts) {
            return right.summary.fallbackProducts - left.summary.fallbackProducts;
          }
          return left.vendor.name.localeCompare(right.vendor.name);
        })
        .slice(0, 4),
    [data],
  );

  const vendors = useMemo(
    () =>
      data.vendors
        .filter((vendor) => {
          const vendorProducts = data.vendorProducts.filter(
            (product) => product.vendorId === vendor.id,
          );
          const hasContact = vendor.contact.length > 0;
          const hasProductImages = vendorProducts.some((product) => Boolean(product.imageUrl));
          const hasCoa = vendorProducts.some((product) => Boolean(product.certificateUrl));
          const hasLegacyProducts = vendorProducts.some((product) =>
            isLegacyVendorProduct(product.importMeta?.sourceSite, product.productUrl),
          );
          const hasFallbackProducts = vendorProducts.some((product) =>
            isFallbackVendorProduct(product.importMeta?.sourceSite, product.productUrl),
          );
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

          return matchesQuery && matchesCategory && (!featured || vendor.featured) && matchesAudit;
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
    [audit, category, data, featured, query],
  );

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_VENDORS);
  }, [audit, category, featured, query, vendors.length]);

  const visibleVendors = useMemo(() => vendors.slice(0, visibleCount), [vendors, visibleCount]);
  const hasMoreVendors = visibleVendors.length < vendors.length;

  const categories = [...new Set(data.vendors.flatMap((vendor) => vendor.categories))].sort();

  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">Vendor atlas</div>
        <h1 className="text-4xl font-semibold text-white">Vendors</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
          Browse vendor coverage, mapped products, ratings, and coupon-aware product links without
          opening each vendor site one by one.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.8fr_2fr]">
        <div className="panel sticky top-24 h-fit space-y-4 p-5">
          <input
            className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
            onChange={(event) =>
              setParams((current) => {
                current.set("q", event.target.value);
                return current;
              })
            }
            placeholder="Search vendors"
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

          <div className="space-y-3 rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
            <div className="eyebrow">Vendor audit</div>
            <div className="space-y-2">
              {[
                ["missing-contact", `Missing contact (${data.vendors.length - coverage.vendorsWithContact})`],
                [
                  "missing-product-images",
                  `Missing product images (${coverage.vendorsWithProducts - coverage.vendorsWithProductImages})`,
                ],
                [
                  "missing-coa",
                  `Missing COA coverage (${coverage.vendorsWithProducts - coverage.vendorsWithCoa})`,
                ],
                [
                  "legacy-product-links",
                  `Legacy product links (${coverage.productsUsingLegacyLinks})`,
                ],
                [
                  "fallback-product-links",
                  `Fallback product links (${coverage.productsUsingFallbackLinks})`,
                ],
                ["fully-populated", `Fully populated (${coverage.fullyPopulatedVendors})`],
              ].map(([value, label]) => (
                <button
                  className={`w-full rounded-2xl border px-3 py-3 text-left text-sm transition ${
                    audit === value
                      ? "border-cyan-300/40 bg-cyan-400/10 text-white"
                      : "border-white/10 bg-slate-950/40 text-slate-300 hover:bg-white/[0.06]"
                  }`}
                  key={value}
                  onClick={() =>
                    setParams((current) => {
                      if (audit === value) current.delete("audit");
                      else current.set("audit", value);
                      return current;
                    })
                  }
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>
            {audit ? (
              <div className="grid gap-2 sm:grid-cols-2">
                <Button
                  className="w-full"
                  onClick={() =>
                    setParams((current) => {
                      current.delete("audit");
                      return current;
                    })
                  }
                  size="sm"
                  variant="ghost"
                >
                  Clear audit filter
                </Button>
                <Link to="/quality?scope=vendors">
                  <Button className="w-full" size="sm" variant="secondary">
                    Open quality
                  </Button>
                </Link>
              </div>
            ) : null}
          </div>

          <div className="space-y-3 rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
            <div className="eyebrow">Fallback watchlist</div>
            <div className="space-y-2">
              {fallbackVendorWatchlist.map(({ vendor, summary }) => (
                <Link
                  className="block rounded-2xl border border-white/10 bg-slate-950/40 px-3 py-3 text-sm text-slate-200 transition hover:bg-white/[0.06]"
                  key={vendor.id}
                  to={`/quality?scope=vendors&q=${encodeURIComponent(vendor.name)}`}
                >
                  <div className="font-medium text-white">{vendor.name}</div>
                  <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                    {summary.fallbackProducts} fallback / {summary.exactProducts} exact
                    {summary.legacyProducts ? ` / ${summary.legacyProducts} legacy` : ""}
                  </div>
                </Link>
              ))}
              {!fallbackVendorWatchlist.length ? (
                <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-3 py-3 text-sm text-emerald-100">
                  No vendors currently need legacy or fallback link review.
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
              <div className="eyebrow">Public contact</div>
              <div className="mt-3 text-2xl font-semibold text-white">
                {coverage.vendorsWithContact}/{data.vendors.length}
              </div>
              <div className="mt-1 text-sm text-slate-400">vendors with a public contact path</div>
            </div>
            <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
              <div className="eyebrow">Product imagery</div>
              <div className="mt-3 text-2xl font-semibold text-white">
                {coverage.productsWithImages}/{data.vendorProducts.length}
              </div>
              <div className="mt-1 text-sm text-slate-400">product cards with public imagery</div>
            </div>
            <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
              <div className="eyebrow">COA coverage</div>
              <div className="mt-3 text-2xl font-semibold text-white">
                {coverage.productsWithCoa}/{data.vendorProducts.length}
              </div>
              <div className="mt-1 text-sm text-slate-400">product cards with certificate links</div>
            </div>
            <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
              <div className="eyebrow">Mapped compounds</div>
              <div className="mt-3 text-2xl font-semibold text-white">
                {coverage.mappedPeptides}/{data.peptides.length}
              </div>
              <div className="mt-1 text-sm text-slate-400">compounds tied to vendor listings</div>
            </div>
            <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
              <div className="eyebrow">Legacy links</div>
              <div className="mt-3 text-2xl font-semibold text-white">
                {coverage.productsUsingLegacyLinks}/{data.vendorProducts.length}
              </div>
              <div className="mt-1 text-sm text-slate-400">
                verified legacy-domain product pages still awaiting staging replacement
              </div>
            </div>
            <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
              <div className="eyebrow">Fallback links</div>
              <div className="mt-3 text-2xl font-semibold text-white">
                {coverage.productsUsingFallbackLinks}/{data.vendorProducts.length}
              </div>
              <div className="mt-1 text-sm text-slate-400">
                product cards still using legacy main-site URLs
              </div>
            </div>
          </div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge variant="muted">{vendors.length} results</Badge>
            {vendors.length ? (
              <Badge variant="muted">
                Showing {visibleVendors.length} of {vendors.length}
              </Badge>
            ) : null}
            {audit ? <Badge variant="default">{audit.replace(/-/g, " ")}</Badge> : null}
          </div>
          {vendors.length ? (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visibleVendors.map((vendor) => (
                  <VendorCard
                    key={vendor.id}
                    summary={getVendorCoverageSummary(data, vendor)}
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
        description="This vendor record is not available in the current local catalog."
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
  const vendorPeptides = data.peptides.filter((item) =>
    vendorProducts.some((product) => product.peptideId === item.id),
  );
  const productImageCount = vendorProducts.filter((product) => Boolean(product.imageUrl)).length;
  const certificateCount = vendorProducts.filter((product) => Boolean(product.certificateUrl)).length;
  const legacyLinkCount = vendorProducts.filter((product) =>
    isLegacyVendorProduct(product.importMeta?.sourceSite, product.productUrl),
  ).length;
  const fallbackLinkCount = vendorProducts.filter((product) =>
    isFallbackVendorProduct(product.importMeta?.sourceSite, product.productUrl),
  ).length;
  const exactProductCount = vendorProducts.length - legacyLinkCount - fallbackLinkCount;
  const legacyProducts = vendorProducts.filter((product) =>
    isLegacyVendorProduct(product.importMeta?.sourceSite, product.productUrl),
  );
  const fallbackProducts = vendorProducts.filter((product) =>
    isFallbackVendorProduct(product.importMeta?.sourceSite, product.productUrl),
  );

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
              <h1 className="text-4xl font-semibold text-white">{vendor.name}</h1>
              <FavoritesToggle
                entityId={vendor.id}
                entityType="vendor"
                favorites={data.favorites}
              />
            </div>
            <p className="max-w-4xl text-sm leading-7 text-slate-300">{vendor.description}</p>
            <div className="flex flex-wrap gap-2">
              {vendor.couponCodes.map((code) => (
                <Badge key={code} variant="default">
                  Coupon: {code}
                </Badge>
              ))}
              {legacyLinkCount ? <Badge variant="muted">{legacyLinkCount} legacy links</Badge> : null}
              {fallbackLinkCount ? <Badge variant="muted">{fallbackLinkCount} fallback links</Badge> : null}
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

          <DetailSection eyebrow="Mapped products" title={`${vendorProducts.length} vendor products`}>
            <div className="grid gap-4 md:grid-cols-2">
              {vendorProducts.map((product) => {
                const peptide = data.peptides.find((item) => item.id === product.peptideId);
                const productLabel = cleanVendorProductName(product.name, vendor.name, peptide?.name);
                const categoryLabel =
                  peptide && data.categories.find((item) => peptide.categoryIds.includes(item.id))?.name;
                const adminLabel =
                  peptide?.doseGuides?.find((guide) => guide.recommended)?.administrationMethod.name ??
                  peptide?.doseGuides?.[0]?.administrationMethod.name;
                const usesFallbackLink = isFallbackVendorProduct(
                  product.importMeta?.sourceSite,
                  product.productUrl,
                );
                const usesLegacyLink = isLegacyVendorProduct(
                  product.importMeta?.sourceSite,
                  product.productUrl,
                );

                return (
                  <div
                    className={`rounded-[1.6rem] border p-5 ${
                      usesFallbackLink || usesLegacyLink
                        ? "border-amber-500/20 bg-amber-500/[0.05]"
                        : "border-white/10 bg-white/[0.03]"
                    }`}
                    key={product.id}
                  >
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
                            {usesFallbackLink ? (
                              <Badge variant="muted">Fallback source</Badge>
                            ) : usesLegacyLink ? (
                              <Badge variant="muted">Legacy exact source</Badge>
                            ) : (
                              <Badge variant="muted">Exact source</Badge>
                            )}
                            {product.importMeta?.sourceSite ? (
                              <Badge variant="muted">{product.importMeta.sourceSite}</Badge>
                            ) : null}
                          </div>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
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
                              {product.purity ?? "Not listed"}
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
                          ) : null}
                        </div>
                        {product.importMeta?.notes ? (
                          <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs leading-6 text-amber-100">
                            {product.importMeta.notes}
                          </div>
                        ) : null}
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
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </DetailSection>

          <div className="space-y-4">
            <h2 className="section-title">Vendor peptides</h2>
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
                <span>Product images</span>
                <span className="text-white">{productImageCount}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                <span>COA links</span>
                <span className="text-white">{certificateCount}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                <span>Legacy product links</span>
                <span className="text-white">{legacyLinkCount}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                <span>Fallback product links</span>
                <span className="text-white">{fallbackLinkCount}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span>Coupon codes</span>
                <span className="text-white">{vendor.couponCodes.join(", ") || "None"}</span>
              </div>
            </div>
          </DetailSection>

          <DetailSection eyebrow="Source quality" title="Verification status">
            <div className="space-y-4 text-sm text-slate-300">
              {fallbackLinkCount ? (
                <Link to={`/quality?scope=vendors&q=${encodeURIComponent(vendor.name)}`}>
                  <Button className="w-full" variant="secondary">
                    Open quality queue
                  </Button>
                </Link>
              ) : null}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-emerald-200">
                    Exact products
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-white">{exactProductCount}</div>
                </div>
                <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-amber-200">
                    Legacy products
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-white">{legacyLinkCount}</div>
                </div>
                <div className="rounded-2xl border border-rose-400/20 bg-rose-400/10 p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-rose-200">
                    Fallback products
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-white">{fallbackLinkCount}</div>
                </div>
              </div>

              {legacyLinkCount || fallbackLinkCount ? (
                <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4 text-amber-100">
                  {fallbackLinkCount
                    ? "Some product cards for this vendor are still fallback-linked and need stronger source verification."
                    : "Some product cards for this vendor are confirmed on the legacy Kits4Less domain, but exact staging replacement pages are still not fully verified."}
                </div>
              ) : (
                <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-emerald-100">
                  All current product cards for this vendor are using exact-source links.
                </div>
              )}

              {legacyProducts.length || fallbackProducts.length ? (
                <div className="space-y-2">
                  <div className="eyebrow">Needs exact verification</div>
                  {[...legacyProducts, ...fallbackProducts].map((product) => {
                    const peptide = data.peptides.find((item) => item.id === product.peptideId);
                    const productLabel = cleanVendorProductName(product.name, vendor.name, peptide?.name);
                    const productTier = getVendorProductSourceTier(
                      product.importMeta?.sourceSite,
                      product.productUrl,
                    );

                    return (
                      <div
                        className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3"
                        key={`fallback-${product.id}`}
                      >
                        <div className="font-medium text-white">{productLabel}</div>
                        <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                          {peptide?.name ?? "Unmapped peptide"} /{" "}
                          {productTier === "legacy-exact" ? "legacy exact" : "fallback"}
                        </div>
                      </div>
                    );
                  })}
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
    </div>
  );
}
