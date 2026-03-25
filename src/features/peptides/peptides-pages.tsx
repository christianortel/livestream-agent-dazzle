import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Clock3,
  ExternalLink,
  FlaskConical,
  ShieldCheck,
} from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArticleCard, DocumentCard, PeptideCard, TranscriptCard, VendorLogoTile } from "@/components/cards";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { DetailSection } from "@/components/detail-section";
import { EmptyState } from "@/components/empty-state";
import { FavoritesToggle } from "@/components/favorites-toggle";
import { NoteEditor } from "@/components/note-editor";
import { SourceCitationCard } from "@/components/source-citation-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useVaultData } from "@/hooks/use-vault-data";
import { recordRecentView } from "@/lib/actions";
import {
  getPeptideCoverageSnapshot,
  getPeptidePresentation,
  isChemistryReady,
  isPeptideFullyReady,
  isProtocolReady,
} from "@/lib/catalog";
import {
  cleanDisplayText,
  cleanVendorProductName,
  getVendorProductSourceTier,
  isFallbackVendorProduct,
  isLegacyVendorProduct,
} from "@/lib/utils";
import type { PeptideDoseGuide, PeptideSideEffect } from "@/types/models";

const INITIAL_VISIBLE_PEPTIDES = 24;
const LOAD_MORE_PEPTIDES = 24;

