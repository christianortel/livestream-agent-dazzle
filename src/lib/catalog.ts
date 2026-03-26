import type {
  Article,
  Category,
  Document,
  Favorite,
  PeptideCompound,
  RecentView,
  SavedVial,
  SearchResult,
  Source,
  SourceCitation,
  SourceMixItem,
  Topic,
  Transcript,
  UserNote,
  Vendor,
  VendorProduct,
  VaultEntityType,
} from "@/types/models";
import {
  getVendorProductSourceTier,
  hasPurityValue,
  isFallbackVendorProduct,
  isLegacyVendorProduct,
} from "@/lib/utils";

const searchIndexCache = new WeakMap<CatalogInput, SearchResult[]>();
const importedPackSummaryCache = new WeakMap<object, ImportedPackSummary[]>();
const packThemeSummaryCache = new WeakMap<object, PackThemeSummary[]>();
const sourceImportSummaryCache = new WeakMap<object, Map<string, SourceImportSummary>>();

export interface CatalogInput {
  categories: Category[];
  topics: Topic[];
  sources: Source[];
  vendors: Vendor[];
  vendorProducts: VendorProduct[];
  peptides: PeptideCompound[];
  articles: Article[];
  documents: Document[];
  transcripts: Transcript[];
  sourceCitations?: SourceCitation[];
  notes: UserNote[];
  favorites: Favorite[];
  recentViews: RecentView[];
  savedVials?: SavedVial[];
}

export interface PeptideCoverageSnapshot {
  hasDoseGuides: boolean;
  hasVendorCoverage: boolean;
  hasExactVendorCoverage: boolean;
  hasDirectExactVendorCoverage: boolean;
  hasLegacyVendorCoverage: boolean;
  hasLegacyOnlyVendorCoverage: boolean;
  hasFallbackOnlyVendorCoverage: boolean;
  hasProductImage: boolean;
  hasStructureImage: boolean;
  hasSideEffects: boolean;
  completenessScore: number;
}

export interface PeptidePresentation {
  primaryProduct?: VendorProduct;
  primaryVendor?: Vendor;
  primaryProductUsesFallbackLink: boolean;
  displayImageUrl?: string;
  displayImageKind: "product" | "structure" | "none";
  administrationLabel?: string;
  categoryName?: string;
  coverage: PeptideCoverageSnapshot;
}

export interface VendorCoverageSummary {
  totalProducts: number;
  exactProducts: number;
  legacyProducts: number;
  fallbackProducts: number;
  productsWithImages: number;
  productsWithCoa: number;
  productsWithPurity: number;
  exactProductsWithCoa: number;
  exactProductsWithPurity: number;
}

export interface QualityReportEntry {
  id: string;
  slug: string;
  name: string;
  legacyProducts: number;
  fallbackProducts: number;
  exactProducts: number;
  products?: Array<{
    id: string;
    name: string;
    productUrl: string;
    sourceSite?: string;
    notes?: string;
  }>;
}

export interface PeptideCompletionSummary {
  total: number;
  chemistryReady: number;
  protocolReady: number;
  vendorReady: number;
  vendorDirectReady: number;
  disclaimerReady: number;
  fullyReady: number;
}

export interface VendorCompletionSummary {
  total: number;
  contactReady: number;
  productReady: number;
  imageReady: number;
  coaReady: number;
  fullyReady: number;
}

export interface BaselineExecutionSummary {
  peptide: PeptideCompletionSummary;
  vendor: VendorCompletionSummary;
}

export interface SourceImportSummary {
  importedRecords: number;
  citationChunks: number;
  packs: Array<{
    id: string;
    label: string;
    count: number;
  }>;
  packTags: string[];
}

export interface ImportedPackSummary {
  id: string;
  label: string;
  tags: string[];
  articleCount: number;
  documentCount: number;
  transcriptCount: number;
  citationCount: number;
  sourceIds: string[];
  sourceLabels: string[];
  updatedAt: string;
}

export interface PackThemeSummary {
  tag: string;
  packCount: number;
  recordCount: number;
  citationCount: number;
}

export interface PackCoverageEntry {
  id: string;
  label: string;
  tags: string[];
  recordCount: number;
  citationCount: number;
}

export interface EntityPackContext {
  packId?: string;
  packLabel?: string;
  packTags: string[];
  href?: string;
}

const protocolNotApplicableSlugs = new Set(["acetic-acid", "bacteriostatic-water"]);

