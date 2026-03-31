import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";

export const OUTPUT_DIR = path.resolve("public", "import-presets", "generated");
export const MANIFEST_PATH = path.join(OUTPUT_DIR, "manifest.json");
const MAX_MANIFEST_ENTRIES = 250;
const SEED_PATH = path.resolve("src", "data", "seed.ts");

export function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith("--")) {
      args[key] = "true";
      continue;
    }
    args[key] = next;
    index += 1;
  }
  return args;
}

export function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function uid(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeWhitespace(value) {
  return value.replace(/\s+/g, " ").trim();
}

function excerpt(value, length = 260) {
  const normalized = normalizeWhitespace(value);
  if (normalized.length <= length) return normalized;
  return `${normalized.slice(0, length - 1).trim()}...`;
}

function splitParagraphs(value) {
  return value
    .replace(/\r/g, "")
    .split(/\n{2,}/)
    .map((part) => normalizeWhitespace(part))
    .filter(Boolean);
}

function chunkParagraphs(paragraphs, maxLength = 1400) {
  const chunks = [];
  let buffer = [];
  let length = 0;

  for (const paragraph of paragraphs) {
    const nextLength = length + paragraph.length + (buffer.length ? 2 : 0);
    if (buffer.length && nextLength > maxLength) {
      chunks.push(buffer.join("\n\n"));
      buffer = [paragraph];
      length = paragraph.length;
      continue;
    }

    buffer.push(paragraph);
    length = nextLength;
  }

  if (buffer.length) {
    chunks.push(buffer.join("\n\n"));
  }

  return chunks;
}

function decodeEntities(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function normalizeSearchValue(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}

function compactSearchValue(value) {
  return normalizeSearchValue(value).replace(/\s+/g, "");
}

function stripHtml(value) {
  return normalizeWhitespace(
    decodeEntities(
      value
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " "),
    ),
  );
}

function stripHtmlWithParagraphs(value) {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6])[^>]*>/gi, "\n")
    .replace(/<li[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function xmlText(value) {
  return stripHtml(value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1"));
}

function buildArticle({
  sourceId,
  sourceSite,
  title,
  url,
  author,
  publishedAt,
  tags,
  summary,
  bodyText,
  categoryIds = [],
  topicIds = [],
  relatedPeptideIds = [],
  relatedTopicIds = [],
  importMeta,
}) {
  const now = new Date().toISOString();
  return {
    id: uid("art"),
    slug: slugify(title),
    title,
    sourceId,
    sourceSite,
    author: author || "Pipeline import",
    url,
    publishedAt: publishedAt || now,
    tags,
    categoryIds,
    topicIds,
    summary: summary.slice(0, 320),
    excerpt: bodyText.slice(0, 220),
    bodyText,
    relatedPeptideIds,
    relatedTopicIds,
    importMeta,
    createdAt: now,
    updatedAt: now,
  };
}

function buildSourceCitation({
  sourceId,
  entityType,
  entityId,
  label,
  url,
  section,
  excerptText,
  page,
  pageEnd,
  timestamp,
}) {
  return {
    id: uid("cite"),
    sourceId,
    entityType,
    entityId,
    label,
    url,
    section,
    excerpt: excerpt(excerptText, 320),
    page,
    pageEnd,
    timestamp,
    createdAt: new Date().toISOString(),
  };
}

function buildParagraphCitations({
  sourceId,
  entityType,
  entityId,
  label,
  url,
  text,
  sectionPrefix,
  maxLength = 1400,
}) {
  const chunks = chunkParagraphs(splitParagraphs(text), maxLength);
  return chunks.map((chunk, index) =>
    buildSourceCitation({
      sourceId,
      entityType,
      entityId,
      label: chunks.length > 1 ? `${label} - Segment ${index + 1}` : label,
      url,
      section:
        chunks.length > 1
          ? `${sectionPrefix || label} / Segment ${index + 1}`
          : sectionPrefix,
      excerptText: chunk,
    }),
  );
}

function extractWordPressSections(html) {
  const normalized = html
    .replace(/\r/g, "")
    .replace(/<(h[2-4])([^>]*)>/gi, "\n<$1$2>")
    .replace(/<\/(h[2-4])>/gi, "</$1>\n");
  const headingRegex = /<h([2-4])[^>]*>([\s\S]*?)<\/h\1>/gi;
  const matches = [...normalized.matchAll(headingRegex)];

  if (!matches.length) {
    return [];
  }

  return matches.map((match, index) => {
    const start = match.index ?? 0;
    const end = matches[index + 1]?.index ?? normalized.length;
    const heading = stripHtml(match[2]);
    const blockHtml = normalized.slice(start, end);
    const blockText = stripHtmlWithParagraphs(blockHtml)
      .replace(new RegExp(`^${heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*`, "i"), "")
      .trim();
    return {
      heading,
      text: blockText,
    };
  }).filter((section) => section.heading && section.text);
}

function buildTranscript({
  sourceId,
  title,
  sourceUrl,
  channelName,
  transcriptText,
  publishedAt,
  platform = "YouTube",
  topicIds = [],
  relatedPeptideIds = [],
  tags = ["pipeline-import", "youtube"],
  importMeta,
}) {
  const now = new Date().toISOString();
  return {
    id: uid("trt"),
    slug: slugify(title),
    title,
    sourceId,
    platform,
    sourceUrl,
    channelName,
    publishedAt: publishedAt || now,
    transcriptText,
    summary: transcriptText.slice(0, 320),
    tags,
    topicIds,
    relatedPeptideIds,
    importMeta,
    createdAt: now,
    updatedAt: now,
  };
}

function extractArrayBlock(text, exportName) {
  const marker = `export const ${exportName}`;
  const markerIndex = text.indexOf(marker);
  if (markerIndex === -1) return "";
  const equalsIndex = text.indexOf("=", markerIndex);
  if (equalsIndex === -1) return "";
  const startIndex = text.indexOf("[", equalsIndex);
  if (startIndex === -1) return "";
  let depth = 0;
  for (let index = startIndex; index < text.length; index += 1) {
    const char = text[index];
    if (char === "[") depth += 1;
    if (char === "]") {
      depth -= 1;
      if (depth === 0) {
        return text.slice(startIndex + 1, index);
      }
    }
  }
  return "";
}

function splitTopLevelObjects(block) {
  const items = [];
  let depth = 0;
  let start = -1;
  let inString = false;
  let stringChar = "";

  for (let index = 0; index < block.length; index += 1) {
    const char = block[index];
    const prev = block[index - 1];

    if ((char === '"' || char === "'") && prev !== "\\") {
      if (!inString) {
        inString = true;
        stringChar = char;
      } else if (stringChar === char) {
        inString = false;
        stringChar = "";
      }
    }

    if (inString) continue;

    if (char === "{") {
      if (depth === 0) start = index;
      depth += 1;
    } else if (char === "}") {
      depth -= 1;
      if (depth === 0 && start >= 0) {
        items.push(block.slice(start, index + 1));
        start = -1;
      }
    }
  }

  return items;
}

function extractStringField(block, field) {
  const match = block.match(new RegExp(`${field}:\\s*"([^"]*)"`, "m"));
  return match ? match[1] : "";
}

function extractStringArrayField(block, field) {
  const match = block.match(new RegExp(`${field}:\\s*\\[([\\s\\S]*?)\\]`, "m"));
  if (!match) return [];
  return [...match[1].matchAll(/"([^"]+)"/g)].map((item) => item[1]);
}

let cachedLinker = null;
const sourceTermOverrides = {
  "src-mpmd": ["mpmd", "derek from mpmd"],
  "src-vigorous-steve": ["vigorousclips", "vigorous clips"],
  "src-tclinic-usa": [
    "the t clinic",
    "thetclinic",
    "men s t clinic",
    "mens t clinic",
    "mens total wellness optimization",
    "men s total wellness optimization",
  ],
  "src-the-man-lab": ["the manlab", "the man lab", "themanlab", "@the_manlab"],
  "src-leo-longevity": ["leo and longevity", "leo longevity", "@leoandlongevity"],
  "src-santa-cruz-paleo": ["santa cruz medicinals", "santa cruz paleo", "@santacruzmedicinals"],
};

async function loadVaultLinker() {
  if (cachedLinker) return cachedLinker;

  const source = await fs.readFile(SEED_PATH, "utf8");
  const peptideBlock = extractArrayBlock(source, "peptides");
  const topicBlock = extractArrayBlock(source, "topics");
  const sourceBlock = extractArrayBlock(source, "sources");

  const expandTerms = (values) =>
    [...new Set(values.flatMap((value) => {
      const normalized = normalizeSearchValue(value);
      const compact = compactSearchValue(value);
      return [normalized, compact];
    }))].filter((term) => term.length >= 3);

  const peptides = splitTopLevelObjects(peptideBlock).map((block) => {
    const id = extractStringField(block, "id");
    const slug = extractStringField(block, "slug");
    const name = extractStringField(block, "name");
    const aliases = extractStringArrayField(block, "aliases");
    const categoryIds = extractStringArrayField(block, "categoryIds");
    const tags = extractStringArrayField(block, "tagIds");
    const terms = expandTerms([name, slug, slug.replace(/-/g, " "), ...aliases]);
    return { id, slug, name, aliases, categoryIds, tags, terms };
  });

  const topics = splitTopLevelObjects(topicBlock).map((block) => {
    const id = extractStringField(block, "id");
    const slug = extractStringField(block, "slug");
    const name = extractStringField(block, "name");
    const tags = extractStringArrayField(block, "tags");
    const terms = expandTerms([name, slug, slug.replace(/-/g, " "), ...tags]);
    return { id, slug, name, tags, terms };
  });

  const sources = splitTopLevelObjects(sourceBlock).map((block) => {
    const id = extractStringField(block, "id");
    const slug = extractStringField(block, "slug");
    const name = extractStringField(block, "name");
    const baseUrl = extractStringField(block, "baseUrl");
    let channelHandle = "";
    try {
      const parsed = new URL(baseUrl);
      channelHandle = parsed.pathname.split("/").filter(Boolean).at(-1) || "";
    } catch {
      channelHandle = "";
    }
    const terms = expandTerms([
      name,
      slug,
      slug.replace(/-/g, " "),
      channelHandle.replace(/^@/, ""),
      channelHandle,
      ...(sourceTermOverrides[id] ?? []),
    ].filter(Boolean));
    return { id, slug, name, baseUrl, terms };
  });

  cachedLinker = { peptides, topics, sources };
  return cachedLinker;
}

async function inferVaultLinks({ title, summary = "", bodyText = "", query = "" }) {
  const linker = await loadVaultLinker();
  const haystack = normalizeSearchValue([title, summary, bodyText, query].filter(Boolean).join(" "));
  const compactHaystack = compactSearchValue([title, summary, bodyText, query].filter(Boolean).join(" "));

  const matchedPeptides = linker.peptides
    .map((peptide) => ({
      ...peptide,
      score: peptide.terms.reduce(
        (score, term) => score + (haystack.includes(term) || compactHaystack.includes(term) ? term.length : 0),
        0,
      ),
    }))
    .filter((peptide) => peptide.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 6);

  const matchedTopics = linker.topics
    .map((topic) => ({
      ...topic,
      score: topic.terms.reduce(
        (score, term) => score + (haystack.includes(term) || compactHaystack.includes(term) ? term.length : 0),
        0,
      ),
    }))
    .filter((topic) => topic.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 5);

  const categoryIds = [...new Set(matchedPeptides.flatMap((peptide) => peptide.categoryIds))];

  return {
    relatedPeptideIds: matchedPeptides.map((peptide) => peptide.id),
    topicIds: matchedTopics.map((topic) => topic.id),
    relatedTopicIds: matchedTopics.map((topic) => topic.id),
    categoryIds,
    peptideTags: matchedPeptides.flatMap((peptide) => peptide.tags).slice(0, 8),
    topicTags: matchedTopics.flatMap((topic) => topic.tags).slice(0, 8),
  };
}

async function matchesSourceLane({ sourceId, title = "", channelName = "", uploader = "", url = "" }) {
  if (!sourceId) return true;
  const linker = await loadVaultLinker();
  const source = linker.sources.find((item) => item.id === sourceId);
  if (!source?.terms?.length) return true;

  const haystack = normalizeSearchValue([title, channelName, uploader, url].filter(Boolean).join(" "));
  const compactHaystack = compactSearchValue([title, channelName, uploader, url].filter(Boolean).join(" "));
  return source.terms.some((term) => haystack.includes(term) || compactHaystack.includes(term));
}

async function fetchJson(url, init) {
  let lastError = null;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(30000),
        headers: {
          "user-agent": "ResearchVault/0.1 local importer",
          accept: "application/json,text/plain,*/*",
          ...(init?.headers ?? {}),
        },
      });
      if (!response.ok) {
        const retryAfter = Number(response.headers.get("retry-after") || "0");
        const error = new Error(`Request failed (${response.status}) for ${url}`);
        error.status = response.status;
        error.retryAfterMs = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 0;
        throw error;
      }
      return response.json();
    } catch (error) {
      lastError = error;
      if (attempt < 3) {
        const waitMs =
          error?.status === 429
            ? Math.max(error?.retryAfterMs || 0, 1750 * attempt)
            : 750 * attempt;
        await new Promise((resolve) => setTimeout(resolve, waitMs));
      }
    }
  }

  throw lastError ?? new Error(`Request failed for ${url}`);
}

