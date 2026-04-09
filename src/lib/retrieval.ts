import Fuse, { type FuseResult } from "fuse.js";
import type {
  AnswerStyle,
  Article,
  ChatCitation,
  ChatScope,
  Document,
  PeptideCompound,
  RetrievalChunk,
  RetrievalResult,
  Source,
  Transcript,
  UserNote,
  SourceCitation,
} from "@/types/models";

interface RetrievalInput {
  peptides: PeptideCompound[];
  articles: Article[];
  documents: Document[];
  transcripts: Transcript[];
  notes: UserNote[];
  sources: Source[];
  sourceCitations: SourceCitation[];
}

interface RetrievalOptions {
  query: string;
  scope: ChatScope;
  answerStyle: AnswerStyle;
  selectedSourceIds: string[];
  selectedPackId?: string;
}

interface RankedRetrieval {
  chunks: RetrievalChunk[];
  scopeLabel: string;
  searchedCorpora: string[];
}

const MAX_SEARCH_HITS = 16;
const MAX_FINAL_HITS = 5;
const MAX_HITS_PER_ENTITY = 2;
const WEAK_CONFIDENCE_THRESHOLD = 0.36;
const SOURCE_TYPE_PRIORITY: Record<Source["type"], number> = {
  "literature-index": 60,
  "document-library": 54,
  pdf: 52,
  "article-library": 48,
  transcript: 42,
  website: 38,
  organization: 38,
  clinic: 36,
  faq: 34,
  "personal-notes": 32,
  "youtube-channel": 24,
  community: 16,
  "research-material-site": 12,
};
const EVIDENCE_STYLE_PRIORITY: Record<Source["evidenceStyle"], number> = {
  educational: 26,
  editorial: 20,
  mixed: 16,
  anecdotal: 8,
  commercial: 3,
};
const ENTITY_TYPE_PRIORITY: Record<RetrievalChunk["entityType"], number> = {
  document: 12,
  article: 10,
  transcript: 6,
  peptide: 4,
  note: 2,
  vendor: 0,
  category: 0,
  topic: 0,
  source: 0,
};
const SOURCE_PRIORITY_SUMMARY = [
  "Citation-backed literature and educational documents rank before broader fallback passages.",
  "Educational articles rank ahead of creator transcripts when query similarity is close.",
  "Community and commercial sources rank later unless the active scope forces them.",
] as const;
const MEDICAL_GUARDRAIL_PATTERNS = [
  /\bshould i\b/i,
  /\bwhat should i do\b/i,
  /\bdiagnos(?:e|is|ing)\b/i,
  /\btreat(?:ment|ing)?\b/i,
  /\bcure\b/i,
  /\bprescrib(?:e|ing)\b/i,
  /\bdose|dosage|protocol|cycle|stack|pct\b/i,
  /\binject|injection|mg\b|mcg\b|\biu\b/i,
  /\bbloodwork|labs?|estradiol|estrogen|fertility|thyroid|insulin|glucose\b/i,
  /\bside effect|gyno|blood pressure|cholesterol|liver|kidney\b/i,
];

function getMedicalGuardrailState(query: string) {
  const active = MEDICAL_GUARDRAIL_PATTERNS.some((pattern) => pattern.test(query));
  if (!active) {
    return {
      active: false,
      mode: "standard" as const,
      warning: null,
      suffix: null,
    };
  }

  return {
    active: true,
    mode: "medical-educational" as const,
    warning:
      "Educational only, not medical advice or a personal dosing, treatment, or diagnostic recommendation.",
    suffix:
      " Guardrail: Educational only, not medical advice or a personal dosing, treatment, or diagnostic recommendation.",
  };
}

