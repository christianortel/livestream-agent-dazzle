import path from "node:path";
import { VENDOR_ALIAS_MAP } from "../manual-aliases.mjs";
import {
  RAW_BASE_DIR,
  NORMALIZED_BASE_DIR,
  aliasHintsFromTitle,
  buildVendorProduct,
  certificateUrlFromHtml,
  ensureDir,
  extractMetaContent,
  extractLinks,
  fetchPage,
  firstImageFromHtml,
  getRunDir,
  priceFromHtml,
  readJson,
  readText,
  resolvePeptideId,
  slugify,
  stockFromHtml,
  stripHtml,
  timestampStamp,
  titleFromHtml,
  weightFromText,
  writeJson,
  writeText,
  purityFromText,
} from "../shared.mjs";

const VENDOR = "activepharm";
const SOURCE_SITE = "theactivepharm.com";
const STORE_SITE = "store.theactivepharm.com";
const VENDOR_ID = "vendor-activepharm";
const START_URLS = ["https://theactivepharm.com/"];
const STORE_SITEMAP_INDEX_URL = "https://store.theactivepharm.com/sitemap.xml";
const STORE_SITEMAP_URL = "https://store.theactivepharm.com/sitemap-store.xml";

function productSlugFromUrl(url) {
  try {
    const parsed = new URL(url);
    const segments = parsed.pathname.split("/").filter(Boolean);
    const last = segments.at(-1);
    if (last && /^\d{8,}$/.test(last)) {
      return segments.at(-2) ?? slugify(url);
    }
    return last ?? slugify(url);
  } catch {
    return slugify(url);
  }
}

function extractSitemapUrls(xml, pattern) {
  const matches = [...xml.matchAll(/<loc>([^<]+)<\/loc>/gi)];
  const urls = new Set();
  for (const match of matches) {
    const url = match[1]?.trim();
    if (!url) continue;
    if (pattern && !pattern.test(url)) continue;
    urls.add(url);
  }
  return [...urls];
}