async function fetchText(url, init) {
  let lastError = null;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(30000),
        headers: {
          "user-agent": "ResearchVault/0.1 local importer",
          accept: "application/json,text/plain,text/xml,text/html,*/*",
          ...(init?.headers ?? {}),
        },
      });
      if (!response.ok) {
        const retryAfter = Number(response.headers.get("retry-after") || "0");
        const error = new Error(`Request failed (${response.status}) for ${url}`);
        error.status = response.status;
        error.retryAfterMs = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 0;
        throw error;
      }
      return response.text();
    } catch (error) {
      lastError = error;
      if (attempt < 3) {
        const waitMs =
          error?.status === 429
            ? Math.max(error?.retryAfterMs || 0, 1750 * attempt)
            : 750 * attempt;
        await new Promise((resolve) => setTimeout(resolve, waitMs));
      }
    }
  }

  throw lastError ?? new Error(`Request failed for ${url}`);
}

function extractTag(text, tagName) {
  const match = text.match(new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i"));
  return match ? xmlText(match[1]) : "";
}

function extractTags(text, tagName) {
  return [...text.matchAll(new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "gi"))].map(
    (match) => xmlText(match[1]),
  );
}

function pickImportAttributes(attributes) {
  return Object.fromEntries(
    Object.entries(attributes).filter(([, value]) => typeof value === "string" && value.trim()),
  );
}