function getSourcePriorityScore(
  chunk: RetrievalChunk,
  sourceById: Map<string, Source>,
) {
  const source = chunk.sourceId ? sourceById.get(chunk.sourceId) : undefined;
  const chunkPriority = chunk.chunkKind === "citation" ? 35 : 0;
  const sourceTypePriority = source ? SOURCE_TYPE_PRIORITY[source.type] ?? 0 : 0;
  const evidenceStylePriority = source ? EVIDENCE_STYLE_PRIORITY[source.evidenceStyle] ?? 0 : 0;
  const entityPriority = ENTITY_TYPE_PRIORITY[chunk.entityType] ?? 0;
  return chunkPriority + sourceTypePriority + evidenceStylePriority + entityPriority;
}

function getCitationOriginLabel(entityType: ChatCitation["entityType"]) {
  if (entityType === "article") return "Article";
  if (entityType === "document") return "Guide";
  if (entityType === "transcript") return "Transcript";
  if (entityType === "peptide") return "Compound";
  if (entityType === "note") return "Note";
  return entityType;
}

function getCitationConfidenceTier(citation: ChatCitation, hitCount: number) {
  let score = 0;

  if (citation.provenance === "citation") score += 2;
  if (citation.sourceId) score += 1;
  if (citation.section || citation.page || citation.timestamp) score += 1;
  if (hitCount >= 2) score += 1;

  if (score >= 4) {
    return {
      tier: "high" as const,
      label: "High confidence citation",
    };
  }

  if (score >= 2) {
    return {
      tier: "medium" as const,
      label: "Moderate confidence citation",
    };
  }

  return {
    tier: "low" as const,
    label: "Low confidence citation",
  };
}

function buildCitationGroups(citations: ChatCitation[]) {
  const grouped = new Map<string, NonNullable<RetrievalResult["citationGroups"]>[number]>();

  for (const citation of citations) {
    const key = [
      citation.entityType,
      citation.entityId,
      citation.label,
      citation.section ?? "",
      citation.page ?? "",
      citation.pageEnd ?? "",
      citation.timestamp ?? "",
      citation.provenance ?? "",
      citation.excerpt,
    ].join("|");
    const existing = grouped.get(key);
    if (existing) {
      existing.hitCount += 1;
      const confidence = getCitationConfidenceTier(citation, existing.hitCount);
      existing.confidenceTier = confidence.tier;
      existing.confidenceLabel = confidence.label;
      continue;
    }

    const confidence = getCitationConfidenceTier(citation, 1);
    grouped.set(key, {
      id: key,
      entityType: citation.entityType,
      entityId: citation.entityId,
      sourceId: citation.sourceId,
      label: citation.label,
      excerpt: citation.excerpt,
      url: citation.url,
      section: citation.section,
      page: citation.page,
      pageEnd: citation.pageEnd,
      timestamp: citation.timestamp,
      provenance: citation.provenance ?? "fallback-chunk",
      hitCount: 1,
      originLabel: getCitationOriginLabel(citation.entityType),
      confidenceTier: confidence.tier,
      confidenceLabel: confidence.label,
    });
  }

  return [...grouped.values()];
}