function getVendorAverageRating(vendor?: Vendor) {
  if (!vendor) return 0;
  const values = Object.values(vendor.ratings).filter(
    (value): value is number => typeof value === "number",
  );
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function isChemistryReady(peptide: PeptideCompound) {
  if (peptide.chemicalProfile?.notes) return true;
  return Boolean(
    peptide.chemicalProfile?.iupacName &&
      peptide.chemicalProfile?.chemicalFormula &&
      peptide.chemicalProfile?.molecularMass &&
      peptide.chemicalProfile?.structureImageUrl,
  );
}

export function isProtocolReady(
  peptide: Pick<PeptideCompound, "slug">,
  coverage: PeptideCoverageSnapshot,
) {
  if (protocolNotApplicableSlugs.has(peptide.slug)) return true;
  return coverage.hasDoseGuides && coverage.hasSideEffects;
}

export function isVendorReady(
  peptide: Pick<PeptideCompound, "vendorIds">,
  coverage: Pick<PeptideCoverageSnapshot, "hasVendorCoverage">,
) {
  if (coverage.hasVendorCoverage) return true;
  return !Boolean(peptide.vendorIds?.length);
}

export function isPeptideFullyReady(peptide: PeptideCompound, coverage: PeptideCoverageSnapshot) {
  return (
    Boolean(peptide.summary && peptide.overview && peptide.mechanism) &&
    isChemistryReady(peptide) &&
    isProtocolReady(peptide, coverage) &&
    isVendorReady(peptide, coverage) &&
    Boolean(peptide.medicalDisclaimer)
  );
}

export function getPeptideCoverageSnapshot(
  input: Pick<CatalogInput, "vendorProducts">,
  peptide: PeptideCompound,
): PeptideCoverageSnapshot {
  const peptideProducts = input.vendorProducts.filter((product) => product.peptideId === peptide.id);
  const hasDoseGuides = Boolean(peptide.doseGuides?.length);
  const hasVendorCoverage = Boolean(peptide.vendorIds?.length || peptideProducts.length);
  const hasDirectExactVendorCoverage = peptideProducts.some(
    (product) => getVendorProductSourceTier(product.importMeta?.sourceSite, product.productUrl) === "exact",
  );
  const hasLegacyVendorCoverage = peptideProducts.some(
    (product) => getVendorProductSourceTier(product.importMeta?.sourceSite, product.productUrl) === "legacy-exact",
  );
  const hasExactVendorCoverage = peptideProducts.some((product) => {
    const tier = getVendorProductSourceTier(product.importMeta?.sourceSite, product.productUrl);
    return tier === "exact" || tier === "legacy-exact";
  });
  const hasLegacyOnlyVendorCoverage =
    hasVendorCoverage && hasLegacyVendorCoverage && !hasDirectExactVendorCoverage;
  const hasFallbackOnlyVendorCoverage =
    hasVendorCoverage && !hasExactVendorCoverage;
  const hasProductImage = peptideProducts.some((product) => Boolean(product.imageUrl));
  const hasStructureImage = Boolean(peptide.chemicalProfile?.structureImageUrl);
  const hasSideEffects = Boolean(
    peptide.doseGuides?.some((guide) =>
      guide.dosageOptions.some((option) => option.sideEffects.length > 0),
    ),
  );
  const completenessScore = [
    hasDoseGuides,
    hasVendorCoverage,
    hasProductImage || hasStructureImage,
    hasSideEffects,
  ].filter(Boolean).length;

  return {
    hasDoseGuides,
    hasVendorCoverage,
    hasExactVendorCoverage,
    hasDirectExactVendorCoverage,
    hasLegacyVendorCoverage,
    hasLegacyOnlyVendorCoverage,
    hasFallbackOnlyVendorCoverage,
    hasProductImage,
    hasStructureImage,
    hasSideEffects,
    completenessScore,
  };
}

export function getPeptidePresentation(
  input: Pick<CatalogInput, "categories" | "vendors" | "vendorProducts">,
  peptide: PeptideCompound,
): PeptidePresentation {
  const peptideProducts = input.vendorProducts
    .filter((product) => product.peptideId === peptide.id)
    .sort((left, right) => {
      const leftVendor = input.vendors.find((vendor) => vendor.id === left.vendorId);
      const rightVendor = input.vendors.find((vendor) => vendor.id === right.vendorId);
      const leftScore =
        Number(!isFallbackVendorProduct(left.importMeta?.sourceSite, left.productUrl)) * 20 +
        Number(Boolean(left.imageUrl)) * 10 +
        getVendorAverageRating(leftVendor);
      const rightScore =
        Number(!isFallbackVendorProduct(right.importMeta?.sourceSite, right.productUrl)) * 20 +
        Number(Boolean(right.imageUrl)) * 10 +
        getVendorAverageRating(rightVendor);
      return rightScore - leftScore;
    });
  const primaryProduct = peptideProducts[0];
  const primaryVendor =
    input.vendors.find((vendor) => vendor.id === primaryProduct?.vendorId) ??
    input.vendors.find((vendor) => peptide.vendorIds?.includes(vendor.id));
  const categoryName = input.categories.find((category) => peptide.categoryIds.includes(category.id))?.name;
  const administrationLabel =
    peptide.doseGuides?.find((guide) => guide.recommended)?.administrationMethod.name ??
    peptide.doseGuides?.[0]?.administrationMethod.name;
  const coverage = getPeptideCoverageSnapshot(input, peptide);

  return {
    primaryProduct,
    primaryVendor,
    primaryProductUsesFallbackLink: primaryProduct
      ? isFallbackVendorProduct(primaryProduct.importMeta?.sourceSite, primaryProduct.productUrl)
      : false,
    displayImageUrl: primaryProduct?.imageUrl ?? peptide.chemicalProfile?.structureImageUrl,
    displayImageKind: primaryProduct?.imageUrl
      ? "product"
      : peptide.chemicalProfile?.structureImageUrl
        ? "structure"
        : "none",
    administrationLabel,
    categoryName,
    coverage,
  };
}

export function getSourceMix(input: CatalogInput): SourceMixItem[] {
  return [
    { label: "FAQs", value: input.sources.filter((source) => source.type === "faq").length, color: "bg-cyan-400" },
    { label: "Articles", value: input.articles.length, color: "bg-sky-400" },
    { label: "PDFs", value: input.documents.filter((doc) => doc.mimeType === "application/pdf").length, color: "bg-emerald-400" },
    { label: "Transcripts", value: input.transcripts.length, color: "bg-fuchsia-400" },
    { label: "Notes", value: input.notes.length, color: "bg-amber-400" },
  ];
}

export function getDashboardStats(input: CatalogInput) {
  return [
    { label: "Compounds", value: input.peptides.length, hint: "Structured profiles" },
    { label: "Vendors", value: input.vendors.length, hint: "Mapped suppliers" },
    { label: "Sources", value: input.sources.length, hint: "Registry records" },
    { label: "Products", value: input.vendorProducts.length, hint: "Vendor listings" },
  ];
}

export function getCatalogQualityStats(input: Pick<CatalogInput, "vendorProducts" | "peptides">) {
  const exactProducts = input.vendorProducts.filter(
    (product) => getVendorProductSourceTier(product.importMeta?.sourceSite, product.productUrl) === "exact",
  ).length;
  const legacyProducts = input.vendorProducts.filter((product) =>
    isLegacyVendorProduct(product.importMeta?.sourceSite, product.productUrl),
  ).length;
  const fallbackProducts = input.vendorProducts.length - exactProducts - legacyProducts;
  const exactVendorPeptides = input.peptides.filter((peptide) =>
    input.vendorProducts.some(
      (product) =>
        product.peptideId === peptide.id &&
        getVendorProductSourceTier(product.importMeta?.sourceSite, product.productUrl) !== "fallback",
    ),
  ).length;

  return [
    {
      label: "Exact products",
      value: exactProducts,
      hint: `${exactVendorPeptides} compounds with direct verified vendor coverage`,
    },
    {
      label: "Legacy products",
      value: legacyProducts,
      hint: "Verified legacy-domain product pages still pending staging replacement",
    },
    {
      label: "Fallback products",
      value: fallbackProducts,
      hint: "Lowest-confidence vendor links still pending stronger verification",
    },
  ];
}

export function getPeptideCompletionSummary(
  input: Pick<CatalogInput, "peptides" | "vendorProducts">,
): PeptideCompletionSummary {
  return input.peptides.reduce<PeptideCompletionSummary>(
    (summary, peptide) => {
      const coverage = getPeptideCoverageSnapshot(input, peptide);

      summary.total += 1;
      if (isChemistryReady(peptide)) summary.chemistryReady += 1;
      if (isProtocolReady(peptide, coverage)) summary.protocolReady += 1;
      if (isVendorReady(peptide, coverage)) summary.vendorReady += 1;
      if (coverage.hasDirectExactVendorCoverage) summary.vendorDirectReady += 1;
      if (peptide.medicalDisclaimer) summary.disclaimerReady += 1;
      if (isPeptideFullyReady(peptide, coverage)) summary.fullyReady += 1;

      return summary;
    },
    {
      total: 0,
      chemistryReady: 0,
      protocolReady: 0,
      vendorReady: 0,
      vendorDirectReady: 0,
      disclaimerReady: 0,
      fullyReady: 0,
    },
  );
}

export function getVendorCompletionSummary(
  input: Pick<CatalogInput, "vendors" | "vendorProducts">,
): VendorCompletionSummary {
  return input.vendors.reduce<VendorCompletionSummary>(
    (summary, vendor) => {
      const vendorProducts = input.vendorProducts.filter((product) => product.vendorId === vendor.id);
      const hasProducts = vendorProducts.length > 0;
      const hasImages = vendorProducts.some((product) => Boolean(product.imageUrl));
      const hasCoa = vendorProducts.some((product) => Boolean(product.certificateUrl));
      const hasFallback = vendorProducts.some((product) =>
        isFallbackVendorProduct(product.importMeta?.sourceSite, product.productUrl),
      );

      summary.total += 1;
      if (vendor.contact.length > 0) summary.contactReady += 1;
      if (hasProducts) summary.productReady += 1;
      if (hasImages) summary.imageReady += 1;
      if (hasCoa) summary.coaReady += 1;
      if (vendor.contact.length > 0 && hasProducts && hasImages && hasCoa && !hasFallback) {
        summary.fullyReady += 1;
      }

      return summary;
    },
    {
      total: 0,
      contactReady: 0,
      productReady: 0,
      imageReady: 0,
      coaReady: 0,
      fullyReady: 0,
    },
  );
}

export function getBaselineExecutionSummary(
  input: Pick<CatalogInput, "peptides" | "vendors" | "vendorProducts">,
): BaselineExecutionSummary {
  return {
    peptide: getPeptideCompletionSummary(input),
    vendor: getVendorCompletionSummary(input),
  };
}

export function getVendorCoverageSummary(
  input: Pick<CatalogInput, "vendorProducts">,
  vendor: Vendor,
): VendorCoverageSummary {
  const vendorProducts = input.vendorProducts.filter((product) => product.vendorId === vendor.id);
  const exactProducts = vendorProducts.filter(
    (product) => getVendorProductSourceTier(product.importMeta?.sourceSite, product.productUrl) === "exact",
  ).length;
  const legacyProducts = vendorProducts.filter((product) =>
    isLegacyVendorProduct(product.importMeta?.sourceSite, product.productUrl),
  ).length;

  return {
    totalProducts: vendorProducts.length,
    exactProducts,
    legacyProducts,
    fallbackProducts: vendorProducts.length - exactProducts - legacyProducts,
    productsWithImages: vendorProducts.filter((product) => Boolean(product.imageUrl)).length,
    productsWithCoa: vendorProducts.filter((product) => Boolean(product.certificateUrl)).length,
    productsWithPurity: vendorProducts.filter((product) => hasPurityValue(product.purity)).length,
    exactProductsWithCoa: vendorProducts.filter(
      (product) =>
        getVendorProductSourceTier(product.importMeta?.sourceSite, product.productUrl) === "exact" &&
        Boolean(product.certificateUrl),
    ).length,
    exactProductsWithPurity: vendorProducts.filter(
      (product) =>
        getVendorProductSourceTier(product.importMeta?.sourceSite, product.productUrl) === "exact" &&
        hasPurityValue(product.purity),
    ).length,
  };
}

export function getFallbackCoverageWatchlist(
  input: Pick<CatalogInput, "peptides" | "vendorProducts">,
  limit = 6,
) {
  return [...input.peptides]
    .map((peptide) => ({
      peptide,
      coverage: getPeptideCoverageSnapshot(input, peptide),
      vendorProductCount: input.vendorProducts.filter((product) => product.peptideId === peptide.id).length,
    }))
    .filter(
      (entry) => entry.coverage.hasFallbackOnlyVendorCoverage && entry.coverage.hasVendorCoverage,
    )
    .sort((left, right) => {
      if (left.vendorProductCount !== right.vendorProductCount) {
        return right.vendorProductCount - left.vendorProductCount;
      }
      return left.peptide.name.localeCompare(right.peptide.name);
    })
    .slice(0, limit);
}

export function getQualityReport(input: Pick<CatalogInput, "peptides" | "vendors" | "vendorProducts">) {
  const peptideEntries: QualityReportEntry[] = input.peptides
    .map((peptide) => {
      const products = input.vendorProducts.filter((product) => product.peptideId === peptide.id);
      const legacyProducts = products.filter((product) =>
        isLegacyVendorProduct(product.importMeta?.sourceSite, product.productUrl),
      );
      const fallbackProducts = products.filter((product) =>
        isFallbackVendorProduct(product.importMeta?.sourceSite, product.productUrl),
      );
      const exactProducts = products.length - legacyProducts.length - fallbackProducts.length;
      const unresolvedProducts = [...legacyProducts, ...fallbackProducts];

      return {
        id: peptide.id,
        slug: peptide.slug,
        name: peptide.name,
        legacyProducts: legacyProducts.length,
        fallbackProducts: fallbackProducts.length,
        exactProducts,
        products: unresolvedProducts.map((product) => ({
          id: product.id,
          name: product.name,
          productUrl: product.productUrl,
          sourceSite: product.importMeta?.sourceSite,
          notes: product.importMeta?.notes,
        })),
      };
    })
    .filter((entry) => entry.fallbackProducts > 0 || entry.legacyProducts > 0)
    .sort(
      (left, right) =>
        right.fallbackProducts - left.fallbackProducts ||
        right.legacyProducts - left.legacyProducts ||
        left.name.localeCompare(right.name),
    );

  const vendorEntries: QualityReportEntry[] = input.vendors
    .map((vendor) => {
      const products = input.vendorProducts.filter((product) => product.vendorId === vendor.id);
      const legacyProducts = products.filter((product) =>
        isLegacyVendorProduct(product.importMeta?.sourceSite, product.productUrl),
      );
      const fallbackProducts = products.filter((product) =>
        isFallbackVendorProduct(product.importMeta?.sourceSite, product.productUrl),
      );
      const exactProducts = products.length - legacyProducts.length - fallbackProducts.length;
      const unresolvedProducts = [...legacyProducts, ...fallbackProducts];

      return {
        id: vendor.id,
        slug: vendor.slug,
        name: vendor.name,
        legacyProducts: legacyProducts.length,
        fallbackProducts: fallbackProducts.length,
        exactProducts,
        products: unresolvedProducts.map((product) => ({
          id: product.id,
          name: product.name,
          productUrl: product.productUrl,
          sourceSite: product.importMeta?.sourceSite,
          notes: product.importMeta?.notes,
        })),
      };
    })
    .filter((entry) => entry.fallbackProducts > 0 || entry.legacyProducts > 0)
    .sort(
      (left, right) =>
        right.fallbackProducts - left.fallbackProducts ||
        right.legacyProducts - left.legacyProducts ||
        left.name.localeCompare(right.name),
    );

  return {
    generatedAt: new Date().toISOString(),
    counts: {
      totalProducts: input.vendorProducts.length,
      legacyProducts: vendorEntries.reduce((sum, entry) => sum + entry.legacyProducts, 0),
      fallbackProducts: vendorEntries.reduce((sum, entry) => sum + entry.fallbackProducts, 0),
      exactProducts:
        input.vendorProducts.length -
        vendorEntries.reduce((sum, entry) => sum + entry.legacyProducts, 0) -
        vendorEntries.reduce((sum, entry) => sum + entry.fallbackProducts, 0),
      peptidesWithFallbackProducts: peptideEntries.length,
      vendorsWithFallbackProducts: vendorEntries.length,
    },
    peptides: peptideEntries,
    vendors: vendorEntries,
  };
}

export function entityHref(type: VaultEntityType, slugOrId: string) {
  const mapping: Record<VaultEntityType, string> = {
    peptide: `/peptides/${slugOrId}`,
    vendor: `/vendors/${slugOrId}`,
    category: `/categories/${slugOrId}`,
    topic: `/topics/${slugOrId}`,
    source: `/internal/sources/${slugOrId}`,
    article: `/articles/${slugOrId}`,
    document: `/documents/${slugOrId}`,
    transcript: `/transcripts/${slugOrId}`,
    note: `/internal/notes`,
  };

  return mapping[type];
}

export function getEntityPackContext(
  input: Pick<CatalogInput, "articles" | "documents" | "transcripts">,
  entityType: VaultEntityType,
  entityId: string,
): EntityPackContext {
  if (entityType === "article") {
    const item = input.articles.find((entry) => entry.id === entityId);
    return {
      packId: item?.importMeta?.packId,
      packLabel: item?.importMeta?.packLabel,
      packTags: item?.importMeta?.packTags ?? [],
      href: item ? entityHref("article", item.slug) : undefined,
    };
  }
  if (entityType === "document") {
    const item = input.documents.find((entry) => entry.id === entityId);
    return {
      packId: item?.importMeta?.packId,
      packLabel: item?.importMeta?.packLabel,
      packTags: item?.importMeta?.packTags ?? [],
      href: item ? entityHref("document", item.slug) : undefined,
    };
  }
  if (entityType === "transcript") {
    const item = input.transcripts.find((entry) => entry.id === entityId);
    return {
      packId: item?.importMeta?.packId,
      packLabel: item?.importMeta?.packLabel,
      packTags: item?.importMeta?.packTags ?? [],
      href: item ? entityHref("transcript", item.slug) : undefined,
    };
  }

  return { packTags: [] };
}

export function getEntityHrefById(
  input: Pick<CatalogInput, "peptides" | "vendors" | "categories" | "topics" | "sources" | "articles" | "documents" | "transcripts">,
  entityType: VaultEntityType,
  entityId: string,
) {
  if (entityType === "peptide") {
    const item = input.peptides.find((entry) => entry.id === entityId);
    return item ? entityHref("peptide", item.slug) : undefined;
  }
  if (entityType === "vendor") {
    const item = input.vendors.find((entry) => entry.id === entityId);
    return item ? entityHref("vendor", item.slug) : undefined;
  }
  if (entityType === "category") {
    const item = input.categories.find((entry) => entry.id === entityId);
    return item ? entityHref("category", item.slug) : undefined;
  }
  if (entityType === "topic") {
    const item = input.topics.find((entry) => entry.id === entityId);
    return item ? entityHref("topic", item.slug) : undefined;
  }
  if (entityType === "source") {
    const item = input.sources.find((entry) => entry.id === entityId);
    return item ? entityHref("source", item.slug) : undefined;
  }
  if (entityType === "article") {
    const item = input.articles.find((entry) => entry.id === entityId);
    return item ? entityHref("article", item.slug) : undefined;
  }
  if (entityType === "document") {
    const item = input.documents.find((entry) => entry.id === entityId);
    return item ? entityHref("document", item.slug) : undefined;
  }
  if (entityType === "transcript") {
    const item = input.transcripts.find((entry) => entry.id === entityId);
    return item ? entityHref("transcript", item.slug) : undefined;
  }

  return entityHref("note", entityId);
}

export function buildSearchIndex(input: CatalogInput): SearchResult[] {
  const cached = searchIndexCache.get(input);
  if (cached) return cached;

  const noteResults = input.notes.map((note) => ({
    id: note.id,
    entityType: "note" as const,
    title: note.title,
    subtitle: note.entityType,
    href: "/internal/notes",
    matchText: note.body,
    tags: note.tags,
    score: 0,
  }));

  const results = [
    ...input.peptides.map((peptide) => ({
      id: peptide.id,
      entityType: "peptide" as const,
      title: peptide.name,
      subtitle: peptide.aliases.join(", "),
      href: entityHref("peptide", peptide.slug),
      matchText: `${peptide.summary} ${peptide.overview} ${peptide.mechanism}`,
      tags: peptide.tagIds,
      score: 0,
    })),
    ...input.vendors.map((vendor) => ({
      id: vendor.id,
      entityType: "vendor" as const,
      title: vendor.name,
      subtitle: "Vendor",
      href: entityHref("vendor", vendor.slug),
      matchText: `${vendor.description} ${vendor.categories.join(" ")} ${vendor.couponCodes.join(" ")}`,
      tags: vendor.categories,
      score: 0,
    })),
    ...input.categories.map((category) => ({
      id: category.id,
      entityType: "category" as const,
      title: category.name,
      subtitle: "Category",
      href: entityHref("category", category.slug),
      matchText: category.description,
      tags: [],
      score: 0,
    })),
    ...input.topics.map((topic) => ({
      id: topic.id,
      entityType: "topic" as const,
      title: topic.name,
      subtitle: "Topic",
      href: entityHref("topic", topic.slug),
      matchText: topic.description,
      tags: topic.tags,
      score: 0,
    })),
    ...input.sources.map((source) => {
      const sourceImportSummary = getSourceImportSummary(input, source.id);
      return {
        id: source.id,
        entityType: "source" as const,
        title: source.name,
        subtitle: source.type,
        href: entityHref("source", source.slug),
        matchText: `${source.description} ${source.notes} ${sourceImportSummary.packTags.join(" ")} ${sourceImportSummary.packs.map((item) => item.label).join(" ")}`,
        tags: [...source.tags, ...sourceImportSummary.packTags],
        packTags: sourceImportSummary.packTags,
        score: 0,
      };
    }),
    ...input.articles.map((article) => ({
      id: article.id,
      entityType: "article" as const,
      title: article.title,
      subtitle: article.sourceSite,
      href: entityHref("article", article.slug),
      matchText: `${article.summary} ${article.excerpt} ${article.bodyText} ${article.importMeta?.packLabel ?? ""} ${(article.importMeta?.packTags ?? []).join(" ")}`,
      tags: [...article.tags, ...(article.importMeta?.packTags ?? [])],
      packLabel: article.importMeta?.packLabel,
      packTags: article.importMeta?.packTags ?? [],
      score: 0,
    })),
    ...input.documents.map((document) => ({
      id: document.id,
      entityType: "document" as const,
      title: document.title,
      subtitle: document.fileName,
      href: entityHref("document", document.slug),
      matchText: `${document.summary} ${document.extractedText} ${document.importMeta?.packLabel ?? ""} ${(document.importMeta?.packTags ?? []).join(" ")}`,
      tags: [...document.tags, ...(document.importMeta?.packTags ?? [])],
      packLabel: document.importMeta?.packLabel,
      packTags: document.importMeta?.packTags ?? [],
      score: 0,
    })),
    ...input.transcripts.map((transcript) => ({
      id: transcript.id,
      entityType: "transcript" as const,
      title: transcript.title,
      subtitle: transcript.channelName,
      href: entityHref("transcript", transcript.slug),
      matchText: `${transcript.summary} ${transcript.transcriptText} ${transcript.importMeta?.packLabel ?? ""} ${(transcript.importMeta?.packTags ?? []).join(" ")}`,
      tags: [...transcript.tags, ...(transcript.importMeta?.packTags ?? [])],
      packLabel: transcript.importMeta?.packLabel,
      packTags: transcript.importMeta?.packTags ?? [],
      score: 0,
    })),
    ...noteResults,
  ];

  searchIndexCache.set(input, results);
  return results;
}

export function getFeaturedCollections(input: CatalogInput) {
  const featuredPeptides = input.peptides
    .map((item) => ({ item, preview: getPeptidePresentation(input, item) }))
    .sort((left, right) => {
      const exactCoverageDelta =
        Number(right.preview.coverage.hasExactVendorCoverage) -
        Number(left.preview.coverage.hasExactVendorCoverage);
      if (exactCoverageDelta !== 0) return exactCoverageDelta;
      const productImageDelta =
        Number(right.preview.coverage.hasProductImage) - Number(left.preview.coverage.hasProductImage);
      if (productImageDelta !== 0) return productImageDelta;
      const featuredDelta = Number(right.item.featured) - Number(left.item.featured);
      if (featuredDelta !== 0) return featuredDelta;
      const coverageDelta = right.preview.coverage.completenessScore - left.preview.coverage.completenessScore;
      if (coverageDelta !== 0) return coverageDelta;
      return (right.item.vendorIds?.length ?? 0) - (left.item.vendorIds?.length ?? 0);
    })
    .slice(0, 6)
    .map((entry) => entry.item);

  return {
    peptides: featuredPeptides,
    vendors: input.vendors
      .filter((item) => item.featured)
      .sort((left, right) => {
        const leftSummary = getVendorCoverageSummary(input, left);
        const rightSummary = getVendorCoverageSummary(input, right);
        if (leftSummary.exactProducts !== rightSummary.exactProducts) {
          return rightSummary.exactProducts - leftSummary.exactProducts;
        }
        if (leftSummary.fallbackProducts !== rightSummary.fallbackProducts) {
          return leftSummary.fallbackProducts - rightSummary.fallbackProducts;
        }
        return right.peptideCount - left.peptideCount;
      })
      .slice(0, 6),
    topics: input.topics.filter((item) => item.featured).slice(0, 6),
    sources: input.sources.filter((item) => item.featured).slice(0, 6),
    articles: input.articles.slice(0, 4),
    documents: input.documents.slice(0, 4),
    transcripts: input.transcripts.slice(0, 4),
    favorites: input.favorites.slice(0, 6),
    recentViews: input.recentViews.slice(0, 6),
  };
}

export function getLinkedContentCounts(input: CatalogInput, sourceId: string) {
  return {
    articles: input.articles.filter((item) => item.sourceId === sourceId).length,
    documents: input.documents.filter((item) => item.sourceId === sourceId).length,
    transcripts: input.transcripts.filter((item) => item.sourceId === sourceId).length,
    compounds: input.peptides.filter((item) => item.sourceIds.includes(sourceId)).length,
  };
}

export function getSourceImportSummary(
  input: Pick<CatalogInput, "articles" | "documents" | "transcripts" | "sourceCitations">,
  sourceId: string,
): SourceImportSummary {
  const cachedBySource = sourceImportSummaryCache.get(input);
  const cached = cachedBySource?.get(sourceId);
  if (cached) return cached;

  const sourceCitations = input.sourceCitations ?? [];
  const importedRecords = [
    ...input.articles.filter((entry) => entry.sourceId === sourceId && entry.importMeta),
    ...input.documents.filter((entry) => entry.sourceId === sourceId && entry.importMeta),
    ...input.transcripts.filter((entry) => entry.sourceId === sourceId && entry.importMeta),
  ];
  const packMap = new Map<string, { id: string; label: string; count: number }>();
  const packTags = new Set<string>();

  for (const entry of importedRecords) {
    const packId = entry.importMeta?.packId;
    const packLabel = entry.importMeta?.packLabel;
    if (packId && packLabel) {
      const current = packMap.get(packId);
      packMap.set(packId, {
        id: packId,
        label: packLabel,
        count: (current?.count ?? 0) + 1,
      });
    }
    for (const tag of entry.importMeta?.packTags ?? []) packTags.add(tag);
  }

  const summary = {
    importedRecords: importedRecords.length,
    citationChunks: sourceCitations.filter((citation) => citation.sourceId === sourceId).length,
    packs: [...packMap.values()].sort(
      (left, right) => right.count - left.count || left.label.localeCompare(right.label),
    ),
    packTags: [...packTags].sort((left, right) => left.localeCompare(right)),
  };

  const nextCache = cachedBySource ?? new Map<string, SourceImportSummary>();
  nextCache.set(sourceId, summary);
  if (!cachedBySource) sourceImportSummaryCache.set(input, nextCache);

  return summary;
}

export function getImportedPackSummaries(
  input: Pick<CatalogInput, "articles" | "documents" | "transcripts" | "sourceCitations" | "sources">,
) {
  const cached = importedPackSummaryCache.get(input);
  if (cached) return cached;

  const sourceCitations = input.sourceCitations ?? [];
  const packMap = new Map<
    string,
    ImportedPackSummary & { entityIds: Set<string>; sourceIdSet: Set<string>; sourceLabelSet: Set<string> }
  >();

  const addRecord = (
    type: "article" | "document" | "transcript",
    record: Article | Document | Transcript,
  ) => {
    const packId = record.importMeta?.packId;
    const packLabel = record.importMeta?.packLabel;
    if (!packId || !packLabel) return;

    const current =
      packMap.get(packId) ??
      {
        id: packId,
        label: packLabel,
        tags: [],
        articleCount: 0,
        documentCount: 0,
        transcriptCount: 0,
        citationCount: 0,
        sourceIds: [],
        sourceLabels: [],
        updatedAt: record.updatedAt,
        entityIds: new Set<string>(),
        sourceIdSet: new Set<string>(),
        sourceLabelSet: new Set<string>(),
      };

    current.label = packLabel;
    current.updatedAt = current.updatedAt > record.updatedAt ? current.updatedAt : record.updatedAt;
    current.tags = [...new Set([...current.tags, ...(record.importMeta?.packTags ?? [])])].sort((left, right) =>
      left.localeCompare(right),
    );
    if (type === "article") current.articleCount += 1;
    if (type === "document") current.documentCount += 1;
    if (type === "transcript") current.transcriptCount += 1;
    current.entityIds.add(record.id);
    if (record.sourceId) {
      current.sourceIdSet.add(record.sourceId);
      const sourceLabel = input.sources.find((item) => item.id === record.sourceId)?.name;
      if (sourceLabel) current.sourceLabelSet.add(sourceLabel);
    }
    packMap.set(packId, current);
  };

  input.articles.forEach((record) => addRecord("article", record));
  input.documents.forEach((record) => addRecord("document", record));
  input.transcripts.forEach((record) => addRecord("transcript", record));

  for (const pack of packMap.values()) {
    pack.citationCount = sourceCitations.filter((citation) => pack.entityIds.has(citation.entityId)).length;
    pack.sourceIds = [...pack.sourceIdSet.values()].sort((left, right) => left.localeCompare(right));
    pack.sourceLabels = [...pack.sourceLabelSet.values()].sort((left, right) => left.localeCompare(right));
  }

  const summaries = [...packMap.values()]
    .map(({ entityIds: _entityIds, sourceIdSet: _sourceIdSet, sourceLabelSet: _sourceLabelSet, ...pack }) => pack)
    .sort((left, right) => {
      const rightRecords = right.articleCount + right.documentCount + right.transcriptCount;
      const leftRecords = left.articleCount + left.documentCount + left.transcriptCount;
      if (rightRecords !== leftRecords) return rightRecords - leftRecords;
      if (right.citationCount !== left.citationCount) return right.citationCount - left.citationCount;
      return right.updatedAt.localeCompare(left.updatedAt);
    });

  importedPackSummaryCache.set(input, summaries);
  return summaries;
}

export function getPackThemeSummary(
  input: Pick<CatalogInput, "articles" | "documents" | "transcripts" | "sourceCitations" | "sources">,
) {
  const cached = packThemeSummaryCache.get(input);
  if (cached) return cached;

  const packs = getImportedPackSummaries(input);
  const themeMap = new Map<string, PackThemeSummary>();

  for (const pack of packs) {
    const recordCount = pack.articleCount + pack.documentCount + pack.transcriptCount;
    for (const tag of pack.tags) {
      const current =
        themeMap.get(tag) ?? {
          tag,
          packCount: 0,
          recordCount: 0,
          citationCount: 0,
        };
      current.packCount += 1;
      current.recordCount += recordCount;
      current.citationCount += pack.citationCount;
      themeMap.set(tag, current);
    }
  }

  const summaries = [...themeMap.values()].sort((left, right) => {
    if (right.recordCount !== left.recordCount) return right.recordCount - left.recordCount;
    if (right.citationCount !== left.citationCount) return right.citationCount - left.citationCount;
    return left.tag.localeCompare(right.tag);
  });

  packThemeSummaryCache.set(input, summaries);
  return summaries;
}

export function getPackCoverageForRecords(
  input: Pick<CatalogInput, "sourceCitations">,
  records: Array<Article | Document | Transcript>,
) {
  const sourceCitations = input.sourceCitations ?? [];
  const packMap = new Map<string, PackCoverageEntry & { entityIds: Set<string> }>();

  for (const record of records) {
    const packId = record.importMeta?.packId;
    const packLabel = record.importMeta?.packLabel;
    if (!packId || !packLabel) continue;

    const current =
      packMap.get(packId) ??
      {
        id: packId,
        label: packLabel,
        tags: [],
        recordCount: 0,
        citationCount: 0,
        entityIds: new Set<string>(),
      };

    current.tags = [...new Set([...current.tags, ...(record.importMeta?.packTags ?? [])])].sort((left, right) =>
      left.localeCompare(right),
    );
    current.recordCount += 1;
    current.entityIds.add(record.id);
    packMap.set(packId, current);
  }

  return [...packMap.values()]
    .map((entry) => ({
      id: entry.id,
      label: entry.label,
      tags: entry.tags,
      recordCount: entry.recordCount,
      citationCount: sourceCitations.filter((citation) => entry.entityIds.has(citation.entityId)).length,
    }))
    .sort((left, right) => {
      if (right.recordCount !== left.recordCount) return right.recordCount - left.recordCount;
      if (right.citationCount !== left.citationCount) return right.citationCount - left.citationCount;
      return left.label.localeCompare(right.label);
    });
}
