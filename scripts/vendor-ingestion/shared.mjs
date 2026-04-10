import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, "..", "..");
export const RAW_BASE_DIR = path.join(ROOT_DIR, "data", "vendor-ingestion", "raw");
export const NORMALIZED_BASE_DIR = path.join(ROOT_DIR, "data", "vendor-ingestion", "normalized");
export const GENERATED_VENDOR_IMPORTS_PATH = path.join(
  ROOT_DIR,
  "src",
  "data",
  "generated",
  "vendor-imports.json",
);

const DEFAULT_HEADERS = {
  accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "accept-language": "en-US,en;q=0.9",
  "cache-control": "no-cache",
  pragma: "no-cache",
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36",
};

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

export function normalizeForSearch(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}

export function timestampStamp() {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

export async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

export async function writeJson(filePath, payload) {
  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
}

export async function writeText(filePath, value) {
  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, value, "utf8");
}

export async function readJson(filePath, fallback = null) {
  try {
    return JSON.parse(await fs.readFile(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

export async function readText(filePath) {
  return fs.readFile(filePath, "utf8");
}

export async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function latestRunDir(baseDir) {
  if (!(await exists(baseDir))) return null;
  const entries = await fs.readdir(baseDir, { withFileTypes: true });
  const directories = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  if (!directories.length) return null;
  directories.sort();
  return path.join(baseDir, directories.at(-1));
}

export async function getRunDir(baseDir, explicitRun) {
  if (explicitRun) return path.join(baseDir, explicitRun);
  return latestRunDir(baseDir);
}

export function decodeEntities(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)));
}

export function stripHtml(value) {
  return decodeEntities(
    value
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
}

export function extractMetaContent(html, key, attribute = "property") {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<meta[^>]+${attribute}=["']${escaped}["'][^>]+content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+${attribute}=["']${escaped}["']`, "i"),
    new RegExp(`<meta[^>]+name=["']${escaped}["'][^>]+content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+name=["']${escaped}["']`, "i"),
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return decodeEntities(match[1]);
  }

  return undefined;
}

export function extractJsonLdObjects(html) {
  const matches = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  return matches
    .map((match) => {
      try {
        return JSON.parse(match[1]);
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .flatMap((item) => (Array.isArray(item) ? item : [item]));
}

export function absoluteUrl(value, baseUrl) {
  if (!value) return undefined;
  try {
    return new URL(value, baseUrl).toString();
  } catch {
    return undefined;
  }
}

export function extractLinks(html, baseUrl, pattern) {
  const matches = [...html.matchAll(/href=["']([^"']+)["']/gi)];
  const values = new Set();
  for (const match of matches) {
    const href = absoluteUrl(match[1], baseUrl);
    if (!href) continue;
    if (!pattern.test(href)) continue;
    values.add(href);
  }
  return [...values];
}

export function detectAuthFailure(html, finalUrl) {
  const lowered = html.toLowerCase();
  if (finalUrl && /(my-account|login|register|account\/login|account\/register)/i.test(finalUrl)) return true;
  return (
    lowered.includes("login to your account") ||
    lowered.includes("please log in") ||
    lowered.includes("create your account") ||
    lowered.includes("register –") ||
    lowered.includes("customer login") ||
    lowered.includes("password protected")
  );
}

export function buildCookieHeader(cookiePayload, domainHint) {
  const cookieArray = Array.isArray(cookiePayload)
    ? cookiePayload
    : Array.isArray(cookiePayload?.cookies)
      ? cookiePayload.cookies
      : [];

  const now = Date.now() / 1000;
  const filtered = cookieArray.filter((cookie) => {
    if (!cookie?.name || cookie?.value == null) return false;
    if (cookie.expires && Number(cookie.expires) > 0 && Number(cookie.expires) < now) return false;
    if (!domainHint) return true;
    return String(cookie.domain ?? "").includes(domainHint);
  });

  if (!filtered.length) {
    throw new Error(`No usable cookies were found for ${domainHint ?? "this vendor"}.`);
  }

  return filtered.map((cookie) => `${cookie.name}=${cookie.value}`).join("; ");
}

export async function loadCookieHeader(envKey, domainHint) {
  const filePath = process.env[envKey];
  if (!filePath) {
    throw new Error(`Missing ${envKey}. Provide a local cookie export JSON path via environment variable.`);
  }
  const payload = await readJson(filePath);
  if (!payload) {
    throw new Error(`Unable to read cookie export at ${filePath}.`);
  }
  return buildCookieHeader(payload, domainHint);
}

export async function fetchPage(url, { cookieHeader, extraHeaders = {} } = {}) {
  const headers = {
    ...DEFAULT_HEADERS,
    ...extraHeaders,
  };
  if (cookieHeader) headers.cookie = cookieHeader;

  const response = await fetch(url, {
    headers,
    redirect: "follow",
  });
  const text = await response.text();
  return {
    ok: response.ok,
    status: response.status,
    url: response.url,
    text,
  };
}

export function titleFromHtml(html) {
  return (
    extractMetaContent(html, "og:title") ||
    decodeEntities(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "").replace(/\s+/g, " ").trim() ||
    decodeEntities(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").replace(/\s+/g, " ").trim()
  );
}

export function firstImageFromHtml(html, baseUrl) {
  const metaImage = extractMetaContent(html, "og:image");
  if (metaImage) return absoluteUrl(metaImage, baseUrl);

  const imageMatch =
    html.match(/<img[^>]+class=["'][^"']*(?:wp-post-image|woocommerce-product-gallery__image)[^"']*["'][^>]+src=["']([^"']+)["']/i) ||
    html.match(/<img[^>]+src=["']([^"']+)["'][^>]+class=["'][^"']*(?:wp-post-image|woocommerce-product-gallery__image)[^"']*["']/i);

  return absoluteUrl(imageMatch?.[1], baseUrl);
}

export function priceFromHtml(html) {
  const metaPrice = extractMetaContent(html, "product:price:amount");
  if (metaPrice) return metaPrice;

  for (const item of extractJsonLdObjects(html)) {
    const offers = item?.offers;
    if (typeof offers?.price === "string" || typeof offers?.price === "number") {
      return String(offers.price);
    }
  }

  const text = stripHtml(html);
  return text.match(/\$\s?\d+(?:\.\d{1,2})?/)?.[0]?.replace(/\s+/g, "");
}

export function stockFromHtml(html) {
  for (const item of extractJsonLdObjects(html)) {
    const availability = item?.offers?.availability;
    if (typeof availability === "string") {
      if (availability.toLowerCase().includes("instock")) return "In stock";
      if (availability.toLowerCase().includes("outofstock")) return "Out of stock";
    }
  }

  const text = stripHtml(html).toLowerCase();
  if (text.includes("in stock")) return "In stock";
  if (text.includes("out of stock")) return "Out of stock";
  if (text.includes("sold out")) return "Sold out";
  return undefined;
}

export function certificateUrlFromHtml(html, baseUrl) {
  return extractLinks(html, baseUrl, /(coa|certificate|lab[- ]?report|lab[- ]?results|purity)/i)[0];
}

export function purityFromText(text) {
  const match = text.match(/\b(?:purity|assay)[^.%]{0,20}(\d{2,3}(?:\.\d+)?%)/i) || text.match(/\b(\d{2,3}(?:\.\d+)?%)\s*(?:purity|assay)\b/i);
  return match?.[1];
}

export function weightFromText(text) {
  const match = text.match(
    /\b\d+(?:\.\d+)?\s*(?:mg|mcg|g|iu|ml|capsules|tablets|tabs|vials)(?:\s*(?:\/|x|of|per)\s*\d+(?:\.\d+)?\s*(?:mg|mcg|g|iu|ml|capsules|tablets|tabs|vials))?/i,
  );
  return match?.[0];
}

export function aliasHintsFromTitle(title) {
  const normalized = normalizeForSearch(title);
  const hints = new Set();
  hints.add(normalized);
  for (const part of normalized.split(" ")) {
    if (part.length >= 3) hints.add(part);
  }
  return [...hints];
}

export function resolvePeptideId(title, aliasMap) {
  const normalizedTitle = normalizeForSearch(title);
  const orderedAliases = Object.keys(aliasMap).sort((left, right) => right.length - left.length);
  for (const alias of orderedAliases) {
    if (normalizedTitle.includes(alias)) return aliasMap[alias];
  }
  return undefined;
}

export function buildVendorProduct({
  id,
  vendorId,
  peptideId,
  slug,
  name,
  productUrl,
  imageUrl,
  price,
  purity,
  weight,
  stockStatus,
  aliasHints,
  certificateUrl,
  sourceSite,
  detailUrl,
  listUrl,
  notes,
  importMetaAttributes,
}) {
  const timestamp = new Date().toISOString();
  return {
    id,
    vendorId,
    peptideId,
    slug,
    name,
    productUrl,
    imageUrl,
    price,
    purity,
    weight,
    stockStatus,
    aliasHints,
    certificateUrl,
    importMeta: {
      sourceSite,
      fetchedAt: timestamp,
      detailUrl,
      listUrl,
      notes,
      attributes: importMetaAttributes,
      fieldOrigins: {
        productUrl: "vendor-ingestion",
        imageUrl: imageUrl ? "vendor-ingestion" : undefined,
        price: price ? "vendor-ingestion" : undefined,
        purity: purity ? "vendor-ingestion" : undefined,
        weight: weight ? "vendor-ingestion" : undefined,
        stockStatus: stockStatus ? "vendor-ingestion" : undefined,
        certificateUrl: certificateUrl ? "vendor-ingestion" : undefined,
      },
    },
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}