export function buildRetrievalChunks(input: RetrievalInput): RetrievalChunk[] {
  const citationByEntity = new Map<string, SourceCitation[]>();
  for (const citation of input.sourceCitations) {
    const key = `${citation.entityType}:${citation.entityId}`;
    const current = citationByEntity.get(key) ?? [];
    current.push(citation);
    citationByEntity.set(key, current);
  }

  const peptideChunks: RetrievalChunk[] = input.peptides.map((item) => {
      const enrichment = item.peptipediaEnrichment;
      const enrichmentDescriptors = enrichment
        ? Object.entries(enrichment.descriptors)
            .map(([label, value]) => `${label}: ${value}`)
            .join(". ")
        : "";
      const enrichmentActivities = enrichment?.activities.length
        ? `Activities: ${enrichment.activities.join(", ")}.`
        : "";
      const enrichmentSequence = enrichment?.sequence ? `Sequence: ${enrichment.sequence}.` : "";
      const enrichmentAliases = enrichment?.matchedAliases.length
        ? `Matched aliases: ${enrichment.matchedAliases.join(", ")}.`
        : "";

      return {
        id: `${item.id}-overview`,
        entityType: "peptide" as const,
        entityId: item.id,
        sourceId: item.sourceIds[0],
        title: item.name,
        content: `${item.summary} ${item.overview} ${item.mechanism} ${item.researchApplications.join(". ")} ${enrichmentSequence} ${enrichmentActivities} ${enrichmentDescriptors} ${enrichmentAliases}`.trim(),
        tags: uniqueTags(item.tagIds, enrichment?.activities ?? [], enrichment?.matchedAliases ?? []),
        chunkKind: "fallback-chunk",
      };
    });

  const articleChunks: RetrievalChunk[] = input.articles.flatMap((item): RetrievalChunk[] => {
      const citations = citationByEntity.get(`article:${item.id}`) ?? [];
      if (citations.length) {
        return citations.map((citation, index) => ({
          id: `${item.id}-citation-${index + 1}`,
          entityType: "article" as const,
          entityId: item.id,
          sourceId: item.sourceId,
          packId: item.importMeta?.packId,
          packLabel: item.importMeta?.packLabel,
          title: citation.label,
          content: `${item.title} ${citation.section ?? ""} ${citation.excerpt}`,
          tags: item.tags,
          chunkKind: "citation",
          citation: {
            entityType: "article" as const,
            entityId: item.id,
            sourceId: item.sourceId,
            label: citation.label,
            excerpt: citation.excerpt,
            url: citation.url,
            section: citation.section,
            page: citation.page,
            pageEnd: citation.pageEnd,
            timestamp: citation.timestamp,
            provenance: "citation",
          },
        }));
      }
      return [{
        id: `${item.id}-body`,
        entityType: "article" as const,
        entityId: item.id,
        sourceId: item.sourceId,
        packId: item.importMeta?.packId,
        packLabel: item.importMeta?.packLabel,
        title: item.title,
        content: `${item.summary} ${item.excerpt} ${item.bodyText}`,
        tags: item.tags,
        chunkKind: "fallback-chunk",
      }];
    });

  const documentChunks: RetrievalChunk[] = input.documents.flatMap((item): RetrievalChunk[] => {
      const citations = citationByEntity.get(`document:${item.id}`) ?? [];
      if (citations.length) {
        return citations.map((citation, index) => ({
          id: `${item.id}-citation-${index + 1}`,
          entityType: "document" as const,
          entityId: item.id,
          sourceId: item.sourceId,
          packId: item.importMeta?.packId,
          packLabel: item.importMeta?.packLabel,
          title: citation.label,
          content: `${item.title} ${citation.section ?? ""} ${citation.excerpt}`,
          tags: item.tags,
          chunkKind: "citation",
          citation: {
            entityType: "document" as const,
            entityId: item.id,
            sourceId: item.sourceId,
            label: citation.label,
            excerpt: citation.excerpt,
            url: citation.url,
            section: citation.section,
            page: citation.page,
            pageEnd: citation.pageEnd,
            timestamp: citation.timestamp,
            provenance: "citation",
          },
        }));
      }
      return chunkLongText({
        id: item.id,
        entityType: "document",
        entityId: item.id,
        sourceId: item.sourceId,
        packId: item.importMeta?.packId,
        packLabel: item.importMeta?.packLabel,
        title: item.title,
        content: `${item.summary} ${item.extractedText}`,
        tags: item.tags,
      });
    });

  const transcriptChunks: RetrievalChunk[] = input.transcripts.flatMap((item): RetrievalChunk[] => {
      const citations = citationByEntity.get(`transcript:${item.id}`) ?? [];
      if (citations.length) {
        return citations.map((citation, index) => ({
          id: `${item.id}-citation-${index + 1}`,
          entityType: "transcript" as const,
          entityId: item.id,
          sourceId: item.sourceId,
          packId: item.importMeta?.packId,
          packLabel: item.importMeta?.packLabel,
          title: citation.label,
          content: `${item.title} ${citation.timestamp ?? ""} ${citation.excerpt}`,
          tags: item.tags,
          chunkKind: "citation",
          citation: {
            entityType: "transcript" as const,
            entityId: item.id,
            sourceId: item.sourceId,
            label: citation.label,
            excerpt: citation.excerpt,
            url: citation.url,
            section: citation.section,
            page: citation.page,
            pageEnd: citation.pageEnd,
            timestamp: citation.timestamp,
            provenance: "citation",
          },
        }));
      }

      return chunkLongText({
        id: `${item.id}-transcript`,
        entityType: "transcript" as const,
        entityId: item.id,
        sourceId: item.sourceId,
        packId: item.importMeta?.packId,
        packLabel: item.importMeta?.packLabel,
        title: item.title,
        content: `${item.summary} ${item.transcriptText}`,
        tags: item.tags,
      });
    });

  const noteChunks: RetrievalChunk[] = input.notes.map((item) => ({
      id: `${item.id}-note`,
      entityType: "note" as const,
      entityId: item.id,
      title: item.title,
      content: item.body,
      tags: item.tags,
      chunkKind: "fallback-chunk",
    }));

  return [
    ...peptideChunks,
    ...articleChunks,
    ...documentChunks,
    ...transcriptChunks,
    ...noteChunks,
  ];
}

