import type {
  Article,
  Category,
  CreatorEvidenceAudit,
  Document,
  EvidenceAuditReport,
  EvidenceAuditStatus,
  EvidenceMinimumStandard,
  Favorite,
  CompoundEvidenceAudit,
  PeptideCompound,
  RecentView,
  SavedVial,
  SearchResult,
  Source,
  SourceCitation,
  SourceMixItem,
  TopicEvidenceAudit,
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
import { getTopicDestinationPath } from "@/lib/topic-routes";

const searchIndexCache = new WeakMap<CatalogInput, SearchResult[]>();
const importedPackSummaryCache = new WeakMap<object, ImportedPackSummary[]>();
const packThemeSummaryCache = new WeakMap<object, PackThemeSummary[]>();
const sourceImportSummaryCache = new WeakMap<object, Map<string, SourceImportSummary>>();
const evidenceAuditReportCache = new WeakMap<object, EvidenceAuditReport>();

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
  hasDirectVendorProducts: boolean;
  hasInheritedVendorContext: boolean;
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
  primaryContextVendor?: Vendor;
  primaryProductUsesFallbackLink: boolean;
  displayImageUrl?: string;
  displayImageKind: "product" | "structure" | "none";
  administrationLabel?: string;
  categoryName?: string;
  vendorContextCount: number;
  coverage: PeptideCoverageSnapshot;
}

export type PeptideVendorContextMode =
  | "direct-product"
  | "inherited-context"
  | "missing"
  | "not-applicable";

export type VendorDetailAccessMode =
  | "public-detail"
  | "public-listing-only"
  | "register-gated"
  | "provider-only";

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

export interface VendorFreshnessSummary {
  anchor?: string;
  daysOld: number;
  status: "recent" | "aging" | "stale" | "unknown";
  label: "Recently refreshed" | "Aging coverage" | "Refresh recommended" | "Capture unknown";
}

export interface VendorFreshnessRollup {
  tracked: number;
  recent: number;
  aging: number;
  stale: number;
}

export function getTopicLinkedPeptides(data: CatalogInput, topic: Topic) {
  const linkedIds = new Set(topic.relatedPeptideIds);
  for (const peptide of data.peptides) {
    if (peptide.topicIds.includes(topic.id)) linkedIds.add(peptide.id);
  }
  return data.peptides.filter((peptide) => linkedIds.has(peptide.id));
}

export function isPublicPeptideEntity(
  peptide: Pick<PeptideCompound, "importMeta">,
) {
  return peptide.importMeta?.attributes?.publicVisibility !== "vendor-shelf-only";
}