async function runPubMed({ query, limit, sourceId }) {
  if (!query) {
    throw new Error("PubMed imports require --query.");
  }

  const search = await fetchJson(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=${limit}&term=${encodeURIComponent(query)}`,
  );
  const ids = search.esearchresult?.idlist ?? [];
  if (!ids.length) {
    return { articles: [], transcripts: [], documents: [], notes: [], sources: [], favorites: [] };
  }

  const xml = await fetchText(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&retmode=xml&id=${ids.join(",")}`,
  );
  const blocks = xml.split(/<PubmedArticle>/i).slice(1).map((block) => `<PubmedArticle>${block}`);
  const articles = [];
  const sourceCitations = [];

  for (const block of blocks) {
    const pmid = extractTag(block, "PMID");
    const title = extractTag(block, "ArticleTitle") || `PubMed Article ${pmid}`;
    const abstractMatches = [...block.matchAll(/<AbstractText([^>]*)>([\s\S]*?)<\/AbstractText>/gi)];
    const abstractParts = abstractMatches.map((match) => {
      const attributes = match[1] || "";
      const labelMatch = attributes.match(/\bLabel="([^"]+)"/i);
      return {
        label: labelMatch ? xmlText(labelMatch[1]) : "",
        text: xmlText(match[2]),
      };
    });
    const abstract = normalizeWhitespace(abstractParts.map((part) => part.text).join(" "));
    const journal = extractTag(block, "Title");
    const doiMatch = block.match(/<ArticleId[^>]*IdType="doi"[^>]*>([\s\S]*?)<\/ArticleId>/i);
    const doi = doiMatch ? xmlText(doiMatch[1]) : "";
    const publicationTypes = extractTags(block, "PublicationType").slice(0, 4);
    const meshTerms = extractTags(block, "DescriptorName").slice(0, 6);
    const year =
      extractTag(block, "Year") ||
      extractTag(block, "MedlineDate").split(" ").find((token) => /^\d{4}$/.test(token)) ||
      "";
    const authorLast = extractTag(block, "LastName");
    const authorFore = extractTag(block, "ForeName");
    const links = await inferVaultLinks({
      title,
      summary: abstract,
      bodyText: [journal ? `Journal: ${journal}` : "", abstract].filter(Boolean).join("\n\n"),
      query,
    });
    const article = buildArticle({
      sourceId: sourceId || "src-pubmed",
      sourceSite: "PubMed",
      title,
      url: pmid ? `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` : undefined,
      author: [authorFore, authorLast].filter(Boolean).join(" "),
      publishedAt: year ? `${year}-01-01T00:00:00.000Z` : undefined,
      tags: [
        "pipeline-import",
        "pubmed",
        ...query.toLowerCase().split(/\s+/).slice(0, 6),
        ...publicationTypes.map((item) => slugify(item)),
        ...links.peptideTags,
        ...links.topicTags,
      ].slice(0, 12),
      categoryIds: links.categoryIds,
      topicIds: links.topicIds,
      summary: abstract || `Imported PubMed record for ${title}.`,
      bodyText: [journal ? `Journal: ${journal}` : "", abstract].filter(Boolean).join("\n\n"),
      relatedPeptideIds: links.relatedPeptideIds,
      relatedTopicIds: links.relatedTopicIds,
      importMeta: {
        sourceSite: "PubMed",
        fetchedAt: new Date().toISOString(),
        detailUrl: pmid ? `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` : undefined,
        fieldOrigins: {
          title: "pubmed",
          summary: "pubmed-abstract",
          bodyText: "pubmed-abstract",
          author: "pubmed",
          publishedAt: "pubmed",
        },
        attributes: pickImportAttributes({
          PMID: pmid,
          DOI: doi,
          Journal: journal,
          Year: year,
          "Publication types": publicationTypes.join(", "),
          "MeSH terms": meshTerms.join(", "),
        }),
        notes: [pmid ? `PMID ${pmid}` : "", journal ? `Journal: ${journal}` : ""].filter(Boolean).join(" / "),
      },
    });
    articles.push(article);

    if (abstractParts.length) {
      abstractParts.forEach((part, index) => {
        if (!part.text) return;
        sourceCitations.push(
          buildSourceCitation({
            sourceId: article.sourceId,
            entityType: "article",
            entityId: article.id,
            label: part.label ? `${title} - ${part.label}` : `${title} - Abstract ${index + 1}`,
            url: article.url,
            section: part.label || `Abstract ${index + 1}`,
            excerptText: part.text,
          }),
        );
      });
    } else if (abstract) {
      sourceCitations.push(
        ...buildParagraphCitations({
          sourceId: article.sourceId,
          entityType: "article",
          entityId: article.id,
          label: title,
          url: article.url,
          text: abstract,
          sectionPrefix: "Abstract",
          maxLength: 900,
        }),
      );
    }
  }

  return { articles, transcripts: [], documents: [], notes: [], sources: [], favorites: [], sourceCitations };
}