function uniqueTags(...groups: string[][]) {
  return [...new Set(groups.flat().filter(Boolean))];
}

export function retrieveGroundedAnswer(
  input: RetrievalInput,
  options: RetrievalOptions,
): RetrievalResult {
  const medicalGuardrail = getMedicalGuardrailState(options.query);
  const ranked = rankRetrievalChunks(input, options);
  const chunks = ranked.chunks;
  const scopeLabel = ranked.scopeLabel;
  const searchedCorpora = ranked.searchedCorpora;
  const hits = searchChunks(chunks, options.query, input.sources);

  if (!hits.length) {
    const retrievalWarnings = ["No evidence matched the current query inside this scope."];
    if (medicalGuardrail.warning) {
      retrievalWarnings.push(medicalGuardrail.warning);
    }
    return {
      answer: `Insufficient evidence in the current scope. Try widening the scope, switching reading lanes or sources, or importing more material before relying on an answer.${medicalGuardrail.suffix ?? ""}`,
      citations: [],
      confidence: medicalGuardrail.active ? 0.08 : 0.1,
      evidenceStatus: "insufficient",
      hitCount: 0,
      scopeLabel,
      searchedCorpora,
      passages: [],
      selectedPackId: options.selectedPackId,
      selectedSourceIds: options.scope === "selected-sources" ? options.selectedSourceIds : [],
      usedCompanionSynthesis: false,
      retrievalWarnings,
      citationGroups: [],
      provider: "local-fallback",
      guardrailMode: medicalGuardrail.mode,
      sourcePriorityMode: "explicit-source-order",
      sourcePrioritySummary: [...SOURCE_PRIORITY_SUMMARY],
    };
  }

  const topHit = hits[0];
  const citationBackedHits = hits.filter((hit) => hit.item.chunkKind === "citation");
  const confidence = Math.max(0.18, Number((1 - (topHit?.score ?? 0.85)).toFixed(2)));
  const evidenceStatus =
    confidence < WEAK_CONFIDENCE_THRESHOLD || citationBackedHits.length === 0
      ? "weak"
      : "grounded";
  const retrievalWarnings: string[] = [];
  if (citationBackedHits.length === 0) {
    retrievalWarnings.push("Using broader fallback passages because no citation-backed excerpt matched.");
  }
  if (confidence < WEAK_CONFIDENCE_THRESHOLD) {
    retrievalWarnings.push("The retrieved evidence is only a weak match for this query.");
  }
  if (medicalGuardrail.warning) {
    retrievalWarnings.push(medicalGuardrail.warning);
  }

  const citations: ChatCitation[] = hits.map((hit) => ({
    entityType: hit.item.citation?.entityType ?? hit.item.entityType,
    entityId: hit.item.citation?.entityId ?? hit.item.entityId,
    sourceId: hit.item.citation?.sourceId ?? hit.item.sourceId,
    label: hit.item.citation?.label ?? hit.item.title,
    excerpt: hit.item.citation?.excerpt ?? hit.item.content.slice(0, 180),
    url: hit.item.citation?.url,
    section: hit.item.citation?.section,
    page: hit.item.citation?.page,
    pageEnd: hit.item.citation?.pageEnd,
    timestamp: hit.item.citation?.timestamp,
    provenance: hit.item.citation?.provenance ?? hit.item.chunkKind ?? "fallback-chunk",
  }));

  const prefix =
    evidenceStatus === "weak"
      ? "Weak-evidence summary:"
      : options.answerStyle === "strict-source"
      ? "Grounded summary:"
      : options.answerStyle === "my-notes-only"
      ? "Notes-backed synthesis:"
      : "Cross-source synthesis:";

  const passages = hits.map((hit) => hit.item.content.split(". ").slice(0, 2).join(". "));

  const answer = `${prefix} ${passages.join(" ")} ${
    evidenceStatus === "weak"
      ? "Treat this as a tentative summary of limited or weakly matched evidence."
      : options.answerStyle === "strict-source"
        ? "Treat this as a scoped summary of retrieved passages rather than a definitive conclusion."
        : "This summary blends the highest-similarity passages in the active scope."
  }${medicalGuardrail.suffix ?? ""}`;

  return {
    answer,
    citations,
    citationGroups: buildCitationGroups(citations),
    confidence: medicalGuardrail.active ? Math.min(confidence, 0.62) : confidence,
    evidenceStatus,
    hitCount: hits.length,
    scopeLabel,
    searchedCorpora,
    passages,
    selectedPackId: options.selectedPackId,
    selectedSourceIds: options.scope === "selected-sources" ? options.selectedSourceIds : [],
    usedCompanionSynthesis: false,
    retrievalWarnings,
    provider: "local-fallback",
    guardrailMode: medicalGuardrail.mode,
    sourcePriorityMode: "explicit-source-order",
    sourcePrioritySummary: [...SOURCE_PRIORITY_SUMMARY],
  };
}