function joinText(values: string[]) {
  return values.filter(Boolean).join(" / ");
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
        [
          item.name,
          ...item.aliases,
          item.summary,
          item.overview,
          item.mechanism,
          ...(item.potentialResearchFields ?? []),
          ...(item.tagIds ?? []),
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase());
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
      return filtered.sort(
        (left, right) => (right.vendorIds?.length ?? 0) - (left.vendorIds?.length ?? 0),
      );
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
  const publicCounts = useMemo(() => {
    const compoundsWithVendorContext = data.peptides.filter((item) =>
      getPeptideCoverageSnapshot(data, item).hasVendorCoverage,
    ).length;
    const compoundsWithDoseGuides = data.peptides.filter((item) =>
      getPeptideCoverageSnapshot(data, item).hasDoseGuides,
    ).length;
    const compoundsWithStudyLinks = data.peptides.filter((item) =>
      data.articles.some((article) => article.relatedPeptideIds.includes(item.id)) ||
      data.documents.some((document) => document.relatedEntityIds.includes(item.id)) ||
      data.transcripts.some((transcript) => transcript.relatedPeptideIds.includes(item.id)),
    ).length;

    return {
      compoundsWithVendorContext,
      compoundsWithDoseGuides,
      compoundsWithStudyLinks,
    };
  }, [data]);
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
            <h1 className="text-4xl font-semibold text-white">Peptides & compounds</h1>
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

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
          <div className="eyebrow">Compounds</div>
          <div className="mt-3 text-2xl font-semibold text-white">{data.peptides.length}</div>
          <div className="mt-1 text-sm text-slate-400">Profiles in the current knowledge base</div>
        </div>
        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
          <div className="eyebrow">Vendor context</div>
          <div className="mt-3 text-2xl font-semibold text-white">
            {publicCounts.compoundsWithVendorContext}/{data.peptides.length}
          </div>
          <div className="mt-1 text-sm text-slate-400">Compounds with mapped vendor coverage</div>
        </div>
        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
          <div className="eyebrow">Dose guidance</div>
          <div className="mt-3 text-2xl font-semibold text-white">
            {publicCounts.compoundsWithDoseGuides}/{data.peptides.length}
          </div>
          <div className="mt-1 text-sm text-slate-400">Compounds with practical dose guides</div>
        </div>
        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
          <div className="eyebrow">Related reading</div>
          <div className="mt-3 text-2xl font-semibold text-white">
            {publicCounts.compoundsWithStudyLinks}/{data.peptides.length}
          </div>
          <div className="mt-1 text-sm text-slate-400">Compounds already tied to research records</div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[0.84fr_2fr]">
        <div className="panel sticky top-24 h-fit space-y-4 p-5">
          <div>
            <div className="eyebrow">Filter compounds</div>
            <div className="mt-2 text-sm leading-7 text-slate-300">
              Narrow by compound name, category, vendor, or favorites. The deeper maintenance and
              audit filters stay out of the public flow now.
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
            Use categories and compare mode when you want a faster public browsing path. Internal
            maintenance filters still work by URL, but they are no longer the default experience.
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
            {audit ? (
              <Badge variant="default">
                special filtered view active
              </Badge>
            ) : null}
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
  const relatedDocuments = data.documents.filter((document) =>
    document.relatedEntityIds.includes(item.id),
  );
  const relatedTranscripts = data.transcripts.filter((transcript) =>
    transcript.relatedPeptideIds.includes(item.id),
  );
  const relatedTopics = data.topics.filter((topic) => item.topicIds.includes(topic.id));
  const relatedPeptides = data.peptides.filter((entry) => item.relatedPeptideIds.includes(entry.id));
  const citations = data.sourceCitations.filter((citation) => citation.entityId === item.id);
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
  const vendors = data.vendors
    .filter(
    (vendor) =>
      item.vendorIds?.includes(vendor.id) ||
      vendorProducts.some((product) => product.vendorId === vendor.id),
    )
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
  const linkedSources = data.sources.filter((source) => item.sourceIds.includes(source.id));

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

  const selectedProduct =
    vendorProducts.find((product) => product.vendorId === selectedVendorId) ?? vendorProducts[0];
  const selectedVendor = vendors.find((vendor) => vendor.id === selectedProduct?.vendorId);
  const selectedProductLabel = selectedProduct
    ? cleanVendorProductName(selectedProduct.name, selectedVendor?.name, item.name)
    : undefined;
  const selectedProductUsesFallbackLink = selectedProduct
    ? isFallbackVendorProduct(selectedProduct.importMeta?.sourceSite, selectedProduct.productUrl)
    : false;
  const selectedProductSourceTier = selectedProduct
    ? getVendorProductSourceTier(selectedProduct.importMeta?.sourceSite, selectedProduct.productUrl)
    : "fallback";
  const exactVendorProductCount = vendorProducts.filter(
    (product) =>
      getVendorProductSourceTier(product.importMeta?.sourceSite, product.productUrl) === "exact",
  ).length;
  const legacyVendorProducts = vendorProducts.filter((product) =>
    isLegacyVendorProduct(product.importMeta?.sourceSite, product.productUrl),
  );
  const fallbackVendorProducts = vendorProducts.filter((product) =>
    isFallbackVendorProduct(product.importMeta?.sourceSite, product.productUrl),
  );
  const selectedGuide =
    item.doseGuides?.find((guide) => guide.id === selectedGuideId) ?? item.doseGuides?.[0];
  const selectedGuideEffects = useMemo(
    () => collectGuideSideEffects(selectedGuide),
    [selectedGuide],
  );
  const primaryDoseOption =
    selectedGuide?.dosageOptions.find((option) => option.isDefault) ?? selectedGuide?.dosageOptions[0];
  const guideMethods = uniqueGuideMethods(item.doseGuides ?? []);
  const fieldOrigins = item.importMeta?.fieldOrigins ?? {};
  const peptipediaEnrichment = item.peptipediaEnrichment;
  const enrichmentDescriptors = Object.entries(peptipediaEnrichment?.descriptors ?? {});
  const enrichmentSequence =
    peptipediaEnrichment?.sequence && peptipediaEnrichment.sequence !== item.sequence
      ? peptipediaEnrichment.sequence
      : peptipediaEnrichment?.sequence;

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Peptides", href: "/peptides" }, { label: item.name }]} />

      <section className="panel space-y-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <div className="eyebrow">Compound profile</div>
            <h1 className="text-4xl font-semibold text-white">{item.name}</h1>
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
              {vendors.length ? <Badge variant="muted">{vendors.length} vendors</Badge> : null}
            </div>
          </div>
          <FavoritesToggle entityId={item.id} entityType="peptide" favorites={data.favorites} />
        </div>
        <p className="max-w-5xl text-base leading-8 text-slate-200">{item.summary}</p>
      </section>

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

          {vendorProducts.length ? (
            <div className="space-y-4" id="product">
              <div className="flex items-center justify-between">
                <h2 className="section-title">Product information</h2>
                <Link to="/assistant">
                  <Button size="sm" variant="secondary">
                    Ask assistant
                  </Button>
                </Link>
              </div>

              <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.03] p-5">
                <div className="mb-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4">
                    <div className="text-[11px] uppercase tracking-[0.18em] text-emerald-200">
                      Exact products
                    </div>
                    <div className="mt-2 text-2xl font-semibold text-white">
                      {exactVendorProductCount}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-4">
                    <div className="text-[11px] uppercase tracking-[0.18em] text-amber-200">
                      Legacy exact
                    </div>
                    <div className="mt-2 text-2xl font-semibold text-white">
                      {legacyVendorProducts.length}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-rose-400/20 bg-rose-400/10 p-4">
                    <div className="text-[11px] uppercase tracking-[0.18em] text-rose-200">
                      Fallback products
                    </div>
                    <div className="mt-2 text-2xl font-semibold text-white">
                      {fallbackVendorProducts.length}
                    </div>
                  </div>
                </div>

                {legacyVendorProducts.length || fallbackVendorProducts.length ? (
                  <div className="mb-5 rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-100">
                    <div className="space-y-3">
                      <div>
                        {fallbackVendorProducts.length
                          ? "Some vendor products for this compound still rely on fallback source links and may need stronger public verification."
                          : "Some vendor products for this compound are still mapped through legacy source links rather than the strongest current public product pages."}
                      </div>
                      <div className="text-xs uppercase tracking-[0.18em] text-amber-200">
                        Verification notes stay internal while public pages focus on the compound and vendor context.
                      </div>
                    </div>
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-3">
                  {vendors.map((vendor) => {
                    const vendorProduct =
                      vendorProducts.find((product) => product.vendorId === vendor.id) ?? null;
                    const usesFallbackLink = vendorProduct
                      ? isFallbackVendorProduct(
                          vendorProduct.importMeta?.sourceSite,
                          vendorProduct.productUrl,
                        )
                      : false;
                    const usesLegacyLink = vendorProduct
                      ? isLegacyVendorProduct(
                          vendorProduct.importMeta?.sourceSite,
                          vendorProduct.productUrl,
                        )
                      : false;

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
                            <div className="mt-2 text-[11px] uppercase tracking-[0.18em] text-slate-500">
                              {usesFallbackLink
                                ? "Fallback product source"
                                : usesLegacyLink
                                  ? "Legacy exact source"
                                  : "Exact product source"}
                            </div>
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
                      className={`space-y-4 rounded-[1.6rem] border p-5 ${
                        selectedProductUsesFallbackLink
                          ? "border-amber-500/20 bg-amber-500/[0.05]"
                          : "border-white/10 bg-slate-950/35"
                      }`}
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
                          <Badge variant="muted">
                            {selectedProductSourceTier === "legacy-exact"
                              ? "Legacy exact source"
                              : selectedProductUsesFallbackLink
                                ? "Fallback source"
                                : "Exact source"}
                          </Badge>
                          {selectedProduct.importMeta?.sourceSite ? (
                            <Badge variant="muted">{selectedProduct.importMeta.sourceSite}</Badge>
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
                        {selectedProduct.certificateUrl ? (
                          <div>
                            <span className="text-slate-500">COA:</span> Public certificate link available
                          </div>
                        ) : null}
                      </div>

                      {selectedProduct.importMeta?.notes ? (
                        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs leading-6 text-amber-100">
                          {selectedProduct.importMeta.notes}
                        </div>
                      ) : null}

                      <div className="flex flex-wrap gap-2">
                        {selectedVendor ? (
                          <Link to={`/vendors/${selectedVendor.slug}`}>
                            <Button size="sm" variant="ghost">
                              View vendor
                            </Button>
                          </Link>
                        ) : null}
                        <a href={selectedProduct.productUrl} rel="noreferrer" target="_blank">
                          <Button size="sm" variant="secondary">
                            Open product
                            <ExternalLink className="ml-2 h-4 w-4" />
                          </Button>
                        </a>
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

                {legacyVendorProducts.length || fallbackVendorProducts.length ? (
                  <div className="mt-5 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="eyebrow">Legacy and fallback vendor links</div>
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                      {[...legacyVendorProducts, ...fallbackVendorProducts].map((product) => {
                        const fallbackVendor = vendors.find((vendor) => vendor.id === product.vendorId);
                        const fallbackLabel = cleanVendorProductName(
                          product.name,
                          fallbackVendor?.name,
                          item.name,
                        );
                        const productTier = getVendorProductSourceTier(
                          product.importMeta?.sourceSite,
                          product.productUrl,
                        );

                        return (
                          <div
                            className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-200"
                            key={`fallback-${product.id}`}
                          >
                            <div className="font-medium text-white">{fallbackLabel}</div>
                            <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                              {fallbackVendor?.name ?? "Vendor"} /{" "}
                              {productTier === "legacy-exact" ? "legacy exact" : "fallback"}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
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
                  <PeptideCard key={entry.id} peptide={entry} />
                ))}
              </div>
            </div>
          ) : null}

          {relatedArticles.length ? (
            <div className="space-y-4">
              <h2 className="section-title">Related articles</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {relatedArticles.map((entry) => (
                  <ArticleCard article={entry} key={entry.id} />
                ))}
              </div>
            </div>
          ) : null}

          {relatedDocuments.length ? (
            <div className="space-y-4">
              <h2 className="section-title">Related documents</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {relatedDocuments.map((entry) => (
                  <DocumentCard document={entry} key={entry.id} />
                ))}
              </div>
            </div>
          ) : null}

          {relatedTranscripts.length ? (
            <div className="space-y-4">
              <h2 className="section-title">Related transcripts</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {relatedTranscripts.map((entry) => (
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

          {(linkedSources.length || vendors.length) ? (
            <DetailSection eyebrow="Sources" title="Source coverage">
              <div className="grid gap-4 md:grid-cols-2">
                {linkedSources.map((source) => (
                  <Link
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/10"
                    key={source.id}
                    to={`/sources/${source.slug}`}
                  >
                    <div className="font-semibold text-white">{source.name}</div>
                    <div className="mt-2 text-slate-300">{source.shortDescription}</div>
                  </Link>
                ))}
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

          {citations.length ? (
            <div className="space-y-4">
              <h2 className="section-title">Source citations</h2>
              <div className="grid gap-4">
                {citations.map((citation) => (
                  <SourceCitationCard citation={citation} key={citation.id} />
                ))}
              </div>
            </div>
          ) : null}

          <NoteEditor entityId={item.id} entityType="peptide" notes={data.notes} />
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

          <DetailSection eyebrow="Navigate" title="Compound sections">
            <div className="space-y-2">
              {[
                ["Overview", "#overview"],
                ["Chemical info", "#chemical-info"],
                ...(peptipediaEnrichment ? [["Sequence metadata", "#sequence-metadata"] as const] : []),
                ["Mechanism", "#mechanism"],
                ["Research", "#research"],
                ["Product", "#product"],
                ["Related", "#related"],
              ].map(([label, href]) => (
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