async function runReddit({ query, limit, target, sourceId }) {
  if (!query) {
    throw new Error("Reddit imports require --query.");
  }

  const subreddit = (target || "Steroids").replace(/^r\//i, "");
  const effectiveSourceId =
    sourceId ||
    (subreddit.toLowerCase() === "moreplatesmoredates" ? "src-reddit-mpmd" : "src-reddit-steroids");

  const articles = [];
  const sourceCitations = [];

  try {
    const payload = await fetchJson(
      `https://www.reddit.com/r/${encodeURIComponent(subreddit)}/search.json?q=${encodeURIComponent(query)}&restrict_sr=1&sort=relevance&t=all&limit=${limit}&raw_json=1&include_over_18=on`,
      {
        headers: {
          "user-agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36",
          referer: `https://www.reddit.com/r/${subreddit}/`,
          cookie: "over18=1; reddit_session=local;",
        },
      },
    );

    const children = payload.data?.children ?? [];

  for (const { data } of children) {
    const bodyText = normalizeWhitespace(
      [data.title, data.selftext, data.url_overridden_by_dest].filter(Boolean).join("\n\n"),
    );
    const links = await inferVaultLinks({
      title: data.title,
      summary: stripHtml(data.selftext || data.title).slice(0, 320) || data.title,
      bodyText,
      query,
    });
    const article = buildArticle({
      sourceId: effectiveSourceId,
      sourceSite: `Reddit / r/${subreddit}`,
        title: data.title,
      url: data.permalink ? `https://www.reddit.com${data.permalink}` : undefined,
      author: data.author,
      publishedAt: data.created_utc ? new Date(data.created_utc * 1000).toISOString() : undefined,
      tags: ["pipeline-import", "reddit", `r/${subreddit.toLowerCase()}`, ...links.peptideTags, ...links.topicTags].slice(0, 12),
      categoryIds: links.categoryIds,
      topicIds: links.topicIds,
      summary: stripHtml(data.selftext || data.title).slice(0, 320) || data.title,
      bodyText,
      relatedPeptideIds: links.relatedPeptideIds,
      relatedTopicIds: links.relatedTopicIds,
      importMeta: {
        sourceSite: `Reddit / r/${subreddit}`,
        fetchedAt: new Date().toISOString(),
        detailUrl: data.permalink ? `https://www.reddit.com${data.permalink}` : undefined,
        attributes: pickImportAttributes({
          Subreddit: `r/${subreddit}`,
          Author: data.author || "",
        }),
        notes: `Community context import from r/${subreddit}`,
      },
    });
    articles.push(article);

      const postBody = stripHtmlWithParagraphs(data.selftext || data.title);
      sourceCitations.push(
        ...buildParagraphCitations({
          sourceId: article.sourceId,
          entityType: "article",
          entityId: article.id,
          label: article.title,
          url: article.url,
          text: postBody,
          sectionPrefix: `r/${subreddit}`,
          maxLength: 900,
        }),
      );
    }
  } catch {
    const rss = await fetchText(
      `https://www.reddit.com/r/${encodeURIComponent(subreddit)}/search.rss?q=${encodeURIComponent(query)}&restrict_sr=1&sort=relevance&t=all`,
      {
        headers: {
          "user-agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36",
          referer: `https://www.reddit.com/r/${subreddit}/`,
        },
      },
    );
    const items = rss
      .split(/<item>/i)
      .slice(1)
      .map((block) => `<item>${block}`)
      .slice(0, limit);

    for (const block of items) {
      const title = extractTag(block, "title") || `Reddit / r/${subreddit}`;
      const url = extractTag(block, "link");
      const author = extractTag(block, "dc:creator") || extractTag(block, "author");
      const publishedAt = extractTag(block, "pubDate");
      const description = xmlText(extractTag(block, "description") || extractTag(block, "content:encoded") || title);
      const bodyText = normalizeWhitespace([title, description, url].filter(Boolean).join("\n\n"));
      const links = await inferVaultLinks({
        title,
        summary: description.slice(0, 320) || title,
        bodyText,
        query,
      });

      const article = buildArticle({
        sourceId: effectiveSourceId,
        sourceSite: `Reddit / r/${subreddit}`,
        title,
        url,
        author,
        publishedAt: publishedAt ? new Date(publishedAt).toISOString() : undefined,
        tags: ["pipeline-import", "reddit", `r/${subreddit.toLowerCase()}`, "rss-fallback", ...links.peptideTags, ...links.topicTags].slice(0, 12),
        categoryIds: links.categoryIds,
        topicIds: links.topicIds,
        summary: description.slice(0, 320) || title,
        bodyText,
        relatedPeptideIds: links.relatedPeptideIds,
        relatedTopicIds: links.relatedTopicIds,
        importMeta: {
          sourceSite: `Reddit / r/${subreddit}`,
          fetchedAt: new Date().toISOString(),
          detailUrl: url,
          attributes: pickImportAttributes({
            Subreddit: `r/${subreddit}`,
            Author: author || "",
          }),
          notes: `RSS fallback import from r/${subreddit}`,
        },
      });
      articles.push(article);
      sourceCitations.push(
        ...buildParagraphCitations({
          sourceId: article.sourceId,
          entityType: "article",
          entityId: article.id,
          label: article.title,
          url: article.url,
          text: description || title,
          sectionPrefix: `r/${subreddit} / RSS`,
          maxLength: 900,
        }),
      );
    }
  }

  return { articles, transcripts: [], documents: [], notes: [], sources: [], favorites: [], sourceCitations };
}

async function runWordPress({ query, limit, target, sourceId }) {
  const baseUrl = (target || "").replace(/\/$/, "");
  if (!baseUrl) {
    throw new Error("WordPress imports require --target with the site base URL.");
  }

  const searchParam = query ? `&search=${encodeURIComponent(query)}` : "";
  const candidates = [baseUrl];
  if (/^https?:\/\/www\./i.test(baseUrl)) {
    candidates.push(baseUrl.replace(/^https?:\/\/www\./i, "https://"));
  } else {
    const hostless = baseUrl.replace(/^https?:\/\//i, "");
    candidates.push(`https://www.${hostless}`);
  }

  let posts = null;
  let effectiveBaseUrl = baseUrl;
  let lastError = null;

  for (const candidate of [...new Set(candidates)]) {
    const url = `${candidate}/wp-json/wp/v2/posts?per_page=${Math.min(limit, 50)}&_embed=author${searchParam}`;
    try {
      posts = await fetchJson(url);
      effectiveBaseUrl = candidate;
      break;
    } catch (error) {
      lastError = error;
    }
  }

  if (!posts) {
    throw lastError ?? new Error(`Unable to query WordPress API for ${baseUrl}`);
  }

  const sourceSite =
    sourceId === "src-vigorous-steve"
      ? "Vigorous Steve"
      : sourceId === "src-mpmd"
        ? "More Plates More Dates"
        : effectiveBaseUrl;

  const articles = [];
  const sourceCitations = [];

  for (const post of posts) {
    const contentHtml = post.content?.rendered || post.excerpt?.rendered || "";
    const bodyText = stripHtmlWithParagraphs(contentHtml);
    const links = await inferVaultLinks({
      title: stripHtml(post.title?.rendered || "Imported article"),
      summary: stripHtml(post.excerpt?.rendered || post.content?.rendered || "").slice(0, 320),
      bodyText,
      query,
    });
    const article = buildArticle({
      sourceId: sourceId || (baseUrl.includes("vigoroussteve") ? "src-vigorous-steve" : "src-mpmd"),
      sourceSite,
      title: stripHtml(post.title?.rendered || "Imported article"),
      url: post.link,
      author: post._embedded?.author?.[0]?.name || "Pipeline import",
      publishedAt: post.date_gmt || post.date,
      tags: ["pipeline-import", "wordpress", slugify(sourceSite), ...links.peptideTags, ...links.topicTags].slice(0, 12),
      categoryIds: links.categoryIds,
      topicIds: links.topicIds,
      summary: stripHtml(post.excerpt?.rendered || post.content?.rendered || "").slice(0, 320),
      bodyText,
      relatedPeptideIds: links.relatedPeptideIds,
      relatedTopicIds: links.relatedTopicIds,
      importMeta: {
        sourceSite,
        fetchedAt: new Date().toISOString(),
        listUrl: `${effectiveBaseUrl}/wp-json/wp/v2/posts`,
        detailUrl: post.link,
        fieldOrigins: {
          title: "wordpress-api",
          summary: "wordpress-api",
          bodyText: "wordpress-api",
          author: "wordpress-api",
          publishedAt: "wordpress-api",
        },
        attributes: pickImportAttributes({
          Site: sourceSite,
          Author: post._embedded?.author?.[0]?.name || "Pipeline import",
        }),
      },
    });
    articles.push(article);

    const sections = extractWordPressSections(contentHtml);
    if (sections.length) {
      sections.forEach((section) => {
        sourceCitations.push(
          ...buildParagraphCitations({
            sourceId: article.sourceId,
            entityType: "article",
            entityId: article.id,
            label: `${article.title} - ${section.heading}`,
            url: article.url,
            text: section.text,
            sectionPrefix: section.heading,
            maxLength: 1100,
          }),
        );
      });
    } else {
      sourceCitations.push(
        ...buildParagraphCitations({
          sourceId: article.sourceId,
          entityType: "article",
          entityId: article.id,
          label: article.title,
          url: article.url,
          text: bodyText,
          sectionPrefix: "Article body",
          maxLength: 1100,
        }),
      );
    }
  }

  return { articles, transcripts: [], documents: [], notes: [], sources: [], favorites: [], sourceCitations };
}

function extractYoutubeEntries(target) {
  const flat = runYtDlp(["--flat-playlist", "--dump-single-json", "--playlist-end", "30", target]);

  if (flat.status === 0 && flat.stdout.trim()) {
    const payload = JSON.parse(flat.stdout);
    if (Array.isArray(payload.entries) && payload.entries.length) {
      return payload.entries
        .filter(Boolean)
        .map((entry) => ({
          id: entry.id,
          title: entry.title || entry.id,
          channelName: entry.channel || entry.uploader || "",
          url: entry.url?.startsWith("http")
            ? entry.url
            : `https://www.youtube.com/watch?v=${entry.id}`,
        }));
    }
  }

  const metadata = fetchYoutubeMetadata(target);
  if (metadata?.webpageUrl) {
    return [
      {
        id: metadata.id || "",
        title: metadata.title || target,
        channelName: metadata.channelName || "",
        url: metadata.webpageUrl,
      },
    ];
  }

  return [
    {
      id: "",
      title: target,
      channelName: "",
      url: target,
    },
  ];
}

function parseYtDlpDate(value) {
  if (!value) return undefined;
  if (/^\d{8}$/.test(String(value))) {
    const stringValue = String(value);
    return `${stringValue.slice(0, 4)}-${stringValue.slice(4, 6)}-${stringValue.slice(6, 8)}T00:00:00.000Z`;
  }
  const timestamp = Number(value);
  if (Number.isFinite(timestamp) && timestamp > 0) {
    return new Date(timestamp * 1000).toISOString();
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "";
  return secondsToTimestamp(seconds);
}

function fetchYoutubeMetadata(url) {
  const result = runYtDlp(["--dump-single-json", "--skip-download", "--no-warnings", url]);

  if (result.status !== 0 || !result.stdout.trim()) {
    return null;
  }

  try {
    const payload = JSON.parse(result.stdout);
    return {
      id: payload.id || "",
      title: payload.title || "",
      webpageUrl: payload.webpage_url || url,
      channelName: payload.channel || payload.uploader || payload.channel_url || "",
      uploader: payload.uploader || "",
      uploaderId: payload.uploader_id || "",
      publishedAt:
        parseYtDlpDate(payload.upload_date) ||
        parseYtDlpDate(payload.release_timestamp) ||
        parseYtDlpDate(payload.timestamp),
      duration: formatDuration(payload.duration),
      description: payload.description ? excerpt(payload.description, 280) : "",
    };
  } catch {
    return null;
  }
}

function secondsToTimestamp(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function runYtDlp(args) {
  const candidates = [
    { command: "yt-dlp", commandArgs: args },
    { command: "python", commandArgs: ["-m", "yt_dlp", ...args] },
  ];

  for (const candidate of candidates) {
    const result = spawnSync(candidate.command, candidate.commandArgs, { encoding: "utf8" });
    if (result.status === 0) {
      return result;
    }
  }

  return spawnSync(candidates[0].command, candidates[0].commandArgs, { encoding: "utf8" });
}

function parseVttTimestamp(value) {
  const [h, m, s] = value.trim().split(":");
  const seconds = Number.parseFloat(s.replace(",", "."));
  if (Number.isNaN(seconds)) return 0;
  if (m === undefined) return seconds;
  if (s === undefined) return Number.parseFloat(m.replace(",", ".")) || 0;
  return Number(h) * 3600 + Number(m) * 60 + seconds;
}

function parseVtt(vtt) {
  const lines = vtt.split(/\r?\n/);
  const chunks = [];
  let current = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || /^WEBVTT/i.test(line) || /^\d+$/.test(line)) continue;
    if (line.includes("-->")) {
      const [start] = line.split("-->");
      if (current?.text) chunks.push(current);
      current = {
        startSeconds: parseVttTimestamp(start),
        text: "",
      };
      continue;
    }

    if (!current) continue;
    current.text = normalizeWhitespace([current.text, line].filter(Boolean).join(" "));
  }

  if (current?.text) chunks.push(current);
  return chunks;
}

function parseJson3(json) {
  const payload = JSON.parse(json);
  const events = payload.events ?? [];
  return events
    .map((event) => ({
      startSeconds: (event.tStartMs ?? 0) / 1000,
      text: normalizeWhitespace(
        (event.segs ?? [])
          .map((segment) => segment.utf8 ?? "")
          .join(" "),
      ),
    }))
    .filter((event) => event.text);
}

function mergeTimedTranscriptSegments(segments, maxLength = 900) {
  const chunks = [];
  let buffer = [];
  let length = 0;

  for (const segment of segments) {
    const nextLength = length + segment.text.length + (buffer.length ? 1 : 0);
    if (buffer.length && nextLength > maxLength) {
      chunks.push({
        timestamp: secondsToTimestamp(buffer[0].startSeconds),
        text: buffer.map((item) => item.text).join(" "),
      });
      buffer = [segment];
      length = segment.text.length;
      continue;
    }
    buffer.push(segment);
    length = nextLength;
  }

  if (buffer.length) {
    chunks.push({
      timestamp: secondsToTimestamp(buffer[0].startSeconds),
      text: buffer.map((item) => item.text).join(" "),
    });
  }

  return chunks;
}

async function readTranscriptFromTemp(tempDir) {
  const files = await fs.readdir(tempDir);
  const json3 = files.find((file) => file.endsWith(".json3"));
  if (json3) {
    const segments = parseJson3(await fs.readFile(path.join(tempDir, json3), "utf8"));
    return {
      text: normalizeWhitespace(segments.map((segment) => segment.text).join(" ")),
      chunks: mergeTimedTranscriptSegments(segments),
    };
  }

  const vtt = files.find((file) => file.endsWith(".vtt"));
  if (vtt) {
    const segments = parseVtt(await fs.readFile(path.join(tempDir, vtt), "utf8"));
    return {
      text: normalizeWhitespace(segments.map((segment) => segment.text).join(" ")),
      chunks: mergeTimedTranscriptSegments(segments),
    };
  }

  return { text: "", chunks: [] };
}

export function hasYtDlp() {
  const probe = runYtDlp(["--version"]);
  return probe.status === 0;
}

async function runYouTube({ query, limit, target, sourceId }) {
  if (!target) {
    throw new Error("YouTube transcript imports require --target with a channel or video URL.");
  }

  if (!hasYtDlp()) {
    throw new Error("yt-dlp is required for YouTube transcript imports. Install it locally first.");
  }

  const entries = extractYoutubeEntries(target)
    .filter((entry) => {
      if (!query) return true;
      const haystack = normalizeSearchValue(`${entry.title} ${entry.url}`);
      const compactHaystack = compactSearchValue(`${entry.title} ${entry.url}`);
      const queryValue = normalizeSearchValue(query);
      const compactQueryValue = compactSearchValue(query);
      return haystack.includes(queryValue) || compactHaystack.includes(compactQueryValue);
    })
    .slice(0, limit);

  const transcripts = [];
  const sourceCitations = [];

  for (const entry of entries) {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "rv-youtube-"));
    const metadata = fetchYoutubeMetadata(entry.url);
    const sourceMatch = await matchesSourceLane({
      sourceId,
      title: metadata?.title || entry.title,
      channelName: metadata?.channelName || entry.channelName || "",
      uploader: metadata?.uploader || "",
      url: metadata?.webpageUrl || entry.url,
    });
    if (!sourceMatch) {
      await fs.rm(tempDir, { recursive: true, force: true });
      continue;
    }
    const command = [
      "--skip-download",
      "--write-auto-subs",
      "--write-subs",
      "--sub-langs",
      "en.*",
      "--sub-format",
      "json3/vtt",
      "--output",
      path.join(tempDir, "%(id)s.%(ext)s"),
      entry.url,
    ];
    const result = runYtDlp(command);
    if (result.status !== 0) {
      await fs.rm(tempDir, { recursive: true, force: true });
      continue;
    }

    const transcriptPayload = await readTranscriptFromTemp(tempDir);
    if (!transcriptPayload.text) {
      await fs.rm(tempDir, { recursive: true, force: true });
      continue;
    }

    const links = await inferVaultLinks({
      title: metadata?.title || entry.title,
      summary: transcriptPayload.text.slice(0, 320),
      bodyText: transcriptPayload.text,
      query,
    });
    const transcript = buildTranscript({
        sourceId: sourceId || "src-vigorous-steve",
        title: metadata?.title || entry.title,
        sourceUrl: metadata?.webpageUrl || entry.url,
        channelName: metadata?.channelName || entry.channelName || target,
        publishedAt: metadata?.publishedAt,
        transcriptText: transcriptPayload.text,
        topicIds: links.topicIds,
        relatedPeptideIds: links.relatedPeptideIds,
        tags: ["pipeline-import", "youtube", ...links.peptideTags, ...links.topicTags].slice(0, 12),
        importMeta: {
          sourceSite: metadata?.channelName || target,
          fetchedAt: new Date().toISOString(),
          detailUrl: metadata?.webpageUrl || entry.url,
          attributes: pickImportAttributes({
            Channel: metadata?.channelName || entry.channelName || "",
            Uploader: metadata?.uploader || "",
            Duration: metadata?.duration || "",
            "Video ID": metadata?.id || "",
          }),
          notes: [
            "Transcript import via yt-dlp",
            metadata?.uploader ? `Uploader: ${metadata.uploader}` : "",
            metadata?.duration ? `Duration: ${metadata.duration}` : "",
            metadata?.id ? `Video ID: ${metadata.id}` : "",
          ]
            .filter(Boolean)
            .join(" / "),
        },
      });
    transcripts.push(transcript);

    if (transcriptPayload.chunks.length) {
      transcriptPayload.chunks.forEach((chunk, index) => {
        sourceCitations.push(
          buildSourceCitation({
            sourceId: transcript.sourceId,
            entityType: "transcript",
            entityId: transcript.id,
            label:
              transcriptPayload.chunks.length > 1
                ? `${transcript.title} - Transcript ${index + 1}`
                : transcript.title,
            url: transcript.sourceUrl,
            section: "Transcript",
            excerptText: chunk.text,
            timestamp: chunk.timestamp,
          }),
        );
      });
    } else {
      sourceCitations.push(
        ...buildParagraphCitations({
          sourceId: transcript.sourceId,
          entityType: "transcript",
          entityId: transcript.id,
          label: transcript.title,
          url: transcript.sourceUrl,
          text: transcript.transcriptText,
          sectionPrefix: "Transcript",
          maxLength: 900,
        }),
      );
    }

    await fs.rm(tempDir, { recursive: true, force: true });
  }

  return { articles: [], transcripts, documents: [], notes: [], sources: [], favorites: [], sourceCitations };
}