export function rankRetrievalChunks(
  input: RetrievalInput,
  options: RetrievalOptions,
): RankedRetrieval {
  let chunks = buildRetrievalChunks(input);
  let scopeLabel = "All knowledge";
  let searchedCorpora = ["compounds", "articles", "documents", "transcripts", "notes"];

  if (options.scope === "peptides") {
    chunks = chunks.filter((chunk) => chunk.entityType === "peptide");
    scopeLabel = "Peptides only";
    searchedCorpora = ["compounds"];
  } else if (options.scope === "articles") {
    chunks = chunks.filter((chunk) => chunk.entityType === "article");
    scopeLabel = "Articles only";
    searchedCorpora = ["articles"];
  } else if (options.scope === "documents") {
    chunks = chunks.filter((chunk) => chunk.entityType === "document");
    scopeLabel = "Documents only";
    searchedCorpora = ["documents"];
  } else if (options.scope === "transcripts") {
    chunks = chunks.filter((chunk) => chunk.entityType === "transcript");
    scopeLabel = "Transcripts only";
    searchedCorpora = ["transcripts"];
  } else if (options.scope === "notes") {
    chunks = chunks.filter((chunk) => chunk.entityType === "note");
    scopeLabel = "Notes only";
    searchedCorpora = ["notes"];
  } else if (options.scope === "selected-sources") {
    chunks = chunks.filter((chunk) => chunk.sourceId && options.selectedSourceIds.includes(chunk.sourceId));
    const selectedNames = input.sources
      .filter((source) => options.selectedSourceIds.includes(source.id))
      .map((source) => source.name);
    scopeLabel = selectedNames.length ? selectedNames.join(", ") : "Selected sources";
    searchedCorpora = ["filtered sources"];
  }

  if (options.answerStyle === "my-notes-only") {
    chunks = chunks.filter((chunk) => chunk.entityType === "note");
    scopeLabel = "My notes only";
    searchedCorpora = ["notes"];
    return {
      chunks,
      scopeLabel,
      searchedCorpora,
    };
  }

  if (options.selectedPackId) {
    const packLabel =
      input.articles.find((item) => item.importMeta?.packId === options.selectedPackId)?.importMeta?.packLabel ||
      input.documents.find((item) => item.importMeta?.packId === options.selectedPackId)?.importMeta?.packLabel ||
      input.transcripts.find((item) => item.importMeta?.packId === options.selectedPackId)?.importMeta?.packLabel;

    chunks = chunks.filter((chunk) => chunk.packId === options.selectedPackId);
    scopeLabel = packLabel ? `${scopeLabel} / ${packLabel}` : `${scopeLabel} / selected reading lane`;
    searchedCorpora = [...searchedCorpora, "pack-filtered"];
  }

  return {
    chunks,
    scopeLabel,
    searchedCorpora,
  };
}