function isEvidenceAuditCompoundEntity(
  peptide: Pick<PeptideCompound, "importMeta">,
) {
  return isPublicPeptideEntity(peptide);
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

export interface SourceFreshnessSummary {
  linkedRecords: number;
  importedRecords: number;
  latestUpdatedAt?: string;
  latestImportedAt?: string;
}

export interface CreatorRefreshCadenceSummary {
  cadenceDays: number;
  lastAnchor?: string;
  nextReviewAt?: string;
  daysUntilDue: number;
  dueStatus: "overdue" | "due-soon" | "healthy" | "unscheduled";
  queueScore: number;
}

export interface CreatorRefreshCadenceRollup {
  tracked: number;
  overdue: number;
  dueSoon: number;
  healthy: number;
  thinImportDepth: number;
}

export interface CreatorRefreshPriorityPreviewEntry {
  sourceId: string;
  sourceName: string;
  reason: "Refresh overdue" | "Refresh due soon" | "Thin import depth" | "Healthy cadence";
  nextReviewAt?: string;
  linkedRecords: number;
  importedRecords: number;
}

export interface CreatorRefreshActionSummary {
  label:
    | "Run transcript seed pass"
    | "Run direct-target transcript follow-up"
    | "Run site/archive import pass"
    | "Run mixed clinic follow-up"
    | "Run maintenance refresh sweep"
    | "Hold current lane";
  detail: string;
  urgency: "high" | "medium" | "low";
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

export interface TrendingPeptideFeed {
  mode: "activity" | "fallback";
  items: PeptideCompound[];
  activePeptideCount: number;
  recentViewCount: number;
}

export interface TrendingPeptideDiagnosticEntry {
  peptide: PeptideCompound;
  score: number;
  count: number;
  drivers: Array<{
    entityType: VaultEntityType;
    title: string;
    viewedAt: string;
  }>;
}

export interface TrendingPeptideReadinessSummary {
  mode: "activity" | "fallback";
  activePeptideCount: number;
  recentViewCount: number;
  activePeptideTarget: number;
  recentViewTarget: number;
  activePeptideGap: number;
  recentViewGap: number;
  readinessState: "activity-ready" | "near-ready" | "fallback-heavy";
  recommendedAction:
    | "Keep collecting mixed browsing signals"
    | "Add more compound/detail touches"
    | "Add more related-page touches"
    | "No extra readiness work needed";
}

const COMPOUND_EVIDENCE_MINIMUMS: EvidenceMinimumStandard = {
  pubmedCount: 1,
  articleCount: 2,
  transcriptCount: 1,
  creatorSourceCount: 1,
  totalReadingCount: 4,
};

const BLOODWORK_RELEVANCE_SLUGS = new Set([
  "bloodwork-interpretation",
  "estrogen-management",
  "insulin-sensitivity",
  "thyroid",
  "endocrine-axis-recovery",
  "fertility-support",
  "ped-risk-protocols-harm-reduction",
]);
const ENDOCRINE_RELEVANCE_SLUGS = new Set([
  "endocrine-axis-recovery",
  "estrogen-management",
  "sexual-health-libido",
  "fertility-support",
  "thyroid",
]);
const FERTILITY_RELEVANCE_SLUGS = new Set([
  "fertility-support",
  "endocrine-axis-recovery",
  "sexual-health-libido",
  "estrogen-management",
]);
const TRAINING_RELEVANCE_SLUGS = new Set([
  "training",
  "anabolic-signaling-myostatin-igf",
  "gh-axis-secretagogues",
  "metabolic-control-and-appetite",
  "diet-phase-and-cutting",
]);
const RECOVERY_RELEVANCE_SLUGS = new Set([
  "recovery",
  "gut-inflammation-gi-repair",
  "immune-support-and-resilience",
  "sleep-stress-recovery-rhythm",
  "gh-axis-secretagogues",
]);
const COGNITION_RELEVANCE_SLUGS = new Set([
  "cognition-focus-memory",
  "nootropics",
  "sleep-stress-recovery-rhythm",
]);
const EVIDENCE_CONFIDENCE_PATTERNS = [
  /\bresearch\b/i,
  /\bevidence\b/i,
  /\blimited\b/i,
  /\bexperimental\b/i,
  /\bcontext\b/i,
  /\buncertain\b/i,
  /\bnot established\b/i,
  /\bhuman\b/i,
  /\banimal\b/i,
  /\bpractical\b/i,
];
const OPTIONAL_VENDOR_CONTEXT_SLUGS = new Set([
  "9-me-bc",
  "adipotide",
  "amino-tadalafil",
  "astressin-b",
  "chelohart",
  "canaglifozin",
  "cortexin",
  "dada",
  "dapoxetine",
  "endoluten",
  "empagliflozin",
  "glandokort",
  "fasudil",
  "fladrafinil",
  "gotratix",
  "idubilast",
  "itpp",
  "metformin",
  "nephrilin",
  "noopept",
  "phenibut-faa",
  "pielotax",
  "piracetam",
  "prostatilen",
  "retinalamin",
  "riociguat",
  "sigumir",
  "stamakort",
  "svetinorm",
  "taxorest",
  "testoluten",
  "thyreogen",
  "ventfort",
  "vesselget",
  "visoluten",
  "vosoritide",
  "zinc-thymulin",
  "zhenoluten",
]);

export function requiresVendorContextForPeptideSlug(slug: string) {
  return !OPTIONAL_VENDOR_CONTEXT_SLUGS.has(slug);
}

export function getPeptideVendorContextMode(
  peptide: Pick<PeptideCompound, "slug">,
  coverage: Pick<PeptideCoverageSnapshot, "hasVendorCoverage" | "hasDirectVendorProducts">,
): PeptideVendorContextMode {
  if (coverage.hasDirectVendorProducts) return "direct-product";
  if (coverage.hasVendorCoverage) return "inherited-context";
  return requiresVendorContextForPeptideSlug(peptide.slug) ? "missing" : "not-applicable";
}

export function getPeptideVendorContextLabel(mode: PeptideVendorContextMode) {
  if (mode === "direct-product") return "Vendor listed";
  if (mode === "inherited-context") return "Vendor context";
  if (mode === "not-applicable") return "No public shelf";
  return "No vendor";
}

export function getVendorDetailAccessMode(
  vendor: Pick<Vendor, "slug" | "importMeta">,
): VendorDetailAccessMode {
  const gate = vendor.importMeta?.attributes?.detailShellGate;
  const detailSurface = vendor.importMeta?.attributes?.detailSurface;
  if (detailSurface === "listing-only") return "public-listing-only";
  if (gate === "register") return "register-gated";
  if (gate === "provider-access" || vendor.slug === "activepharm") return "provider-only";
  return "public-detail";
}

export function getVendorDetailAccessLabel(
  vendor: Pick<Vendor, "slug" | "importMeta">,
) {
  const mode = getVendorDetailAccessMode(vendor);
  if (mode === "public-listing-only") return "Public treatment listing";
  if (mode === "register-gated") return "Register-gated detail shell";
  if (mode === "provider-only") return "Provider-only detail shell";
  return "Public detail pages";
}

export function getVendorDetailAccessSummary(
  vendor: Pick<Vendor, "slug" | "importMeta">,
) {
  const mode = getVendorDetailAccessMode(vendor);
  if (mode === "public-listing-only") {
    return "Treatments are publicly listed on the current vendor surface, but stable per-item public detail routes were not broadly recoverable from the capture.";
  }
  if (mode === "register-gated") {
    return "Exact product routes are public, but direct detail fetches currently resolve through the register shell.";
  }
  if (mode === "provider-only") {
    return "Public marketing and trust messaging are visible, but deeper product detail still sits behind provider access.";
  }
  return "Mapped product detail is publicly reachable from the current vendor surface.";
}

export function productHasTestingHubEvidence(
  product: Pick<VendorProduct, "importMeta">,
  testingHubUrl?: string,
) {
  return Boolean(product.importMeta?.attributes?.publicTestingEvidence && testingHubUrl);
}

export function productDetailRouteIsGated(
  product: Pick<VendorProduct, "importMeta">,
  vendor: Pick<Vendor, "slug" | "importMeta">,
) {
  const mode = getVendorDetailAccessMode(vendor);
  return Boolean(
    product.importMeta?.notes?.toLowerCase().includes("register shell") ||
      (mode === "provider-only" && product.importMeta?.notes?.toLowerCase().includes("provider")) ||
      mode === "register-gated" ||
      mode === "provider-only",
  );
}
const INJECTABLE_ADMINISTRATION_PATTERNS = [
  /subq/i,
  /subcutaneous/i,
  /intramuscular/i,
  /inject/i,
];

const TOPIC_EVIDENCE_MINIMUMS: EvidenceMinimumStandard = {
  pubmedCount: 1,
  articleCount: 2,
  transcriptCount: 1,
  creatorSourceCount: 1,
  totalReadingCount: 4,
};

export type CreatorContentRecord = Article | Document | Transcript;

export const PUBLIC_CREATOR_SOURCE_IDS = [
  "src-mpmd",
  "src-vigorous-steve",
  "src-chase-irons",
  "src-greg-doucette",
  "src-tclinic-usa",
  "src-the-man-lab",
  "src-first-detachment",
  "src-peptide-buddy",
  "src-tanner-tattered",
  "src-jacob-nach",
  "src-nyle-nayga",
  "src-huberman",
  "src-peter-attia",
  "src-bryan-johnson",
  "src-david-sinclair",
  "src-valter-longo",
  "src-gary-brecka",
  "src-ultimate-human",
  "src-leo-longevity",
  "src-paul-saladino",
  "src-santa-cruz-paleo",
  "src-squat-university",
] as const;

const publicCreatorSourceIdSet = new Set<string>(PUBLIC_CREATOR_SOURCE_IDS);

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
  const hasDirectVendorProducts = peptideProducts.length > 0;
  const hasInheritedVendorContext = Boolean(peptide.vendorIds?.length) && !hasDirectVendorProducts;
  const hasVendorCoverage = hasDirectVendorProducts || hasInheritedVendorContext;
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
    hasDirectVendorProducts && hasLegacyVendorCoverage && !hasDirectExactVendorCoverage;
  const hasFallbackOnlyVendorCoverage = hasDirectVendorProducts && !hasExactVendorCoverage;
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
    hasDirectVendorProducts,
    hasInheritedVendorContext,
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
  const primaryVendor = input.vendors.find((vendor) => vendor.id === primaryProduct?.vendorId);
  const directVendorIds = new Set(peptideProducts.map((product) => product.vendorId));
  const vendorContextIds = new Set([...(peptide.vendorIds ?? []), ...directVendorIds]);
  const primaryContextVendor = primaryVendor ?? input.vendors.find((vendor) => vendorContextIds.has(vendor.id));
  const categoryName = input.categories.find((category) => peptide.categoryIds.includes(category.id))?.name;
  const administrationLabel =
    peptide.doseGuides?.find((guide) => guide.recommended)?.administrationMethod.name ??
    peptide.doseGuides?.[0]?.administrationMethod.name;
  const coverage = getPeptideCoverageSnapshot(input, peptide);

  return {
    primaryProduct,
    primaryVendor,
    primaryContextVendor,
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
    vendorContextCount: vendorContextIds.size,
    coverage,
  };
}

function getPeptideTrendingFallbackScore(input: CatalogInput, peptide: PeptideCompound) {
  const coverage = getPeptidePresentation(input, peptide).coverage;
  return (
    Number(coverage.hasExactVendorCoverage) * 100 +
    Number(coverage.hasDirectVendorProducts) * 25 +
    coverage.completenessScore * 10 +
    Number(coverage.hasVendorCoverage) * 5
  );
}

function getRecentViewWeight(viewedAt: string, now = Date.now()) {
  const viewedTimestamp = Date.parse(viewedAt);
  if (Number.isNaN(viewedTimestamp)) return 1;
  const ageInHours = Math.max(0, (now - viewedTimestamp) / 3_600_000);
  if (ageInHours <= 12) return 8;
  if (ageInHours <= 24) return 6;
  if (ageInHours <= 72) return 4;
  if (ageInHours <= 168) return 2;
  return 1;
}

function addTrendingPeptideActivity(
  activityByPeptide: Map<string, { score: number; count: number }>,
  peptideIds: Iterable<string>,
  weight: number,
  peptideMap: Map<string, PeptideCompound>,
) {
  for (const peptideId of peptideIds) {
    if (!peptideMap.has(peptideId)) continue;
    const current = activityByPeptide.get(peptideId) ?? { score: 0, count: 0 };
    activityByPeptide.set(peptideId, {
      score: current.score + weight,
      count: current.count + 1,
    });
  }
}

function buildTrendingPeptideActivity(input: CatalogInput) {
  const peptideMap = new Map(input.peptides.map((peptide) => [peptide.id, peptide]));
  const categoryMap = new Map(input.categories.map((category) => [category.id, category]));
  const topicMap = new Map(input.topics.map((topic) => [topic.id, topic]));
  const vendorMap = new Map(input.vendors.map((vendor) => [vendor.id, vendor]));
  const articleMap = new Map(input.articles.map((article) => [article.id, article]));
  const documentMap = new Map(input.documents.map((document) => [document.id, document]));
  const transcriptMap = new Map(input.transcripts.map((transcript) => [transcript.id, transcript]));
  const activityByPeptide = new Map<string, { score: number; count: number }>();
  const driverMap = new Map<string, Array<{ entityType: VaultEntityType; title: string; viewedAt: string }>>();
  let supportingViewCount = 0;

  const addDrivers = (
    peptideIds: Iterable<string>,
    view: Pick<RecentView, "entityType" | "title" | "viewedAt">,
  ) => {
    for (const peptideId of peptideIds) {
      if (!peptideMap.has(peptideId)) continue;
      const current = driverMap.get(peptideId) ?? [];
      current.push({
        entityType: view.entityType,
        title: view.title,
        viewedAt: view.viewedAt,
      });
      driverMap.set(peptideId, current);
    }
  };

  input.recentViews.forEach((view) => {
    const baseWeight = getRecentViewWeight(view.viewedAt);

    if (view.entityType === "peptide") {
      if (!peptideMap.has(view.entityId)) return;
      addTrendingPeptideActivity(activityByPeptide, [view.entityId], baseWeight, peptideMap);
      addDrivers([view.entityId], view);
      supportingViewCount += 1;
      return;
    }

    if (view.entityType === "topic") {
      const topic = topicMap.get(view.entityId);
      if (!topic) return;
      addTrendingPeptideActivity(activityByPeptide, topic.relatedPeptideIds, Math.max(1, Math.round(baseWeight * 0.7)), peptideMap);
      addDrivers(topic.relatedPeptideIds, view);
      supportingViewCount += 1;
      return;
    }

    if (view.entityType === "category") {
      const category = categoryMap.get(view.entityId);
      if (!category) return;
      const peptideIds = input.peptides
        .filter((peptide) => peptide.categoryIds.includes(category.id))
        .map((peptide) => peptide.id);
      addTrendingPeptideActivity(activityByPeptide, peptideIds, Math.max(1, Math.round(baseWeight * 0.55)), peptideMap);
      addDrivers(peptideIds, view);
      supportingViewCount += 1;
      return;
    }

    if (view.entityType === "vendor") {
      const vendor = vendorMap.get(view.entityId);
      if (!vendor) return;
      const peptideIds = [
        ...new Set(
          input.vendorProducts
            .filter((product) => product.vendorId === vendor.id)
            .map((product) => product.peptideId)
            .filter((peptideId): peptideId is string => Boolean(peptideId)),
        ),
      ];
      addTrendingPeptideActivity(activityByPeptide, peptideIds, Math.max(1, Math.round(baseWeight * 0.5)), peptideMap);
      addDrivers(peptideIds, view);
      supportingViewCount += 1;
      return;
    }

    if (view.entityType === "article") {
      const article = articleMap.get(view.entityId);
      if (!article) return;
      addTrendingPeptideActivity(activityByPeptide, article.relatedPeptideIds, Math.max(1, Math.round(baseWeight * 0.45)), peptideMap);
      addDrivers(article.relatedPeptideIds, view);
      supportingViewCount += 1;
      return;
    }

    if (view.entityType === "document") {
      const document = documentMap.get(view.entityId);
      if (!document) return;
      const peptideIds = (document.relatedEntityIds ?? []).filter((entityId) => peptideMap.has(entityId));
      addTrendingPeptideActivity(activityByPeptide, peptideIds, Math.max(1, Math.round(baseWeight * 0.4)), peptideMap);
      addDrivers(peptideIds, view);
      supportingViewCount += 1;
      return;
    }

    if (view.entityType === "transcript") {
      const transcript = transcriptMap.get(view.entityId);
      if (!transcript) return;
      addTrendingPeptideActivity(activityByPeptide, transcript.relatedPeptideIds, Math.max(1, Math.round(baseWeight * 0.4)), peptideMap);
      addDrivers(transcript.relatedPeptideIds, view);
      supportingViewCount += 1;
    }
  });

  return { peptideMap, activityByPeptide, driverMap, supportingViewCount };
}

export function getTrendingPeptides(input: CatalogInput, limit = 6): TrendingPeptideFeed {
  const { activityByPeptide, supportingViewCount } = buildTrendingPeptideActivity(input);

  const mode: TrendingPeptideFeed["mode"] =
    activityByPeptide.size >= 2 || supportingViewCount >= 3
      ? "activity"
      : "fallback";

  const items = [...input.peptides]
    .sort((left, right) => {
      const leftActivity = activityByPeptide.get(left.id) ?? { score: 0, count: 0 };
      const rightActivity = activityByPeptide.get(right.id) ?? { score: 0, count: 0 };

      if (mode === "activity") {
        if (rightActivity.score !== leftActivity.score) {
          return rightActivity.score - leftActivity.score;
        }
        if (rightActivity.count !== leftActivity.count) {
          return rightActivity.count - leftActivity.count;
        }
      }

      const fallbackDelta =
        getPeptideTrendingFallbackScore(input, right) - getPeptideTrendingFallbackScore(input, left);
      if (fallbackDelta !== 0) return fallbackDelta;
      return left.name.localeCompare(right.name);
    })
    .slice(0, limit);

  return {
    mode,
    items,
    activePeptideCount: activityByPeptide.size,
    recentViewCount: supportingViewCount,
  };
}

export function getTrendingPeptideDiagnostics(input: CatalogInput, limit = 6): TrendingPeptideDiagnosticEntry[] {
  const { peptideMap, activityByPeptide, driverMap } = buildTrendingPeptideActivity(input);

  return [...activityByPeptide.entries()]
    .map(([peptideId, activity]) => {
      const peptide = peptideMap.get(peptideId);
      if (!peptide) return null;
      const drivers = (driverMap.get(peptideId) ?? [])
        .sort((left, right) => right.viewedAt.localeCompare(left.viewedAt))
        .slice(0, 4);
      return {
        peptide,
        score: activity.score,
        count: activity.count,
        drivers,
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .sort((left, right) => right.score - left.score || right.count - left.count || left.peptide.name.localeCompare(right.peptide.name))
    .slice(0, limit);
}

export function getTrendingPeptideReadinessSummary(
  input: CatalogInput,
): TrendingPeptideReadinessSummary {
  const { activityByPeptide, supportingViewCount } = buildTrendingPeptideActivity(input);
  const activePeptideTarget = 2;
  const recentViewTarget = 3;
  const activePeptideCount = activityByPeptide.size;
  const recentViewCount = supportingViewCount;
  const activePeptideGap = Math.max(0, activePeptideTarget - activePeptideCount);
  const recentViewGap = Math.max(0, recentViewTarget - recentViewCount);
  const mode: TrendingPeptideReadinessSummary["mode"] =
    activePeptideCount >= activePeptideTarget || recentViewCount >= recentViewTarget
      ? "activity"
      : "fallback";

  const readinessState: TrendingPeptideReadinessSummary["readinessState"] =
    mode === "activity"
      ? "activity-ready"
      : activePeptideCount >= 1 || recentViewCount >= 2
        ? "near-ready"
        : "fallback-heavy";

  let recommendedAction: TrendingPeptideReadinessSummary["recommendedAction"];
  if (mode === "activity") {
    recommendedAction = "No extra readiness work needed";
  } else if (activePeptideGap > 0 && recentViewGap > 0) {
    recommendedAction = "Keep collecting mixed browsing signals";
  } else if (activePeptideGap > 0) {
    recommendedAction = "Add more compound/detail touches";
  } else {
    recommendedAction = "Add more related-page touches";
  }

  return {
    mode,
    activePeptideCount,
    recentViewCount,
    activePeptideTarget,
    recentViewTarget,
    activePeptideGap,
    recentViewGap,
    readinessState,
    recommendedAction,
  };
}

export function isPublicCreatorSourceId(sourceId: string) {
  return publicCreatorSourceIdSet.has(sourceId);
}

export function getFreshCreatorHighlights(
  input: Pick<CatalogInput, "articles" | "documents" | "transcripts">,
  limit = 6,
): CreatorContentRecord[] {
  return [...input.articles, ...input.documents, ...input.transcripts]
    .filter((item) => isPublicCreatorSourceId(item.sourceId))
    .sort((left, right) => {
      const importedDelta = Number(Boolean(right.importMeta?.bundleId)) - Number(Boolean(left.importMeta?.bundleId));
      if (importedDelta !== 0) return importedDelta;
      const updatedDelta = right.updatedAt.localeCompare(left.updatedAt);
      if (updatedDelta !== 0) return updatedDelta;
      const rightPublishedAt = "publishedAt" in right ? (right.publishedAt ?? "") : "";
      const leftPublishedAt = "publishedAt" in left ? (left.publishedAt ?? "") : "";
      return rightPublishedAt.localeCompare(leftPublishedAt);
    })
    .slice(0, limit);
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

const VENDOR_FRESH_RECENT_DAYS = 14;
const VENDOR_FRESH_STALE_DAYS = 45;

function parseVendorFreshnessDate(value?: string) {
  if (!value) return undefined;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed;
}

export function formatVendorFreshnessDate(value?: string) {
  const parsed = parseVendorFreshnessDate(value);
  if (!parsed) return "No capture recorded";
  return parsed.toLocaleDateString();
}

export function getVendorFreshnessSummary(
  vendor: Pick<Vendor, "updatedAt" | "importMeta">,
): VendorFreshnessSummary {
  const anchor = vendor.importMeta?.fetchedAt ?? vendor.updatedAt;
  const parsed = parseVendorFreshnessDate(anchor);
  if (!parsed) {
    return {
      anchor,
      daysOld: Number.POSITIVE_INFINITY,
      status: "unknown",
      label: "Capture unknown",
    };
  }

  const daysOld = Math.max(0, Math.floor((Date.now() - parsed.getTime()) / (1000 * 60 * 60 * 24)));
  if (daysOld <= VENDOR_FRESH_RECENT_DAYS) {
    return { anchor, daysOld, status: "recent", label: "Recently refreshed" };
  }
  if (daysOld <= VENDOR_FRESH_STALE_DAYS) {
    return { anchor, daysOld, status: "aging", label: "Aging coverage" };
  }
  return { anchor, daysOld, status: "stale", label: "Refresh recommended" };
}

export function getVendorFreshnessRollup(
  input: Pick<CatalogInput, "vendors" | "vendorProducts">,
): VendorFreshnessRollup {
  const publicVendorIds = new Set(input.vendorProducts.map((product) => product.vendorId));
  const summaries = input.vendors
    .filter((vendor) => publicVendorIds.has(vendor.id))
    .map((vendor) => getVendorFreshnessSummary(vendor));

  return {
    tracked: summaries.length,
    recent: summaries.filter((item) => item.status === "recent").length,
    aging: summaries.filter((item) => item.status === "aging").length,
    stale: summaries.filter((item) => item.status === "stale").length,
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
    topic: getTopicDestinationPath(slugOrId),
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

  const buildSearchTerms = (values: Array<string | undefined>) => {
    const terms = new Set<string>();
    for (const value of values) {
      if (!value) continue;
      const trimmed = value.trim();
      if (!trimmed) continue;
      terms.add(trimmed);
      const spaced = trimmed.replace(/[\-_/()+]+/g, " ").replace(/\s+/g, " ").trim();
      if (spaced) terms.add(spaced);
      const compact = spaced.toLowerCase().replace(/[^a-z0-9]+/g, "");
      if (compact) terms.add(compact);
    }
    return [...terms];
  };

  const categoryNameById = new Map(input.categories.map((category) => [category.id, category.name]));
  const topicNameById = new Map(input.topics.map((topic) => [topic.id, topic.name]));
  const sourceNameById = new Map(input.sources.map((source) => [source.id, source.name]));

  const noteResults = input.notes.map((note) => ({
    id: note.id,
    entityType: "note" as const,
    title: note.title,
    subtitle: note.entityType,
    href: "/internal/notes",
    matchText: note.body,
    tags: note.tags,
    searchTerms: buildSearchTerms([note.title, note.entityType, ...note.tags]),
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
      searchTerms: buildSearchTerms([
        peptide.name,
        peptide.slug,
        ...peptide.aliases,
        ...(peptide.peptipediaEnrichment?.matchedAliases ?? []),
        ...peptide.researchApplications,
        ...peptide.categoryIds.map((categoryId) => categoryNameById.get(categoryId)),
        ...peptide.topicIds.map((topicId) => topicNameById.get(topicId)),
      ]),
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
      searchTerms: buildSearchTerms([
        vendor.name,
        vendor.slug,
        vendor.shortDescription,
        vendor.websiteUrl,
        ...vendor.categories,
        ...vendor.couponCodes,
      ]),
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
      searchTerms: buildSearchTerms([category.name, category.slug]),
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
      searchTerms: buildSearchTerms([topic.name, topic.slug, ...topic.tags]),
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
        searchTerms: buildSearchTerms([
          source.name,
          source.slug,
          source.shortDescription,
          source.type,
          ...source.tags,
          ...sourceImportSummary.packTags,
          ...sourceImportSummary.packs.map((item) => item.label),
        ]),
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
      searchTerms: buildSearchTerms([
        article.title,
        article.slug,
        article.sourceSite,
        sourceNameById.get(article.sourceId),
        ...(article.importMeta?.packTags ?? []),
        article.importMeta?.packLabel,
      ]),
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
      searchTerms: buildSearchTerms([
        document.title,
        document.slug,
        document.fileName,
        sourceNameById.get(document.sourceId),
        ...(document.importMeta?.packTags ?? []),
        document.importMeta?.packLabel,
      ]),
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
      searchTerms: buildSearchTerms([
        transcript.title,
        transcript.slug,
        transcript.channelName,
        sourceNameById.get(transcript.sourceId),
        ...(transcript.importMeta?.packTags ?? []),
        transcript.importMeta?.packLabel,
      ]),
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
      const directVendorDelta =
        Number(right.preview.coverage.hasDirectVendorProducts) -
        Number(left.preview.coverage.hasDirectVendorProducts);
      if (directVendorDelta !== 0) return directVendorDelta;
      return right.preview.vendorContextCount - left.preview.vendorContextCount;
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

export function getSourceFreshnessSummary(
  input: Pick<CatalogInput, "articles" | "documents" | "transcripts">,
  sourceId: string,
): SourceFreshnessSummary {
  const linkedRecords = [
    ...input.articles.filter((entry) => entry.sourceId === sourceId),
    ...input.documents.filter((entry) => entry.sourceId === sourceId),
    ...input.transcripts.filter((entry) => entry.sourceId === sourceId),
  ];

  const importedRecords = linkedRecords.filter((entry) => entry.importMeta?.bundleId).length;
  const latestUpdatedAt = [...linkedRecords]
    .map((entry) => entry.updatedAt)
    .filter(Boolean)
    .sort((left, right) => right.localeCompare(left))[0];
  const latestImportedAt = [...linkedRecords]
    .map((entry) => entry.importMeta?.fetchedAt)
    .filter((value): value is string => Boolean(value))
    .sort((left, right) => right.localeCompare(left))[0];

  return {
    linkedRecords: linkedRecords.length,
    importedRecords,
    latestUpdatedAt,
    latestImportedAt,
  };
}

function parseIsoDate(value?: string) {
  if (!value) return undefined;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed;
}

function formatIsoDate(date: Date) {
  return date.toISOString();
}

export function getCreatorRefreshCadenceSummary(
  input: Pick<CatalogInput, "sources" | "articles" | "documents" | "transcripts">,
  sourceId: string,
): CreatorRefreshCadenceSummary {
  const source = input.sources.find((item) => item.id === sourceId);
  const freshness = getSourceFreshnessSummary(input, sourceId);
  const lastAnchor =
    freshness.latestImportedAt ??
    freshness.latestUpdatedAt ??
    source?.updatedAt ??
    source?.createdAt;
  const parsedAnchor = parseIsoDate(lastAnchor);

  let cadenceDays = source?.featured ? 21 : 35;
  if (freshness.importedRecords === 0) cadenceDays = Math.min(cadenceDays, 21);
  if (freshness.linkedRecords >= 8) cadenceDays = Math.max(14, cadenceDays - 7);
  if (source?.type === "youtube-channel") cadenceDays = Math.min(cadenceDays, 28);

  if (!parsedAnchor) {
    return {
      cadenceDays,
      lastAnchor,
      nextReviewAt: undefined,
      daysUntilDue: Number.NEGATIVE_INFINITY,
      dueStatus: "unscheduled",
      queueScore: 9999,
    };
  }

  const nextReview = new Date(parsedAnchor.getTime() + cadenceDays * 24 * 60 * 60 * 1000);
  const daysUntilDue = Math.floor((nextReview.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  const dueStatus =
    daysUntilDue <= 0 ? "overdue" : daysUntilDue <= 7 ? "due-soon" : "healthy";
  const queueScore =
    (dueStatus === "overdue" ? 5000 : dueStatus === "due-soon" ? 2500 : 0) +
    Math.max(0, 90 - daysUntilDue) +
    freshness.linkedRecords +
    freshness.importedRecords * 2;

  return {
    cadenceDays,
    lastAnchor,
    nextReviewAt: formatIsoDate(nextReview),
    daysUntilDue,
    dueStatus,
    queueScore,
  };
}

export function getCreatorRefreshCadenceRollup(
  input: Pick<CatalogInput, "sources" | "articles" | "documents" | "transcripts">,
): CreatorRefreshCadenceRollup {
  const creatorSourceIds = PUBLIC_CREATOR_SOURCE_IDS.filter((sourceId) =>
    input.sources.some((source) => source.id === sourceId),
  );
  const cadenceRows = creatorSourceIds.map((sourceId) => getCreatorRefreshCadenceSummary(input, sourceId));
  const thinImportDepth = creatorSourceIds.filter((sourceId) => {
    const freshness = getSourceFreshnessSummary(input, sourceId);
    return freshness.linkedRecords >= 4 && freshness.importedRecords <= 1;
  }).length;

  return {
    tracked: cadenceRows.length,
    overdue: cadenceRows.filter((row) => row.dueStatus === "overdue").length,
    dueSoon: cadenceRows.filter((row) => row.dueStatus === "due-soon").length,
    healthy: cadenceRows.filter((row) => row.dueStatus === "healthy").length,
    thinImportDepth,
  };
}

export function getCreatorRefreshPriorityPreview(
  input: Pick<CatalogInput, "sources" | "articles" | "documents" | "transcripts">,
  limit = 3,
): CreatorRefreshPriorityPreviewEntry[] {
  return PUBLIC_CREATOR_SOURCE_IDS
    .map((sourceId) => {
      const source = input.sources.find((item) => item.id === sourceId);
      if (!source) return null;
      const freshness = getSourceFreshnessSummary(input, sourceId);
      const cadence = getCreatorRefreshCadenceSummary(input, sourceId);
      const thinImportDepth = freshness.linkedRecords >= 4 && freshness.importedRecords <= 1;
      const reason: CreatorRefreshPriorityPreviewEntry["reason"] =
        cadence.dueStatus === "overdue"
          ? "Refresh overdue"
          : cadence.dueStatus === "due-soon"
            ? "Refresh due soon"
            : thinImportDepth
              ? "Thin import depth"
              : "Healthy cadence";

      const priorityScore =
        cadence.queueScore +
        (thinImportDepth ? 1500 : 0) +
        freshness.linkedRecords * 5 -
        freshness.importedRecords * 10;

      return {
        sourceId,
        sourceName: source.name,
        reason,
        nextReviewAt: cadence.nextReviewAt,
        linkedRecords: freshness.linkedRecords,
        importedRecords: freshness.importedRecords,
        priorityScore,
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .sort((left, right) => {
      if (right.priorityScore !== left.priorityScore) return right.priorityScore - left.priorityScore;
      return left.sourceName.localeCompare(right.sourceName);
    })
    .slice(0, limit)
    .map(({ priorityScore: _priorityScore, ...item }) => item);
}

export function getCreatorRefreshActionSummary(
  input: Pick<CatalogInput, "sources" | "articles" | "documents" | "transcripts">,
  sourceId: string,
): CreatorRefreshActionSummary {
  const source = input.sources.find((item) => item.id === sourceId);
  const freshness = getSourceFreshnessSummary(input, sourceId);
  const cadence = getCreatorRefreshCadenceSummary(input, sourceId);
  const thinImportDepth = freshness.linkedRecords >= 4 && freshness.importedRecords <= 1;

  if (!source) {
    return {
      label: "Run maintenance refresh sweep",
      detail: "Source metadata is missing from the current catalog, so use a conservative manual refresh pass.",
      urgency: "medium",
    };
  }

  if (source.type === "youtube-channel") {
    if (freshness.importedRecords === 0) {
      return {
        label: "Run transcript seed pass",
        detail: "This creator lane still lacks imported transcript depth, so the safest next move is a first transcript capture pass.",
        urgency: "high",
      };
    }
    if (thinImportDepth) {
      return {
        label: "Run direct-target transcript follow-up",
        detail: "Linked reading already exists here, but imported depth is still thin. Use exact video targets instead of broad search retries.",
        urgency: cadence.dueStatus === "healthy" ? "medium" : "high",
      };
    }
    if (cadence.dueStatus !== "healthy") {
      return {
        label: "Run maintenance refresh sweep",
        detail: "Transcript depth is materially in place, so the next move is a cadence refresh sweep rather than another rescue pass.",
        urgency: cadence.dueStatus === "overdue" ? "high" : "medium",
      };
    }
    return {
      label: "Hold current lane",
      detail: "Transcript depth and cadence are both healthy enough to leave this lane alone until the next review window.",
      urgency: "low",
    };
  }

  if (source.type === "clinic") {
    if (freshness.importedRecords <= 1) {
      return {
        label: "Run mixed clinic follow-up",
        detail: "Clinic-backed lanes usually need a mix of direct transcripts and public site material rather than a transcript-only pass.",
        urgency: cadence.dueStatus === "healthy" ? "medium" : "high",
      };
    }
    if (cadence.dueStatus !== "healthy") {
      return {
        label: "Run maintenance refresh sweep",
        detail: "The lane is already live enough to treat as maintenance, so refresh it on cadence instead of rebuilding it from scratch.",
        urgency: cadence.dueStatus === "overdue" ? "high" : "medium",
      };
    }
    return {
      label: "Hold current lane",
      detail: "Clinic lane is adequately represented for now, so keep it on the normal review cadence.",
      urgency: "low",
    };
  }

  if (source.type === "website" || source.type === "article-library") {
    if (freshness.importedRecords === 0 || thinImportDepth) {
      return {
        label: "Run site/archive import pass",
        detail: "This lane benefits more from another site or article-archive sweep than from isolated transcript targeting.",
        urgency: cadence.dueStatus === "healthy" ? "medium" : "high",
      };
    }
    if (cadence.dueStatus !== "healthy") {
      return {
        label: "Run maintenance refresh sweep",
        detail: "Imported site coverage already exists, so the next move is a maintenance refresh pass across the archive.",
        urgency: cadence.dueStatus === "overdue" ? "high" : "medium",
      };
    }
  }

  return {
    label: "Hold current lane",
    detail: "Coverage is strong enough that this lane can stay on the current operator cadence without another immediate pass.",
    urgency: "low",
  };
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

function hasMeaningfulText(value?: string) {
  return Boolean(value && value.trim().length >= 40);
}

function getAuditStatus(score: number, missingCount: number): EvidenceAuditStatus {
  if (missingCount === 0 && score >= 0.82) return "complete";
  if (score >= 0.58) return "partial";
  return "thin";
}

function getCheckScore(checks: boolean[]) {
  if (!checks.length) return 0;
  return Number((checks.filter(Boolean).length / checks.length).toFixed(2));
}

function sortAuditRowsByPriority<T extends { featured?: boolean; score: number; name: string }>(rows: T[]) {
  return [...rows].sort((left, right) => {
    if (Boolean(right.featured) !== Boolean(left.featured)) {
      return Number(Boolean(right.featured)) - Number(Boolean(left.featured));
    }
    if (left.score !== right.score) return left.score - right.score;
    return left.name.localeCompare(right.name);
  });
}

function getUniqueCount(values: Array<string | undefined>) {
  return new Set(values.filter((value): value is string => Boolean(value))).size;
}

function isPubmedRecord(record: Pick<Article, "sourceId" | "sourceSite">, sources: Source[]) {
  if (record.sourceId === "src-pubmed") return true;
  if (record.sourceSite?.toLowerCase().includes("pubmed")) return true;
  const source = sources.find((item) => item.id === record.sourceId);
  if (!source) return false;
  return source.slug.includes("pubmed") || source.name.toLowerCase().includes("pubmed");
}

function getCreatorCoverageRecordCounts(
  records: Array<Article | Document | Transcript>,
) {
  return getUniqueCount(records.map((record) => record.sourceId).filter((sourceId) => publicCreatorSourceIdSet.has(sourceId)));
}

function hasEvidenceConfidenceLanguage(peptide: Pick<PeptideCompound, "summary" | "overview" | "mechanism">) {
  const combined = `${peptide.summary} ${peptide.overview} ${peptide.mechanism}`;
  return EVIDENCE_CONFIDENCE_PATTERNS.some((pattern) => pattern.test(combined));
}

function hasUseCaseDepth(peptide: Pick<PeptideCompound, "researchApplications" | "potentialResearchFields">) {
  return (
    peptide.researchApplications.length >= 2 ||
    Boolean(peptide.potentialResearchFields && peptide.potentialResearchFields.length >= 2)
  );
}

function hasRiskCoverage(peptide: Pick<PeptideCompound, "doseGuides" | "medicalDisclaimer">) {
  const sideEffectCount =
    peptide.doseGuides?.reduce(
      (sum, guide) =>
        sum +
        guide.dosageOptions.reduce((optionSum, option) => optionSum + option.sideEffects.length, 0),
      0,
    ) ?? 0;
  return Boolean(peptide.medicalDisclaimer) && sideEffectCount > 0;
}

function hasStorageReconstitutionCoverage(peptide: Pick<PeptideCompound, "compoundGuide" | "doseGuides">) {
  const hasStorage = Boolean(peptide.compoundGuide?.storage?.length);
  const hasInjectableGuide = Boolean(
    peptide.doseGuides?.some((guide) =>
      INJECTABLE_ADMINISTRATION_PATTERNS.some((pattern) => pattern.test(guide.administrationMethod.name)),
    ),
  );
  const hasReconstitution = Boolean(peptide.compoundGuide?.reconstitutionSteps?.length);
  return hasStorage && (!hasInjectableGuide || hasReconstitution);
}

function buildCompoundEvidenceAudit(
  input: Pick<CatalogInput, "peptides" | "topics" | "articles" | "documents" | "transcripts" | "vendorProducts" | "sourceCitations" | "sources">,
) {
  const sourceCitations = input.sourceCitations ?? [];
  const topicSlugById = new Map(input.topics.map((topic) => [topic.id, topic.slug]));
  const auditPeptides = input.peptides.filter(isEvidenceAuditCompoundEntity);

  const rows: CompoundEvidenceAudit[] = auditPeptides.map((peptide) => {
    const relatedArticles = input.articles.filter((article) => article.relatedPeptideIds.includes(peptide.id));
    const relatedDocuments = input.documents.filter((document) => document.relatedEntityIds.includes(peptide.id));
    const relatedTranscripts = input.transcripts.filter((transcript) => transcript.relatedPeptideIds.includes(peptide.id));
    const pubmedCount = relatedArticles.filter((article) => isPubmedRecord(article, input.sources)).length;
    const creatorSourceCount = getCreatorCoverageRecordCounts([
      ...relatedArticles,
      ...relatedDocuments,
      ...relatedTranscripts,
    ]);
    const topicSlugs = peptide.topicIds
      .map((topicId) => topicSlugById.get(topicId))
      .filter((slug): slug is string => Boolean(slug));
    const hasBloodworkRelevance = topicSlugs.some((slug) => BLOODWORK_RELEVANCE_SLUGS.has(slug));
    const hasEndocrineRelevance = topicSlugs.some((slug) => ENDOCRINE_RELEVANCE_SLUGS.has(slug));
    const hasFertilityRelevance = topicSlugs.some((slug) => FERTILITY_RELEVANCE_SLUGS.has(slug));
    const hasTrainingRelevance = topicSlugs.some((slug) => TRAINING_RELEVANCE_SLUGS.has(slug));
    const hasRecoveryRelevance = topicSlugs.some((slug) => RECOVERY_RELEVANCE_SLUGS.has(slug));
    const hasCognitionRelevance = topicSlugs.some((slug) => COGNITION_RELEVANCE_SLUGS.has(slug));
    const hasSystemRelevance = [
      hasBloodworkRelevance,
      hasEndocrineRelevance,
      hasFertilityRelevance,
      hasTrainingRelevance,
      hasRecoveryRelevance,
      hasCognitionRelevance,
    ].some(Boolean);
    const totalReadingCount = relatedArticles.length + relatedDocuments.length + relatedTranscripts.length;
    const coverage = getPeptideCoverageSnapshot(input, peptide);
    const vendorContextMode = getPeptideVendorContextMode(peptide, coverage);
    const requiresVendorContext = vendorContextMode !== "not-applicable";
    const citationCount = sourceCitations.filter(
      (citation) =>
        (citation.entityType === "peptide" && citation.entityId === peptide.id) ||
        relatedArticles.some((record) => record.id === citation.entityId) ||
        relatedDocuments.some((record) => record.id === citation.entityId) ||
        relatedTranscripts.some((record) => record.id === citation.entityId),
    ).length;

    const missing: string[] = [];
    if (pubmedCount < COMPOUND_EVIDENCE_MINIMUMS.pubmedCount) missing.push("PubMed coverage");
    if (relatedArticles.length < COMPOUND_EVIDENCE_MINIMUMS.articleCount) missing.push("Article coverage");
    if (relatedTranscripts.length < COMPOUND_EVIDENCE_MINIMUMS.transcriptCount) missing.push("Transcript coverage");
    if (creatorSourceCount < COMPOUND_EVIDENCE_MINIMUMS.creatorSourceCount) missing.push("Creator coverage");
    if (totalReadingCount < COMPOUND_EVIDENCE_MINIMUMS.totalReadingCount) missing.push("Overall reading depth");
    if (!hasMeaningfulText(peptide.overview)) missing.push("Overview depth");
    if (!hasMeaningfulText(peptide.mechanism)) missing.push("Mechanism depth");
    if (!Boolean(peptide.compoundGuide?.pharmacokinetics)) missing.push("Pharmacokinetics coverage");
    if (!hasUseCaseDepth(peptide)) missing.push("Use-case depth");
    if (!hasRiskCoverage(peptide)) missing.push("Risk coverage");
    if (!hasStorageReconstitutionCoverage(peptide)) missing.push("Storage / reconstitution");
    if (!hasEvidenceConfidenceLanguage(peptide)) missing.push("Evidence-confidence framing");
    if (!peptide.compoundGuide) missing.push("Guide coverage");
    if (!peptide.doseGuides?.length) missing.push("Dose guide coverage");
    if (!peptide.medicalDisclaimer) missing.push("Medical disclaimer");
    if (vendorContextMode === "missing") missing.push("Vendor context");
    if (!hasSystemRelevance) missing.push("System relevance mapping");

    const checks = [
      pubmedCount >= COMPOUND_EVIDENCE_MINIMUMS.pubmedCount,
      relatedArticles.length >= COMPOUND_EVIDENCE_MINIMUMS.articleCount,
      relatedTranscripts.length >= COMPOUND_EVIDENCE_MINIMUMS.transcriptCount,
      creatorSourceCount >= COMPOUND_EVIDENCE_MINIMUMS.creatorSourceCount,
      totalReadingCount >= COMPOUND_EVIDENCE_MINIMUMS.totalReadingCount,
      hasMeaningfulText(peptide.overview),
      hasMeaningfulText(peptide.mechanism),
      Boolean(peptide.compoundGuide?.pharmacokinetics),
      hasUseCaseDepth(peptide),
      hasRiskCoverage(peptide),
      hasStorageReconstitutionCoverage(peptide),
      hasEvidenceConfidenceLanguage(peptide),
      Boolean(peptide.compoundGuide),
      Boolean(peptide.doseGuides?.length),
      Boolean(peptide.medicalDisclaimer),
      vendorContextMode !== "missing",
      hasSystemRelevance,
    ];

    const score = getCheckScore(checks);

    return {
      peptideId: peptide.id,
      slug: peptide.slug,
      name: peptide.name,
      featured: peptide.featured,
      status: getAuditStatus(score, missing.length),
      score,
      minimums: COMPOUND_EVIDENCE_MINIMUMS,
      pubmedCount,
      articleCount: relatedArticles.length,
      documentCount: relatedDocuments.length,
      transcriptCount: relatedTranscripts.length,
      creatorSourceCount,
      totalReadingCount,
      relatedTopicCount: peptide.topicIds.length,
      citationCount,
      hasPharmacokinetics: Boolean(peptide.compoundGuide?.pharmacokinetics),
      hasUseCaseDepth: hasUseCaseDepth(peptide),
      hasRiskCoverage: hasRiskCoverage(peptide),
      hasStorageReconstitution: hasStorageReconstitutionCoverage(peptide),
      hasEvidenceConfidenceLanguage: hasEvidenceConfidenceLanguage(peptide),
      hasGuide: Boolean(peptide.compoundGuide),
      hasDoseGuides: Boolean(peptide.doseGuides?.length),
      hasVendorCoverage: coverage.hasVendorCoverage,
      vendorContextMode,
      hasMedicalDisclaimer: Boolean(peptide.medicalDisclaimer),
      hasBloodworkRelevance,
      hasEndocrineRelevance,
      hasFertilityRelevance,
      hasTrainingRelevance,
      hasRecoveryRelevance,
      hasCognitionRelevance,
      missing,
    };
  });

  return sortAuditRowsByPriority(rows);
}

function buildTopicEvidenceAudit(
  input: Pick<CatalogInput, "topics" | "articles" | "documents" | "transcripts" | "sources">,
) {
  const rows: TopicEvidenceAudit[] = input.topics.map((topic) => {
    const relatedArticles = input.articles.filter(
      (article) => article.topicIds.includes(topic.id) || article.relatedTopicIds.includes(topic.id),
    );
    const relatedDocuments = input.documents.filter((document) => document.topicIds.includes(topic.id));
    const relatedTranscripts = input.transcripts.filter((transcript) => transcript.topicIds.includes(topic.id));
    const pubmedCount = relatedArticles.filter((article) => isPubmedRecord(article, input.sources)).length;
    const creatorSourceCount = getCreatorCoverageRecordCounts([
      ...relatedArticles,
      ...relatedDocuments,
      ...relatedTranscripts,
    ]);
    const totalReadingCount = relatedArticles.length + relatedDocuments.length + relatedTranscripts.length;

    const missing: string[] = [];
    if (pubmedCount < TOPIC_EVIDENCE_MINIMUMS.pubmedCount) missing.push("PubMed coverage");
    if (relatedArticles.length < TOPIC_EVIDENCE_MINIMUMS.articleCount) missing.push("Article coverage");
    if (relatedTranscripts.length < TOPIC_EVIDENCE_MINIMUMS.transcriptCount) missing.push("Transcript coverage");
    if (creatorSourceCount < TOPIC_EVIDENCE_MINIMUMS.creatorSourceCount) missing.push("Creator coverage");
    if (totalReadingCount < TOPIC_EVIDENCE_MINIMUMS.totalReadingCount) missing.push("Overall reading depth");
    if (topic.relatedPeptideIds.length < 2) missing.push("Compound crosslinks");
    if (!hasMeaningfulText(topic.description)) missing.push("Topic framing");

    const checks = [
      pubmedCount >= TOPIC_EVIDENCE_MINIMUMS.pubmedCount,
      relatedArticles.length >= TOPIC_EVIDENCE_MINIMUMS.articleCount,
      relatedTranscripts.length >= TOPIC_EVIDENCE_MINIMUMS.transcriptCount,
      creatorSourceCount >= TOPIC_EVIDENCE_MINIMUMS.creatorSourceCount,
      totalReadingCount >= TOPIC_EVIDENCE_MINIMUMS.totalReadingCount,
      topic.relatedPeptideIds.length >= 2,
      hasMeaningfulText(topic.description),
    ];
    const score = getCheckScore(checks);

    return {
      topicId: topic.id,
      slug: topic.slug,
      name: topic.name,
      featured: topic.featured,
      status: getAuditStatus(score, missing.length),
      score,
      minimums: TOPIC_EVIDENCE_MINIMUMS,
      relatedCompoundCount: topic.relatedPeptideIds.length,
      articleCount: relatedArticles.length,
      documentCount: relatedDocuments.length,
      transcriptCount: relatedTranscripts.length,
      creatorSourceCount,
      pubmedCount,
      totalReadingCount,
      missing,
    };
  });

  return sortAuditRowsByPriority(rows);
}

function buildCreatorEvidenceAudit(
  input: Pick<CatalogInput, "sources" | "articles" | "documents" | "transcripts">,
) {
  const rows = PUBLIC_CREATOR_SOURCE_IDS.map((sourceId): CreatorEvidenceAudit | null => {
    const source = input.sources.find((item) => item.id === sourceId);
    if (!source) return null;

    const articles = input.articles.filter((article) => article.sourceId === sourceId);
    const documents = input.documents.filter((document) => document.sourceId === sourceId);
    const transcripts = input.transcripts.filter((transcript) => transcript.sourceId === sourceId);
    const totalReadingCount = articles.length + documents.length + transcripts.length;
    const linkedCompoundCount = getUniqueCount([
      ...articles.flatMap((article) => article.relatedPeptideIds),
      ...transcripts.flatMap((transcript) => transcript.relatedPeptideIds),
    ]);
    const linkedTopicCount = getUniqueCount([
      ...articles.flatMap((article) => article.topicIds),
      ...articles.flatMap((article) => article.relatedTopicIds),
      ...documents.flatMap((document) => document.topicIds),
      ...transcripts.flatMap((transcript) => transcript.topicIds),
    ]);
    const latestImportedAt = [articles, documents, transcripts]
      .flat()
      .map((record) => record.importMeta?.fetchedAt)
      .filter((value): value is string => Boolean(value))
      .sort((left, right) => right.localeCompare(left))[0];
    const latestUpdatedAt = [articles, documents, transcripts]
      .flat()
      .map((record) => record.updatedAt)
      .filter(Boolean)
      .sort((left, right) => right.localeCompare(left))[0];

    const targetTranscriptCount = source.type === "youtube-channel" ? 2 : 0;
    const targetReadingCount = source.type === "youtube-channel" ? 3 : 2;
    const missing: string[] = [];
    if (totalReadingCount < targetReadingCount) missing.push("Overall reading depth");
    if (source.type === "youtube-channel" && transcripts.length < targetTranscriptCount) {
      missing.push("Transcript depth");
    }
    if (linkedCompoundCount < 2) missing.push("Compound coverage");
    if (linkedTopicCount < 1) missing.push("Topic coverage");
    if (!latestImportedAt && !latestUpdatedAt) missing.push("Freshness signal");

    const checks = [
      totalReadingCount >= targetReadingCount,
      source.type === "youtube-channel" ? transcripts.length >= targetTranscriptCount : true,
      linkedCompoundCount >= 2,
      linkedTopicCount >= 1,
      Boolean(latestImportedAt || latestUpdatedAt),
    ];
    const score = getCheckScore(checks);

    return {
      sourceId: source.id,
      slug: source.slug,
      name: source.name,
      status: getAuditStatus(score, missing.length),
      score,
      articleCount: articles.length,
      documentCount: documents.length,
      transcriptCount: transcripts.length,
      totalReadingCount,
      linkedCompoundCount,
      linkedTopicCount,
      latestImportedAt,
      latestUpdatedAt,
      missing,
    };
  }).filter((row): row is CreatorEvidenceAudit => row !== null);

  return sortAuditRowsByPriority(rows);
}

export function getEvidenceAuditReport(
  input: Pick<
    CatalogInput,
    "peptides" | "topics" | "sources" | "articles" | "documents" | "transcripts" | "vendorProducts" | "sourceCitations"
  >,
) {
  const cached = evidenceAuditReportCache.get(input);
  if (cached) return cached;

  const compounds = buildCompoundEvidenceAudit(input);
  const topics = buildTopicEvidenceAudit(input);
  const creators = buildCreatorEvidenceAudit(input);

  const report: EvidenceAuditReport = {
    compounds,
    topics,
    creators,
    summary: {
      compoundsScopedOut: input.peptides.length - compounds.length,
      compoundsComplete: compounds.filter((item) => item.status === "complete").length,
      compoundsPartial: compounds.filter((item) => item.status === "partial").length,
      compoundsThin: compounds.filter((item) => item.status === "thin").length,
      topicsComplete: topics.filter((item) => item.status === "complete").length,
      topicsPartial: topics.filter((item) => item.status === "partial").length,
      topicsThin: topics.filter((item) => item.status === "thin").length,
      creatorsComplete: creators.filter((item) => item.status === "complete").length,
      creatorsPartial: creators.filter((item) => item.status === "partial").length,
      creatorsThin: creators.filter((item) => item.status === "thin").length,
    },
    queues: {
      compoundsMissingPubmed: compounds.filter((item) => item.pubmedCount < item.minimums.pubmedCount),
      compoundsMissingArticles: compounds.filter((item) => item.articleCount < item.minimums.articleCount),
      compoundsMissingTranscripts: compounds.filter((item) => item.transcriptCount < item.minimums.transcriptCount),
      compoundsMissingCreatorCoverage: compounds.filter(
        (item) => item.creatorSourceCount < item.minimums.creatorSourceCount,
      ),
      compoundsMissingStructuralDepth: compounds.filter(
        (item) =>
          !item.hasPharmacokinetics ||
          !item.hasUseCaseDepth ||
          !item.hasRiskCoverage ||
          !item.hasStorageReconstitution ||
          !item.hasEvidenceConfidenceLanguage ||
          !item.hasGuide ||
          !item.hasDoseGuides ||
          !item.hasMedicalDisclaimer ||
          !item.hasVendorCoverage,
      ),
      compoundsMissingSystemRelevance: compounds.filter(
        (item) =>
          !item.hasBloodworkRelevance &&
          !item.hasEndocrineRelevance &&
          !item.hasFertilityRelevance &&
          !item.hasTrainingRelevance &&
          !item.hasRecoveryRelevance &&
          !item.hasCognitionRelevance,
      ),
      compoundsBelowStandard: compounds.filter((item) => item.status !== "complete"),
      topicsBelowStandard: topics.filter((item) => item.status !== "complete"),
      creatorsBelowStandard: creators.filter((item) => item.status !== "complete"),
    },
  };

  evidenceAuditReportCache.set(input, report);
  return report;
}
