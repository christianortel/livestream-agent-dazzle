export type VaultEntityType =
  | "peptide"
  | "vendor"
  | "category"
  | "topic"
  | "source"
  | "article"
  | "document"
  | "transcript"
  | "note";

export type SourceType =
  | "faq"
  | "website"
  | "article-library"
  | "document-library"
  | "literature-index"
  | "community"
  | "pdf"
  | "transcript"
  | "youtube-channel"
  | "organization"
  | "clinic"
  | "research-material-site"
  | "personal-notes";

export type ContentMode =
  | "articles"
  | "abstracts"
  | "faq"
  | "pdfs"
  | "transcripts"
  | "community-posts"
  | "product-catalog"
  | "treatments"
  | "notes";

export type EvidenceStyle =
  | "editorial"
  | "anecdotal"
  | "educational"
  | "commercial"
  | "mixed";

export type ChatScope =
  | "all"
  | "peptides"
  | "articles"
  | "documents"
  | "transcripts"
  | "notes"
  | "selected-sources";

export type AnswerStyle =
  | "strict-source"
  | "synthesized-summary"
  | "my-notes-only";

export type EvidenceStatus =
  | "grounded"
  | "weak"
  | "insufficient"
  | "synthesized-from-grounded";

export type IngestionAdapter =
  | "pubmed"
  | "reddit"
  | "wordpress"
  | "youtube-transcripts"
  | "workspace-files";

export type IngestionJobStatus =
  | "draft"
  | "ready"
  | "running"
  | "completed"
  | "failed";

export interface Reference {
  label: string;
  url: string;
  type: string;
}

export interface SourceCitation {
  id: string;
  sourceId: string;
  entityType: VaultEntityType;
  entityId: string;
  label: string;
  url?: string;
  section?: string;
  excerpt: string;
  page?: number;
  pageEnd?: number;
  timestamp?: string;
  createdAt: string;
}

export interface QuickFact {
  label: string;
  value: string;
}

export interface ImportMeta {
  sourceSite: string;
  fetchedAt: string;
  listUrl?: string;
  detailUrl?: string;
  fieldOrigins?: Record<string, string>;
  attributes?: Record<string, string>;
  bundleId?: string;
  bundleLabel?: string;
  packId?: string;
  packLabel?: string;
  packTags?: string[];
  notes?: string;
}

export interface ChemicalProfile {
  iupacName?: string;
  molecularMass?: string;
  chemicalFormula?: string;
  structureImageUrl?: string;
  notes?: string;
}

export interface PeptipediaEnrichmentRecord {
  peptideId: string;
  matchedName: string;
  matchedAliases: string[];
  sequence?: string;
  activities: string[];
  descriptors: Record<string, string>;
  externalLinks: {
    label: string;
    url: string;
  }[];
  confidence: number;
  sourceAttribution: {
    source: string;
    url?: string;
    license?: string;
    note?: string;
  };
}

export interface PeptideSideEffect {
  id: string;
  name: string;
  description?: string;
  severityLevel: string;
  frequency: string;
  category: string;
  protocolLikelihood?: string;
  protocolNotes?: string;
  colorBg?: string;
  colorText?: string;
  icon?: string;
}

export interface PeptideSchedule {
  id: string;
  name: string;
  frequency: string;
  timing?: string;
  duration?: string;
  instructions?: string;
  colorBg?: string;
  colorText?: string;
  icon?: string;
}

export interface PeptideDoseOption {
  id: string;
  name: string;
  amount: number;
  unit: string;
  severityLevel: string;
  description?: string;
  notes?: string;
  isRequired?: boolean;
  isDefault?: boolean;
  sortOrder: number;
  schedule: PeptideSchedule;
  sideEffects: PeptideSideEffect[];
}

export interface PeptideDoseGuide {
  id: string;
  name?: string;
  description?: string;
  administrationMethod: {
    id: string;
    name: string;
    description?: string;
    icon?: string;
    colorBg?: string;
    colorText?: string;
    sortOrder?: number;
  };
  recommended: boolean;
  sortOrder: number;
  dosageOptions: PeptideDoseOption[];
}

export interface PeptideResearchIndication {
  label: string;
  status: string;
  note?: string;
}

export interface PeptideReconstitutionStep {
  id: string;
  title: string;
  detail: string;
}

export interface PeptidePharmacokineticPoint {
  hour: number;
  relativeLevel: number;
}

export interface PeptidePharmacokineticProfile {
  peak: string;
  halfLife: string;
  clearance: string;
  window: string;
  points: PeptidePharmacokineticPoint[];
  referenceLabel?: string;
  referenceUrl?: string;
}

export interface PeptideCompoundGuide {
  storage: QuickFact[];
  protocolFacts: QuickFact[];
  researchIndications?: PeptideResearchIndication[];
  reconstitutionSteps?: PeptideReconstitutionStep[];
  pharmacokinetics?: PeptidePharmacokineticProfile;
}