function searchChunks(chunks: RetrievalChunk[], query: string, sources: Source[]) {
  const fuse = new Fuse(chunks, {
    threshold: 0.38,
    includeScore: true,
    keys: [
      { name: "title", weight: 0.3 },
      { name: "content", weight: 0.5 },
      { name: "tags", weight: 0.2 },
    ],
  });

  return normalizeHits(fuse.search(query).slice(0, MAX_SEARCH_HITS), sources);
}

function chunkLongText(base: Omit<RetrievalChunk, "id"> & { id: string }) {
  const normalized = base.content.replace(/\r/g, "").split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
  if (normalized.length <= 1) {
    return [base];
  }

  const chunks: RetrievalChunk[] = [];
  let buffer = "";
  let index = 0;

  normalized.forEach((part) => {
    const candidate = buffer ? `${buffer}\n\n${part}` : part;
    if (candidate.length > 900 && buffer) {
      index += 1;
      chunks.push({
        ...base,
        id: `${base.id}-chunk-${index}`,
        content: buffer,
        chunkKind: base.chunkKind ?? "fallback-chunk",
      });
      buffer = part;
    } else {
      buffer = candidate;
    }
  });

  if (buffer) {
    index += 1;
    chunks.push({
      ...base,
      id: `${base.id}-chunk-${index}`,
      content: buffer,
      chunkKind: base.chunkKind ?? "fallback-chunk",
    });
  }

  return chunks;
}

function normalizeHits(
  hits: FuseResult<RetrievalChunk>[],
  sources: Source[],
): FuseResult<RetrievalChunk>[] {
  const sourceById = new Map(sources.map((source) => [source.id, source]));
  const entityCounts = new Map<string, number>();
  const deduped = new Map<string, FuseResult<RetrievalChunk>>();

  for (const hit of hits.sort((left, right) => {
    const citationDelta =
      Number(right.item.chunkKind === "citation") - Number(left.item.chunkKind === "citation");
    if (citationDelta !== 0) return citationDelta;
    const sourcePriorityDelta =
      getSourcePriorityScore(right.item, sourceById) - getSourcePriorityScore(left.item, sourceById);
    if (sourcePriorityDelta !== 0) return sourcePriorityDelta;
    return (left.score ?? 1) - (right.score ?? 1);
  })) {
    const entityKey = `${hit.item.entityType}:${hit.item.entityId}`;
    const entityCount = entityCounts.get(entityKey) ?? 0;
    if (entityCount >= MAX_HITS_PER_ENTITY) continue;

    const citation = hit.item.citation;
    const dedupeKey = [
      entityKey,
      citation?.section ?? "",
      citation?.page ?? "",
      citation?.pageEnd ?? "",
      citation?.timestamp ?? "",
      hit.item.content.slice(0, 140),
    ].join("|");
    if (deduped.has(dedupeKey)) continue;

    deduped.set(dedupeKey, hit);
    entityCounts.set(entityKey, entityCount + 1);
    if (deduped.size >= MAX_FINAL_HITS) break;
  }

  return [...deduped.values()];
}
