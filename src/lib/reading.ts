import type { Article, Document, Source, Transcript } from "@/types/models";

function getCitationCount(citationCounts: Map<string, number> | undefined, id: string) {
  return citationCounts?.get(id) ?? 0;
}

function getSourceTypePriority(source?: Source) {
  if (!source) return 0;
  const sourceTypePriority: Record<NonNullable<Source["type"]>, number> = {
    "literature-index": 60,
    "article-library": 50,
    faq: 45,
    clinic: 42,
    "document-library": 38,
    "youtube-channel": 36,
    transcript: 34,
    organization: 30,
    website: 26,
    "research-material-site": 24,
    pdf: 20,
    community: 12,
    "personal-notes": 4,
  };
  const evidenceStylePriority: Record<NonNullable<Source["evidenceStyle"]>, number> = {
    educational: 22,
    editorial: 18,
    mixed: 14,
    anecdotal: 8,
    commercial: 2,
  };
  return (sourceTypePriority[source.type] ?? 0) + (evidenceStylePriority[source.evidenceStyle] ?? 0);
}

function getPublishedAtValue(value?: string) {
  if (!value) return 0;
  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
}

export function isLiteratureArticle(article: Article, sources: Source[]) {
  const attributes = article.importMeta?.attributes ?? {};
  if (attributes.PMID || attributes.DOI) return true;
  if (article.sourceId === "src-pubmed") return true;
  if (article.sourceSite?.toLowerCase().includes("pubmed")) return true;
  const source = sources.find((entry) => entry.id === article.sourceId);
  return source?.type === "literature-index";
}

export function getLiteratureArticlePriority(
  article: Article,
  sources: Source[],
  citationCounts?: Map<string, number>,
) {
  const source = sources.find((entry) => entry.id === article.sourceId);
  const attributes = article.importMeta?.attributes ?? {};
  const citationCount = getCitationCount(citationCounts, article.id);
  return (
    getSourceTypePriority(source) +
    Number(Boolean(attributes.PMID)) * 40 +
    Number(Boolean(attributes.DOI)) * 24 +
    Math.min(citationCount, 6) * 4 +
    Math.min(article.relatedPeptideIds.length, 4) * 3 +
    Number(Boolean(article.importMeta)) * 4
  );
}

export function sortLiteratureArticles(
  articles: Article[],
  sources: Source[],
  citationCounts?: Map<string, number>,
) {
  return [...articles].sort((left, right) => {
    const leftPriority = getLiteratureArticlePriority(left, sources, citationCounts);
    const rightPriority = getLiteratureArticlePriority(right, sources, citationCounts);
    if (leftPriority !== rightPriority) return rightPriority - leftPriority;
    return getPublishedAtValue(right.publishedAt ?? right.updatedAt) - getPublishedAtValue(left.publishedAt ?? left.updatedAt);
  });
}

export function getPracticalArticlePriority(
  article: Article,
  sources: Source[],
  citationCounts?: Map<string, number>,
) {
  const source = sources.find((entry) => entry.id === article.sourceId);
  const citationCount = getCitationCount(citationCounts, article.id);
  return (
    getSourceTypePriority(source) +
    Math.min(citationCount, 6) * 3 +
    Math.min(article.relatedPeptideIds.length, 4) * 3 +
    Number(Boolean(article.importMeta)) * 4
  );
}

export function sortPracticalArticles(
  articles: Article[],
  sources: Source[],
  citationCounts?: Map<string, number>,
) {
  return [...articles].sort((left, right) => {
    const leftPriority = getPracticalArticlePriority(left, sources, citationCounts);
    const rightPriority = getPracticalArticlePriority(right, sources, citationCounts);
    if (leftPriority !== rightPriority) return rightPriority - leftPriority;
    return getPublishedAtValue(right.publishedAt ?? right.updatedAt) - getPublishedAtValue(left.publishedAt ?? left.updatedAt);
  });
}

export function sortArticlesForReadingGuidance(
  articles: Article[],
  sources: Source[],
  citationCounts?: Map<string, number>,
) {
  return [...articles].sort((left, right) => {
    const leftIsLiterature = Number(isLiteratureArticle(left, sources));
    const rightIsLiterature = Number(isLiteratureArticle(right, sources));
    if (leftIsLiterature !== rightIsLiterature) return rightIsLiterature - leftIsLiterature;

    const leftPriority = leftIsLiterature
      ? getLiteratureArticlePriority(left, sources, citationCounts)
      : getPracticalArticlePriority(left, sources, citationCounts);
    const rightPriority = rightIsLiterature
      ? getLiteratureArticlePriority(right, sources, citationCounts)
      : getPracticalArticlePriority(right, sources, citationCounts);
    if (leftPriority !== rightPriority) return rightPriority - leftPriority;
    return getPublishedAtValue(right.publishedAt ?? right.updatedAt) - getPublishedAtValue(left.publishedAt ?? left.updatedAt);
  });
}

export function getTranscriptPriority(
  transcript: Transcript,
  sources: Source[],
  citationCounts?: Map<string, number>,
) {
  const source = sources.find((entry) => entry.id === transcript.sourceId);
  const citationCount = getCitationCount(citationCounts, transcript.id);
  return (
    getSourceTypePriority(source) +
    Math.min(citationCount, 6) * 3 +
    Math.min(transcript.relatedPeptideIds.length, 4) * 3 +
    Number(Boolean(transcript.importMeta)) * 4
  );
}

export function sortTranscripts(
  transcripts: Transcript[],
  sources: Source[],
  citationCounts?: Map<string, number>,
) {
  return [...transcripts].sort((left, right) => {
    const leftPriority = getTranscriptPriority(left, sources, citationCounts);
    const rightPriority = getTranscriptPriority(right, sources, citationCounts);
    if (leftPriority !== rightPriority) return rightPriority - leftPriority;
    return getPublishedAtValue(right.publishedAt ?? right.updatedAt) - getPublishedAtValue(left.publishedAt ?? left.updatedAt);
  });
}

export function getDocumentPriority(
  document: Document,
  sources: Source[],
  citationCounts?: Map<string, number>,
) {
  const source = sources.find((entry) => entry.id === document.sourceId);
  const citationCount = getCitationCount(citationCounts, document.id);
  return (
    getSourceTypePriority(source) +
    Math.min(citationCount, 6) * 3 +
    Math.min(document.relatedEntityIds.length, 4) * 3 +
    Number(Boolean(document.importMeta)) * 4 +
    Number(Boolean(document.pageCount)) * 4
  );
}

export function sortDocumentsForReadingGuidance(
  documents: Document[],
  sources: Source[],
  citationCounts?: Map<string, number>,
) {
  return [...documents].sort((left, right) => {
    const leftPriority = getDocumentPriority(left, sources, citationCounts);
    const rightPriority = getDocumentPriority(right, sources, citationCounts);
    if (leftPriority !== rightPriority) return rightPriority - leftPriority;
    return getPublishedAtValue(right.updatedAt) - getPublishedAtValue(left.updatedAt);
  });
}