function titleFromSlug(slug) {
  if (!slug) return undefined;
  if (/^[a-f0-9]{10,}$/i.test(slug) && !slug.includes("-")) {
    return undefined;
  }
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => {
      if (/^\d+(?:mg|mcg|ml|iu)$/i.test(part)) return part.toUpperCase();
      if (/^[a-z]{1,3}\d+$/i.test(part)) return part.toUpperCase();
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(" ");
}

function matchedPeptideIds(title, aliasMap) {
  const normalizedTitle = title.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  const matchedAliases = Object.entries(aliasMap)
    .filter(([alias]) => normalizedTitle.includes(alias))
    .sort((left, right) => right[0].length - left[0].length);
  const keptAliases = [];

  for (const [alias, peptideId] of matchedAliases) {
    const coveredByLongerAlias = keptAliases.some(
      (candidate) => candidate.peptideId !== peptideId && candidate.alias.includes(alias),
    );
    if (coveredByLongerAlias) continue;
    keptAliases.push({ alias, peptideId });
  }

  const matched = new Set();
  for (const { peptideId } of keptAliases) {
    matched.add(peptideId);
  }
  return [...matched];
}

function isProviderOnlyPrivateLabelSlug(slug) {
  return /^[a-z]?[a-f0-9]{9,}$/i.test(slug);
}

function unresolvedClassificationForActivePharm({ slug, title, looksLikeBlend }) {
  if (looksLikeBlend) return "blend-heavy";
  if (isProviderOnlyPrivateLabelSlug(slug) || /^activepharm product\b/i.test(title)) {
    return "provider-only-private-label";
  }
  return "opaque";
}

function vendorRecord() {
  const now = new Date().toISOString();
  return {
    id: VENDOR_ID,
    slug: VENDOR,
    name: "ActivePharm",
    description: "Public peptide catalog vendor imported through the vendor-ingestion pipeline.",
    shortDescription: "Public peptide catalog vendor.",
    websiteUrl: "https://theactivepharm.com/",
    peptideCount: 0,
    categories: ["Peptides"],
    ratings: {},
    contact: [
      {
        label: "Website",
        value: "https://theactivepharm.com/",
        url: "https://theactivepharm.com/",
      },
    ],
    couponCodes: [],
    featured: false,
    createdAt: now,
    updatedAt: now,
  };
}

export async function capture(args) {
  const rawVendorDir = path.join(RAW_BASE_DIR, VENDOR);
  const runStamp = args.run ?? timestampStamp();
  const runDir = path.join(rawVendorDir, runStamp);
  await ensureDir(runDir);

  const queue = [...START_URLS];
  const seenListings = new Set();
  const seenProducts = new Set();
  const listingPages = [];
  const productPages = [];
  const warnings = [];

  while (queue.length) {
    const url = queue.shift();
    if (!url || seenListings.has(url)) continue;
    seenListings.add(url);
    const response = await fetchPage(url);
    if (!response.ok) {
      throw new Error(`ActivePharm listing fetch failed (${response.status}) for ${url}`);
    }

    const fileName = `listing-${String(listingPages.length + 1).padStart(2, "0")}.html`;
    await writeText(path.join(runDir, fileName), response.text);
    listingPages.push({ url: response.url, fileName });

    for (const nextUrl of extractLinks(response.text, response.url, /\/(?:collections|shop|category)\//i)) {
      if (!seenListings.has(nextUrl)) queue.push(nextUrl);
    }
    for (const productUrl of extractLinks(response.text, response.url, /\/(?:products|product)\//i)) {
      if (seenProducts.has(productUrl)) continue;
      seenProducts.add(productUrl);

      const productResponse = await fetchPage(productUrl);
      if (!productResponse.ok) continue;

      const productSlug = productSlugFromUrl(productResponse.url);
      const productFileName = `product-${productSlug}.html`;
      await writeText(path.join(runDir, productFileName), productResponse.text);
      productPages.push({ url: productResponse.url, slug: productSlug, fileName: productFileName });
    }
  }

  const storeSitemapIndexResponse = await fetchPage(STORE_SITEMAP_INDEX_URL);
  if (storeSitemapIndexResponse.ok) {
    const fileName = "store-sitemap-index.xml";
    await writeText(path.join(runDir, fileName), storeSitemapIndexResponse.text);
    listingPages.push({ url: storeSitemapIndexResponse.url, fileName });
  } else {
    warnings.push(`Store sitemap index fetch failed (${storeSitemapIndexResponse.status}).`);
  }

  const storeSitemapResponse = await fetchPage(STORE_SITEMAP_URL);
  if (storeSitemapResponse.ok) {
    const fileName = "store-sitemap.xml";
    await writeText(path.join(runDir, fileName), storeSitemapResponse.text);
    listingPages.push({ url: storeSitemapResponse.url, fileName });

    for (const productUrl of extractSitemapUrls(storeSitemapResponse.text, /\/products\//i)) {
      if (seenProducts.has(productUrl)) continue;
      seenProducts.add(productUrl);
      productPages.push({
        url: productUrl,
        slug: productSlugFromUrl(productUrl),
        fileName: null,
      });
    }
  } else {
    warnings.push(`Store sitemap fetch failed (${storeSitemapResponse.status}).`);
  }

  const manifest = {
    vendor: VENDOR,
    sourceSite: SOURCE_SITE,
    fetchedAt: new Date().toISOString(),
    listingPages,
    productPages,
    warnings,
  };
  await writeJson(path.join(runDir, "manifest.json"), manifest);
  return manifest;
}

export async function normalize(args) {
  const rawRunDir = await getRunDir(path.join(RAW_BASE_DIR, VENDOR), args.run);
  if (!rawRunDir) {
    throw new Error("No ActivePharm raw capture run found.");
  }

  const manifest = await readJson(path.join(rawRunDir, "manifest.json"));
  const normalizedRunDir = path.join(NORMALIZED_BASE_DIR, VENDOR, path.basename(rawRunDir));
  await ensureDir(normalizedRunDir);

  const aliasMap = VENDOR_ALIAS_MAP[VENDOR];
  const vendorProducts = [];
  const unresolvedProducts = [];

  for (const page of manifest.productPages ?? []) {
    const slug = productSlugFromUrl(page.url);
    let rawHtml = "";
    let title;
    let pageText = "";
    let imageUrl;
    let price;
    let purity;
    let weight;
    let stockStatus;
    let certificateUrl;

    if (page.fileName) {
      rawHtml = await readText(path.join(rawRunDir, page.fileName));
      title = titleFromHtml(rawHtml);
      pageText = stripHtml(rawHtml);
      imageUrl = firstImageFromHtml(rawHtml, page.url);
      price = priceFromHtml(rawHtml);
      purity = purityFromText(pageText);
      weight = weightFromText(`${title ?? ""} ${pageText}`);
      stockStatus = stockFromHtml(rawHtml);
      certificateUrl = certificateUrlFromHtml(rawHtml, page.url);
    } else {
      title = titleFromSlug(slug) ?? `ActivePharm product ${slug}`;
    }

    if (!title) continue;

    const aliasHints = aliasHintsFromTitle(title);
    const matchedIds = matchedPeptideIds(title, aliasMap);
    const looksLikeBlend = /\bblend\b/i.test(title) || matchedIds.length > 1;
    const peptideId = matchedIds.length === 1 ? matchedIds[0] : undefined;
    const gatedMetadataNote =
      "Exact product URL recovered from the gated ActivePharm Zoho store sitemap. Product metadata remains unavailable without store access.";

    if (!peptideId) {
      const classification = unresolvedClassificationForActivePharm({ slug, title, looksLikeBlend });
      const normalizedName =
        classification === "provider-only-private-label"
          ? `Provider-only private-label shell (${slug})`
          : title;
      unresolvedProducts.push({
        vendorId: VENDOR_ID,
        slug,
        name: normalizedName,
        productUrl: page.url,
        imageUrl,
        price,
        purity,
        weight,
        stockStatus,
        aliasHints,
        classification,
        notes:
          classification === "blend-heavy"
            ? `Multiple actives or blend naming detected. ${gatedMetadataNote}`
            : classification === "provider-only-private-label"
              ? `Provider-only private-label shell recovered from the gated ActivePharm Zoho sitemap. ${gatedMetadataNote}`
              : page.fileName
                ? "No safe peptide mapping found in the manual alias table."
                : `No safe peptide mapping found in the manual alias table. ${gatedMetadataNote}`,
        capturedAt: new Date().toISOString(),
      });
      continue;
    }

    vendorProducts.push(
      buildVendorProduct({
        id: `product-${VENDOR}-${slug}`,
        vendorId: VENDOR_ID,
        peptideId,
        slug: `${VENDOR}-${slug}`,
        name: title,
        productUrl: page.url,
        imageUrl,
        price,
        purity,
        weight,
        stockStatus,
        aliasHints,
        certificateUrl,
        sourceSite: SOURCE_SITE,
        detailUrl: page.url,
        notes: page.fileName
          ? "Imported from public ActivePharm catalog capture."
          : gatedMetadataNote,
      }),
    );
  }

  const bundle = {
    vendor: VENDOR,
    sourceSite: SOURCE_SITE,
    fetchedAt: new Date().toISOString(),
    runNotes: [
      "Imported from public marketing pages and the gated Zoho store sitemap.",
      ...(manifest.warnings ?? []),
    ],
    vendors: [vendorRecord()],
    vendorProducts,
    unresolvedProducts,
  };

  await writeJson(path.join(normalizedRunDir, "bundle.json"), bundle);
  return bundle;
}