export interface PeptideCompound {
  id: string;
  slug: string;
  name: string;
  aliases: string[];
  summary: string;
  overview: string;
  mechanism: string;
  sequence?: string;
  categoryIds: string[];
  topicIds: string[];
  tagIds: string[];
  researchApplications: string[];
  relatedPeptideIds: string[];
  sourceIds: string[];
  references: Reference[];
  quickFacts: QuickFact[];
  chemicalProfile?: ChemicalProfile;
  peptipediaEnrichment?: PeptipediaEnrichmentRecord;
  potentialResearchFields?: string[];
  doseGuides?: PeptideDoseGuide[];
  compoundGuide?: PeptideCompoundGuide;
  vendorIds?: string[];
  medicalDisclaimer?: string;
  importMeta?: ImportMeta;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  featured: boolean;
}

export interface Topic {
  id: string;
  slug: string;
  name: string;
  description: string;
  tags: string[];
  relatedPeptideIds: string[];
  relatedArticleIds: string[];
  relatedDocumentIds: string[];
  relatedTranscriptIds: string[];
  featured: boolean;
}

export interface Source {
  id: string;
  slug: string;
  name: string;
  type: SourceType;
  baseUrl?: string;
  description: string;
  shortDescription: string;
  contentModes: ContentMode[];
  tags: string[];
  trustLevel: string;
  evidenceStyle: EvidenceStyle;
  notes: string;
  featured: boolean;
  logoUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Vendor {
  id: string;
  slug: string;
  name: string;
  description: string;
  shortDescription: string;
  websiteUrl?: string;
  logoUrl?: string;
  accentColor?: string;
  accentBackground?: string;
  icon?: string;
  peptideCount: number;
  categories: string[];
  ratings: {
    quality?: number;
    affordability?: number;
    shipping?: number;
    service?: number;
  };
  contact: {
    label: string;
    value: string;
    url?: string;
  }[];
  couponCodes: string[];
  sourceId?: string;
  importMeta?: ImportMeta;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VendorProduct {
  id: string;
  vendorId: string;
  peptideId: string;
  slug: string;
  name: string;
  productUrl: string;
  imageUrl?: string;
  price?: string;
  purity?: string;
  weight?: string;
  stockStatus?: string;
  aliasHints?: string[];
  certificateUrl?: string;
  couponCode?: string;
  importMeta?: ImportMeta;
  createdAt: string;
  updatedAt: string;
}

export interface VendorImportUnresolvedProduct {
  vendorId: string;
  slug: string;
  name: string;
  productUrl: string;
  imageUrl?: string;
  price?: string;
  purity?: string;
  weight?: string;
  stockStatus?: string;
  aliasHints: string[];
  classification?: string;
  notes?: string;
  capturedAt: string;
}

export interface VendorImportBundle {
  vendor: string;
  sourceSite: string;
  fetchedAt: string;
  runNotes: string[];
  vendors: Vendor[];
  vendorProducts: VendorProduct[];
  unresolvedProducts: VendorImportUnresolvedProduct[];
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  sourceId: string;
  sourceSite: string;
  author: string;
  url?: string;
  publishedAt?: string;
  tags: string[];
  categoryIds: string[];
  topicIds: string[];
  summary: string;
  excerpt: string;
  bodyText: string;
  relatedPeptideIds: string[];
  relatedTopicIds: string[];
  importMeta?: ImportMeta;
  createdAt: string;
  updatedAt: string;
}

export interface Document {
  id: string;
  slug: string;
  title: string;
  sourceId: string;
  sourceType: SourceType;
  fileName: string;
  mimeType: string;
  localPath?: string;
  pageCount?: number;
  extractedText: string;
  summary: string;
  tags: string[];
  categoryIds: string[];
  topicIds: string[];
  relatedEntityIds: string[];
  importMeta?: ImportMeta;
  createdAt: string;
  updatedAt: string;
}

export interface Transcript {
  id: string;
  slug: string;
  title: string;
  sourceId: string;
  platform: string;
  sourceUrl?: string;
  channelName: string;
  publishedAt?: string;
  transcriptText: string;
  summary: string;
  tags: string[];
  topicIds: string[];
  relatedPeptideIds: string[];
  importMeta?: ImportMeta;
  createdAt: string;
  updatedAt: string;
}

export type EvidenceAuditStatus = "complete" | "partial" | "thin";

export interface EvidenceMinimumStandard {
  pubmedCount: number;
  articleCount: number;
  transcriptCount: number;
  creatorSourceCount: number;
  totalReadingCount: number;
}

export interface CompoundEvidenceAudit {
  peptideId: string;
  slug: string;
  name: string;
  featured: boolean;
  status: EvidenceAuditStatus;
  score: number;
  minimums: EvidenceMinimumStandard;
  pubmedCount: number;
  articleCount: number;
  documentCount: number;
  transcriptCount: number;
  creatorSourceCount: number;
  totalReadingCount: number;
  relatedTopicCount: number;
  citationCount: number;
  hasPharmacokinetics: boolean;
  hasUseCaseDepth: boolean;
  hasRiskCoverage: boolean;
  hasStorageReconstitution: boolean;
  hasEvidenceConfidenceLanguage: boolean;
  hasGuide: boolean;
  hasDoseGuides: boolean;
  hasVendorCoverage: boolean;
  vendorContextMode: "direct-product" | "inherited-context" | "missing" | "not-applicable";
  hasMedicalDisclaimer: boolean;
  hasBloodworkRelevance: boolean;
  hasEndocrineRelevance: boolean;
  hasFertilityRelevance: boolean;
  hasTrainingRelevance: boolean;
  hasRecoveryRelevance: boolean;
  hasCognitionRelevance: boolean;
  missing: string[];
}

export interface TopicEvidenceAudit {
  topicId: string;
  slug: string;
  name: string;
  featured: boolean;
  status: EvidenceAuditStatus;
  score: number;
  minimums: EvidenceMinimumStandard;
  relatedCompoundCount: number;
  articleCount: number;
  documentCount: number;
  transcriptCount: number;
  creatorSourceCount: number;
  pubmedCount: number;
  totalReadingCount: number;
  missing: string[];
}

export interface CreatorEvidenceAudit {
  sourceId: string;
  slug: string;
  name: string;
  status: EvidenceAuditStatus;
  score: number;
  articleCount: number;
  documentCount: number;
  transcriptCount: number;
  totalReadingCount: number;
  linkedCompoundCount: number;
  linkedTopicCount: number;
  latestImportedAt?: string;
  latestUpdatedAt?: string;
  missing: string[];
}

export interface EvidenceAuditReport {
  compounds: CompoundEvidenceAudit[];
  topics: TopicEvidenceAudit[];
  creators: CreatorEvidenceAudit[];
  summary: {
    compoundsScopedOut: number;
    compoundsComplete: number;
    compoundsPartial: number;
    compoundsThin: number;
    topicsComplete: number;
    topicsPartial: number;
    topicsThin: number;
    creatorsComplete: number;
    creatorsPartial: number;
    creatorsThin: number;
  };
  queues: {
    compoundsMissingPubmed: CompoundEvidenceAudit[];
    compoundsMissingArticles: CompoundEvidenceAudit[];
    compoundsMissingTranscripts: CompoundEvidenceAudit[];
    compoundsMissingCreatorCoverage: CompoundEvidenceAudit[];
    compoundsMissingStructuralDepth: CompoundEvidenceAudit[];
    compoundsMissingSystemRelevance: CompoundEvidenceAudit[];
    compoundsBelowStandard: CompoundEvidenceAudit[];
    topicsBelowStandard: TopicEvidenceAudit[];
    creatorsBelowStandard: CreatorEvidenceAudit[];
  };
}

export interface UserNote {
  id: string;
  entityType: VaultEntityType;
  entityId: string;
  title: string;
  body: string;
  tags: string[];
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Favorite {
  id: string;
  entityType: VaultEntityType;
  entityId: string;
  createdAt: string;
}

export interface ChatCitation {
  entityType: VaultEntityType;
  entityId: string;
  label: string;
  sourceId?: string;
  excerpt: string;
  url?: string;
  section?: string;
  page?: number;
  pageEnd?: number;
  timestamp?: string;
  provenance?: "citation" | "fallback-chunk";
}

export interface AssistantCitationGroup {
  id: string;
  entityType: VaultEntityType;
  entityId: string;
  sourceId?: string;
  label: string;
  excerpt: string;
  url?: string;
  section?: string;
  page?: number;
  pageEnd?: number;
  timestamp?: string;
  provenance: "citation" | "fallback-chunk";
  hitCount: number;
  originLabel: string;
  confidenceTier: "high" | "medium" | "low";
  confidenceLabel: string;
}

export interface ChatSession {
  id: string;
  title: string;
  scope: ChatScope;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  role: "user" | "assistant" | "system";
  content: string;
  citations: ChatCitation[];
  meta?: {
    confidence?: number;
    scopeLabel?: string;
    searchedCorpora?: string[];
    provider?: string;
    evidenceStatus?: EvidenceStatus;
    hitCount?: number;
    selectedPackId?: string;
    selectedSourceIds?: string[];
    usedCompanionSynthesis?: boolean;
    retrievalWarnings?: string[];
    providerError?: string;
    citationGroups?: AssistantCitationGroup[];
    guardrailMode?: "standard" | "medical-educational";
    sourcePriorityMode?: "explicit-source-order";
    sourcePrioritySummary?: string[];
  };
  createdAt: string;
}

export interface RecentView {
  id: string;
  entityType: VaultEntityType;
  entityId: string;
  title: string;
  slug?: string;
  viewedAt: string;
}

export interface CalculatorHistoryEntry {
  id: string;
  calculatorType: string;
  label: string;
  input: Record<string, number | string>;
  result: string;
  createdAt: string;
}

export interface SavedVial {
  id: string;
  label: string;
  syringeType: "units" | "ml";
  syringeSize: number;
  peptideAmount: number;
  peptideUnit: "mcg" | "mg" | "iu";
  bacWaterMl: number;
  desiredAmount: number;
  desiredUnit: "mcg" | "mg" | "iu";
  drawAmount: number;
  drawUnitLabel: string;
  dosagePerUnit: number;
  vialUses: number;
  createdAt: string;
  updatedAt: string;
}

export interface AppSetting<T = unknown> {
  key: string;
  value: T;
  updatedAt: string;
}

export interface SourceMixItem {
  label: string;
  value: number;
  color: string;
}

export interface ImportPayload {
  peptides?: PeptideCompound[];
  categories?: Category[];
  vendors?: Vendor[];
  vendorProducts?: VendorProduct[];
  sourceCitations?: SourceCitation[];
  articles?: Article[];
  documents?: Document[];
  transcripts?: Transcript[];
  topics?: Topic[];
  sources?: Source[];
  notes?: UserNote[];
  favorites?: Favorite[];
  ingestionJobs?: IngestionJob[];
  savedVials?: SavedVial[];
}

export interface IngestionJob {
  id: string;
  name: string;
  adapter: IngestionAdapter;
  sourceId?: string;
  query?: string;
  target?: string;
  status: IngestionJobStatus;
  notes?: string;
  config: Record<string, string | number | boolean>;
  lastRunAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GeneratedImportBundle {
  id: string;
  label: string;
  adapter: IngestionAdapter;
  sourceId?: string;
  query?: string;
  createdAt: string;
  recordCounts: {
    articles: number;
    documents: number;
    transcripts: number;
    sourceCitations: number;
  };
  packSummary?: {
    bundleCount: number;
    description?: string;
    bundleIds?: string[];
    tags?: string[];
    sourceBreakdown: Array<{
      sourceId: string;
      label: string;
      articles: number;
      documents: number;
      transcripts: number;
      sourceCitations: number;
    }>;
  };
  href: string;
}

export interface SearchResult {
  id: string;
  entityType: VaultEntityType | "workspace";
  title: string;
  subtitle: string;
  href: string;
  matchText: string;
  tags: string[];
  searchTerms?: string[];
  packLabel?: string;
  packTags?: string[];
  score: number;
}

export interface RetrievalChunk {
  id: string;
  entityType: VaultEntityType;
  entityId: string;
  sourceId?: string;
  packId?: string;
  packLabel?: string;
  title: string;
  content: string;
  tags: string[];
  chunkKind?: "citation" | "fallback-chunk";
  citation?: ChatCitation;
}

export interface RetrievalResult {
  answer: string;
  citations: ChatCitation[];
  confidence: number;
  evidenceStatus: EvidenceStatus;
  hitCount: number;
  scopeLabel: string;
  searchedCorpora: string[];
  passages?: string[];
  selectedPackId?: string;
  selectedSourceIds?: string[];
  usedCompanionSynthesis?: boolean;
  retrievalWarnings?: string[];
  provider?: string;
  providerError?: string;
  fallbackActive?: boolean;
  fallbackKind?: "provider-error" | "mock-only";
  citationGroups?: AssistantCitationGroup[];
  guardrailMode?: "standard" | "medical-educational";
  sourcePriorityMode?: "explicit-source-order";
  sourcePrioritySummary?: string[];
}

export interface CreatorRefreshScheduleItem {
  presetId: string;
  label: string;
  description: string;
  sourceIds: string[];
  sourceNames: string[];
  cadenceDays: number;
  lastScheduledAt: string | null;
  nextDueAt: string;
  dueStatus: "unscheduled" | "due-now" | "scheduled";
  daysOverdue: number;
  priorityScore?: number;
  runbookLabel: string;
}

export interface CreatorRefreshScheduleSnapshot {
  enabled: boolean;
  generatedAt: string | null;
  nextScheduledRunAt: string | null;
  batchSize: number;
  totalTrackedPresets: number;
  items: CreatorRefreshScheduleItem[];
}

export interface CompanionHealth {
  ok: boolean;
  provider: {
    mode: "mock" | "ollama" | "openai-compatible";
    configured: boolean;
    model?: string;
    timeoutMs?: number;
  };
  tools: {
    ytDlp: boolean;
    sharedAnalytics?: boolean;
  };
}