export async function runPipeline(args) {
  const adapter = args.adapter;
  const query = args.query || "";
  const target = args.target || "";
  const sourceId = args.source || args.sourceId || "";
  const limit = Number(args.limit || "20");

  switch (adapter) {
    case "pubmed":
      return runPubMed({ query, target, sourceId, limit });
    case "reddit":
      return runReddit({ query, target, sourceId, limit });
    case "wordpress":
      return runWordPress({ query, target, sourceId, limit });
    case "youtube-transcripts":
      return runYouTube({ query, target, sourceId, limit });
    default:
      throw new Error(
        `Unsupported adapter "${adapter}". Use one of: pubmed, reddit, wordpress, youtube-transcripts.`,
      );
  }
}

function buildRecordCounts(payload) {
  return {
    articles: payload.articles?.length ?? 0,
    documents: payload.documents?.length ?? 0,
    transcripts: payload.transcripts?.length ?? 0,
    sourceCitations: payload.sourceCitations?.length ?? 0,
  };
}

function totalRecordCount(recordCounts) {
  return (
    (recordCounts.articles ?? 0) +
    (recordCounts.documents ?? 0) +
    (recordCounts.transcripts ?? 0) +
    (recordCounts.sourceCitations ?? 0)
  );
}

function isBundlePayloadEmpty(payload) {
  return totalRecordCount(buildRecordCounts(payload)) === 0;
}

