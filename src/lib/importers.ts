import type { Article, Document, ImportPayload, Source, Transcript } from "@/types/models";
import { slugify, uid } from "@/lib/utils";

export interface WebsiteImportAdapter {
  id: string;
  label: string;
  matches: (url: string) => boolean;
  normalizeArticle: (input: {
    url: string;
    title: string;
    source: Source;
    author: string;
    bodyText: string;
    summary: string;
    tags: string[];
  }) => Article;
}

function normalizeArticleRecord(input: {
  url: string;
  title: string;
  source: Source;
  author: string;
  bodyText: string;
  summary: string;
  tags: string[];
}): Article {
  const now = new Date().toISOString();
  return {
    id: uid("art"),
    slug: slugify(input.title),
    title: input.title,
    sourceId: input.source.id,
    sourceSite: input.source.name,
    author: input.author || "Imported manually",
    url: input.url,
    publishedAt: now,
    tags: input.tags,
    categoryIds: [],
    topicIds: [],
    summary: input.summary,
    excerpt: input.bodyText.slice(0, 200),
    bodyText: input.bodyText,
    relatedPeptideIds: [],
    relatedTopicIds: [],
    createdAt: now,
    updatedAt: now,
  };
}

export const websiteImportAdapters: WebsiteImportAdapter[] = [
  {
    id: "mpmd",
    label: "More Plates More Dates article",
    matches: (url) => url.includes("moreplatesmoredates"),
    normalizeArticle: normalizeArticleRecord,
  },
  {
    id: "vigorous-steve",
    label: "Vigorous Steve article",
    matches: (url) => url.includes("vigoroussteve"),
    normalizeArticle: normalizeArticleRecord,
  },
  {
    id: "generic",
    label: "Generic article",
    matches: () => true,
    normalizeArticle: normalizeArticleRecord,
  },
];

export function parseBulkImport(text: string): ImportPayload {
  return JSON.parse(text) as ImportPayload;
}

function getFileExtension(file: File) {
  return file.name.split(".").pop()?.toLowerCase() ?? "";
}

export async function extractPdfText(file: File) {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const data = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data }).promise;
  const pages = await Promise.all(
    Array.from({ length: pdf.numPages }, (_, index) => pdf.getPage(index + 1)),
  );

  const pageText = await Promise.all(
    pages.map(async (page) => {
      const textContent = await page.getTextContent();
      return textContent.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
    }),
  );

  return {
    text: pageText.join("\n\n"),
    pageCount: pdf.numPages,
  };
}

export async function extractDocxText(file: File) {
  const mammoth = await import("mammoth/lib/index.js");
  const data = await file.arrayBuffer();
  const result = await mammoth.extractRawText({
    arrayBuffer: data,
  });

  return {
    text: result.value.replace(/\n{3,}/g, "\n\n").trim(),
  };
}

export async function fileToDocument(file: File, sourceId: string): Promise<Document> {
  const now = new Date().toISOString();
  const slug = slugify(file.name.replace(/\.[^.]+$/, ""));
  const extension = getFileExtension(file);
  const isPdf = file.type === "application/pdf" || extension === "pdf";
  const isDocx =
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    extension === "docx";

  if (isPdf) {
    const { text, pageCount } = await extractPdfText(file);
    return {
      id: uid("doc"),
      slug,
      title: file.name.replace(/\.[^.]+$/, ""),
      sourceId,
      sourceType: "pdf",
      fileName: file.name,
      mimeType: file.type,
      pageCount,
      extractedText: text,
      summary: text.slice(0, 220),
      tags: ["uploaded", "pdf"],
      categoryIds: [],
      topicIds: [],
      relatedEntityIds: [],
      createdAt: now,
      updatedAt: now,
    };
  }

  if (isDocx) {
    const { text } = await extractDocxText(file);
    return {
      id: uid("doc"),
      slug,
      title: file.name.replace(/\.[^.]+$/, ""),
      sourceId,
      sourceType: "document-library",
      fileName: file.name,
      mimeType:
        file.type ||
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      extractedText: text,
      summary: text.slice(0, 220),
      tags: ["uploaded", "docx"],
      categoryIds: [],
      topicIds: [],
      relatedEntityIds: [],
      createdAt: now,
      updatedAt: now,
    };
  }

  const text = await file.text();
  return {
    id: uid("doc"),
    slug,
    title: file.name.replace(/\.[^.]+$/, ""),
    sourceId,
    sourceType: "document-library",
    fileName: file.name,
    mimeType: file.type || "text/plain",
    extractedText: text,
    summary: text.slice(0, 220),
    tags: ["uploaded"],
    categoryIds: [],
    topicIds: [],
    relatedEntityIds: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function transcriptFromManualInput(input: {
  sourceId: string;
  title: string;
  platform: string;
  sourceUrl?: string;
  channelName: string;
  transcriptText: string;
  summary: string;
}): Transcript {
  const now = new Date().toISOString();
  return {
    id: uid("trt"),
    slug: slugify(input.title),
    title: input.title,
    sourceId: input.sourceId,
    platform: input.platform,
    sourceUrl: input.sourceUrl,
    channelName: input.channelName,
    publishedAt: now,
    transcriptText: input.transcriptText,
    summary: input.summary,
    tags: ["imported"],
    topicIds: [],
    relatedPeptideIds: [],
    createdAt: now,
    updatedAt: now,
  };
}
