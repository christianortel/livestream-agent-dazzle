import { useEffect, useMemo, useState } from "react";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ArticleCard, DocumentCard, PeptideCard, TranscriptCard, VendorCard, VendorLogoTile } from "@/components/cards";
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
  getVendorProductSourceTierLabel,
  hasPurityValue,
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

export function VendorsPage() {
  const data = useVaultData();
  const [params, setParams] = useSearchParams();
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_VENDORS);
  const query = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const featured = params.get("featured") === "true";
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
  const featuredCategories = categories.slice(0, 6);
  const activeFilterBadges = [
    category || null,
    featured ? "Featured only" : null,
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-8">
      <section className="panel space-y-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <div className="eyebrow">Vendor explorer</div>
            <h1 className="text-4xl font-semibold text-white">Vendors</h1>
            <p className="text-sm leading-7 text-slate-300">
              Compare suppliers by product coverage, public ratings, COA availability, and
              compound support. The goal here is to make vendor research easier without forcing you
              to open ten sites side by side.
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

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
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
      </section>

      <div className="grid gap-6 xl:grid-cols-[0.82fr_2fr]">
        <div className="panel sticky top-24 h-fit space-y-4 p-5">
          <div>
            <div className="eyebrow">Filter vendors</div>
            <div className="mt-2 text-sm leading-7 text-slate-300">
              Narrow by vendor name, category, or featured status. Internal maintenance views still
              exist behind the scenes, but the public flow stays focused on vendor comparison,
              purity visibility, and public lab-document coverage.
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
          <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">
            <div className="mb-2 flex items-center gap-2 text-white">
              <ShieldCheck className="h-4 w-4 text-cyan-300" />
              Public vendor research
            </div>
            Product link verification and maintenance still happen internally, but public vendor
            pages now prioritize product shelves, purity visibility, COA access, and compound coverage.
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
            {audit ? <Badge variant="default">special filtered view active</Badge> : null}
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

  if (!vendorProducts.length) {
    return (
      <div className="space-y-6">
        <Breadcrumbs items={[{ label: "Vendors", href: "/vendors" }, { label: vendor.name }]} />
        <EmptyState
          description={
            sourceBackedPeptides.length || sourceArticles.length || sourceDocuments.length || sourceTranscripts.length
              ? "This profile is currently represented through source-backed clinic and education coverage rather than mapped product cards."
              : "This supplier has been added as a tracking target, but its public product catalog has not been mapped into the live vendor directory yet."
          }
          title={
            sourceBackedPeptides.length || sourceArticles.length || sourceDocuments.length || sourceTranscripts.length
              ? "Source-backed vendor coverage"
              : "Catalog coverage pending"
          }
        />
        <section className="panel p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-4">
                <VendorLogoTile vendor={vendor} />
                <div>
                  <div className="eyebrow">Tracked vendor</div>
                  <h1 className="text-4xl font-semibold text-white">{vendor.name}</h1>
                </div>
              </div>
              <p className="max-w-3xl text-sm leading-7 text-slate-300">{vendor.description}</p>
              <div
                className={`rounded-2xl p-4 text-sm leading-7 ${
                  sourceBackedPeptides.length || sourceArticles.length || sourceDocuments.length || sourceTranscripts.length
                    ? "border border-cyan-400/20 bg-cyan-400/10 text-cyan-50"
                    : "border border-amber-400/20 bg-amber-400/10 text-amber-100"
                }`}
              >
                {sourceBackedPeptides.length || sourceArticles.length || sourceDocuments.length || sourceTranscripts.length
                  ? `This vendor is live in the directory through ${sourceBackedPeptides.length} mapped compounds and ${sourceArticles.length + sourceDocuments.length + sourceTranscripts.length} linked research records from its source coverage.`
                  : "Public vendor coverage will appear here after the product catalog is imported and mapped to compounds."}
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

  const vendorPeptides = data.peptides.filter((item) =>
    vendorProducts.some((product) => product.peptideId === item.id),
  );
  const productImageCount = vendorProducts.filter((product) => Boolean(product.imageUrl)).length;
  const certificateCount = vendorProducts.filter((product) => Boolean(product.certificateUrl)).length;
  const productsWithPurityCount = vendorProducts.filter((product) => hasPurityValue(product.purity)).length;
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
  const certificateProducts = vendorProducts.filter((product) => Boolean(product.certificateUrl));
  const vendorCoverage = getVendorCoverageSummary(data, vendor);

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
              {productImageCount ? <Badge variant="muted">{productImageCount} product images</Badge> : null}
              {certificateCount ? <Badge variant="muted">{certificateCount} COA links</Badge> : null}
              {productsWithPurityCount ? <Badge variant="muted">{productsWithPurityCount} purity listed</Badge> : null}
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

          <DetailSection eyebrow="Public quality snapshot" title="Purity and COA visibility">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="eyebrow">Exact listings</div>
                <div className="mt-3 text-2xl font-semibold text-white">{vendorCoverage.exactProducts}</div>
                <div className="mt-1 text-sm text-slate-400">Products tied to direct current listing pages</div>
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
                <div className="eyebrow">Exact + COA</div>
                <div className="mt-3 text-2xl font-semibold text-white">{vendorCoverage.exactProductsWithCoa}</div>
                <div className="mt-1 text-sm text-slate-400">Strongest public combination in the current listings</div>
              </div>
            </div>
            <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-4 text-sm leading-7 text-cyan-50">
              Purity and COA visibility are shown here as public research signals. They help users compare transparency across suppliers, but they are not substitutes for independent testing or medical guidance.
            </div>
          </DetailSection>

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
                const productTier = getVendorProductSourceTier(
                  product.importMeta?.sourceSite,
                  product.productUrl,
                );
                const hasPurity = hasPurityValue(product.purity);

                return (
                  <div
                    className={`rounded-[1.6rem] border p-5 ${
                      productTier !== "exact"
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
                            <Badge variant="muted">{getVendorProductSourceTierLabel(productTier)}</Badge>
                            {product.importMeta?.sourceSite ? (
                              <Badge variant="muted">{product.importMeta.sourceSite}</Badge>
                            ) : null}
                            {hasPurity ? <Badge variant="muted">{cleanDisplayText(product.purity)}</Badge> : null}
                          </div>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-3">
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
                              Lab document
                            </div>
                            <div className="mt-2 text-sm font-medium text-white">
                              {product.certificateUrl ? "Public COA link" : "No public COA"}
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
                          <Badge variant="muted">{getVendorProductSourceTierLabel(productTier)}</Badge>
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

          {certificateProducts.length ? (
            <DetailSection eyebrow="Certificate shelf" title="Products with public COA links">
              <div className="grid gap-4 md:grid-cols-2">
                {certificateProducts.map((product) => {
                  const peptide = data.peptides.find((item) => item.id === product.peptideId);
                  const productLabel = cleanVendorProductName(product.name, vendor.name, peptide?.name);
                  const productTier = getVendorProductSourceTier(
                    product.importMeta?.sourceSite,
                    product.productUrl,
                  );

                  return (
                    <div className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5" key={`coa-${product.id}`}>
                      <div className="space-y-2">
                        <div className="text-lg font-semibold text-white">{productLabel}</div>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="muted">{getVendorProductSourceTierLabel(productTier)}</Badge>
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
                <span>Purity listed</span>
                <span className="text-white">{productsWithPurityCount}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                <span>Exact listings with COA</span>
                <span className="text-white">{vendorCoverage.exactProductsWithCoa}</span>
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

          <DetailSection eyebrow="Public verification view" title="Purity, COA, and listing strength">
            <div className="space-y-4 text-sm text-slate-300">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-emerald-200">
                    Exact products
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-white">{exactProductCount}</div>
                </div>
                <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-cyan-200">
                    Purity listed
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-white">{productsWithPurityCount}</div>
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
                    ? "Some product cards for this vendor still rely on fallback public links and may need stronger verification."
                    : "Some product cards for this vendor still rely on legacy public links rather than the strongest current product pages."}
                </div>
              ) : (
                <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-emerald-100">
                  All current product cards for this vendor are using exact-source links.
                </div>
              )}

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Public transparency snapshot</div>
                <div className="mt-2 text-sm leading-7 text-slate-300">
                  This vendor currently exposes {productsWithPurityCount} purity figures and {certificateCount} public COA links across {vendorProducts.length} mapped products.
                </div>
              </div>

              {legacyProducts.length || fallbackProducts.length ? (
                <div className="space-y-2">
                  <div className="eyebrow">Legacy and fallback product links</div>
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