function inferManifestMetadataFromPayload(payload) {
  const records = [
    ...(payload.articles ?? []),
    ...(payload.documents ?? []),
    ...(payload.transcripts ?? []),
    ...(payload.notes ?? []),
  ];
  const firstRecord = records[0];
  const sourceId = typeof firstRecord?.sourceId === "string" ? firstRecord.sourceId : undefined;

  if ((payload.transcripts?.length ?? 0) > 0) {
    return {
      adapter: "youtube-transcripts",
      sourceId,
    };
  }

  if ((payload.articles?.length ?? 0) > 0) {
    const firstArticle = payload.articles?.[0];
    const listUrl = firstArticle?.importMeta?.listUrl ?? "";
    const articleUrl = firstArticle?.url ?? "";
    if (listUrl.includes("/wp-json/")) {
      return {
        adapter: "wordpress",
        sourceId,
      };
    }
    if (sourceId === "src-pubmed" || articleUrl.includes("pubmed.ncbi.nlm.nih.gov")) {
      return {
        adapter: "pubmed",
        sourceId,
      };
    }
  }

  return {
    adapter: "workspace-files",
    sourceId,
  };
}

async function readManifestEntries() {
  try {
    const raw = await fs.readFile(MANIFEST_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeManifestEntries(entries) {
  const sortedManifest = [...entries].sort(
    (left, right) => new Date(right.createdAt || 0).getTime() - new Date(left.createdAt || 0).getTime(),
  );
  await fs.writeFile(
    MANIFEST_PATH,
    `${JSON.stringify(sortedManifest.slice(0, MAX_MANIFEST_ENTRIES), null, 2)}\n`,
    "utf8",
  );
}

export async function pruneGeneratedBundles({ pruneEmpty = true } = {}) {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  const manifestEntries = await readManifestEntries();
  const manifestById = new Map(manifestEntries.map((entry) => [entry.id, entry]));
  const files = (await fs.readdir(OUTPUT_DIR))
    .filter((file) => file.endsWith(".json") && file !== "manifest.json");

  const keptEntries = [];
  const removedFiles = [];

  for (const fileName of files) {
    const bundlePath = path.join(OUTPUT_DIR, fileName);
    let payload = null;
    try {
      payload = JSON.parse(await fs.readFile(bundlePath, "utf8"));
    } catch {
      removedFiles.push(fileName);
      await fs.rm(bundlePath, { force: true });
      continue;
    }

    const id = fileName.replace(/\.json$/i, "");
    const existingEntry = manifestById.get(id);
    const inferredMetadata = inferManifestMetadataFromPayload(payload);
    const recordCounts = buildRecordCounts(payload);
    const isEmpty = totalRecordCount(recordCounts) === 0;

    if (pruneEmpty && isEmpty) {
      removedFiles.push(fileName);
      await fs.rm(bundlePath, { force: true });
      continue;
    }

    keptEntries.push({
      id,
      label: existingEntry?.label ?? id,
      adapter:
        existingEntry?.adapter && existingEntry.adapter !== "workspace-files"
          ? existingEntry.adapter
          : inferredMetadata.adapter,
      sourceId: existingEntry?.sourceId ?? inferredMetadata.sourceId,
      query: existingEntry?.query ?? undefined,
      createdAt:
        existingEntry?.createdAt ??
        `${id.slice(0, 10)}T00:00:00.000Z`,
      recordCounts,
      packSummary: existingEntry?.packSummary,
      href: `/import-presets/generated/${fileName}`,
    });
  }

  await writeManifestEntries(keptEntries);
  return {
    kept: keptEntries.length,
    removedFiles,
  };
}

export async function writeBundle({ label, adapter, query, sourceId, payload }) {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  const createdAt = new Date().toISOString();
  const sourcePrefix = sourceId ? `${slugify(sourceId)}-` : "";
  const fileId = `${createdAt.slice(0, 10)}-${sourcePrefix}${slugify(label) || adapter}`;
  const href = `/import-presets/generated/${fileId}.json`;
  const outputPath = path.join(OUTPUT_DIR, `${fileId}.json`);

  if (isBundlePayloadEmpty(payload)) {
    await pruneGeneratedBundles({ pruneEmpty: true });
    return { outputPath: null, manifestEntry: undefined };
  }

  await fs.writeFile(outputPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");

  const manifest = await readManifestEntries();

  const existingEntries = [];
  for (const entry of manifest) {
    const href = typeof entry?.href === "string" ? entry.href : "";
    const fileName = href ? path.basename(href) : "";
    if (!fileName || fileName === "manifest.json") continue;
    try {
      await fs.access(path.join(OUTPUT_DIR, fileName));
      existingEntries.push(entry);
    } catch {
      // Drop stale manifest entries whose bundle file no longer exists.
    }
  }

  const nextEntry = {
    id: fileId,
    label,
    adapter,
    sourceId: sourceId || undefined,
    query: query || undefined,
    createdAt,
    recordCounts: buildRecordCounts(payload),
    href,
  };

  const filtered = existingEntries.filter((entry) => entry.id !== fileId);
  filtered.unshift(nextEntry);
  await writeManifestEntries(filtered);
  await pruneGeneratedBundles({ pruneEmpty: true });

  return { outputPath, manifestEntry: nextEntry };
}

export async function runPipelineAndPersist(args) {
  const label =
    args.label ||
    [args.adapter, args.query || args.target || "import"].filter(Boolean).join(" - ");
  const payload = await runPipeline(args);
  const { outputPath, manifestEntry } = await writeBundle({
    label,
    adapter: args.adapter,
    query: args.query,
    sourceId: args.source || args.sourceId,
    payload,
  });

  return {
    payload,
    outputPath,
    manifestEntry,
  };
}
