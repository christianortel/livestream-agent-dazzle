import fs from "node:fs/promises";
import path from "node:path";
import { VENDOR_ALIAS_MAP } from "../manual-aliases.mjs";
import {
  RAW_BASE_DIR,
  NORMALIZED_BASE_DIR,
  aliasHintsFromTitle,
  buildVendorProduct,
  certificateUrlFromHtml,
  ensureDir,
  extractLinks,
  extractMetaContent,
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

const VENDOR = "alpha-biomed-labs";
const SOURCE_SITE = "alphabiomedlabs.com";
const VENDOR_ID = "vendor-alpha-biomed-labs";
const START_URLS = ["https://alphabiomedlabs.com/collections/all-peptides"];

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

function productSlugFromUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.pathname.split("/").filter(Boolean).at(-1) ?? slugify(url);
  } catch {
    return slugify(url);
  }
}

function vendorRecord() {
  const now = new Date().toISOString();
  return {
    id: VENDOR_ID,
    slug: VENDOR,
    name: "Alpha Bio Med Labs",
    description: "Public peptide catalog vendor imported through the vendor-ingestion pipeline.",
    shortDescription: "Public peptide catalog vendor.",
    websiteUrl: "https://alphabiomedlabs.com/",
    peptideCount: 0,
    categories: ["Peptides"],
    ratings: {},
    contact: [
      {
        label: "Website",
        value: "https://alphabiomedlabs.com/",
        url: "https://alphabiomedlabs.com/",
      },
    ],
    couponCodes: [],
    featured: false,
    createdAt: now,
    updatedAt: now,
  };
}

async function buildManifestFromRawDir(rawRunDir) {
  const dirEntries = await fs.readdir(rawRunDir, { withFileTypes: true });
  const fileNames = dirEntries.filter((entry) => entry.isFile()).map((entry) => entry.name);
  const listingFiles = fileNames.filter((name) => /^listing-\d+\.html$/i.test(name)).sort();
  const productFiles = fileNames.filter((name) => /^product-.*\.html$/i.test(name)).sort();

  const listingPages = listingFiles.map((fileName, index) => ({
    url: index === 0 ? START_URLS[0] : `${START_URLS[0]}?page=${index + 1}`,
    fileName,
  }));

  const productPages = [];
  for (const fileName of productFiles) {
    const rawHtml = await readText(path.join(rawRunDir, fileName));
    const inferredUrl =
      extractMetaContent(rawHtml, "og:url") ??
      `https://${SOURCE_SITE}/products/${fileName.replace(/^product-/, "").replace(/\.html$/i, "")}`;
    productPages.push({
      url: inferredUrl,
      slug: productSlugFromUrl(inferredUrl),
      fileName,
    });
  }

  return {
    vendor: VENDOR,
    sourceSite: SOURCE_SITE,
    fetchedAt: new Date().toISOString(),
    listingPages,
    productPages,
    warnings: ["Manifest was reconstructed from raw HTML files after an incomplete capture run."],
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
      if (response.status === 429) {
        warnings.push(`Rate limited on listing capture (${response.status}) for ${url}. Partial run retained.`);
        break;
      }

      warnings.push(`Listing fetch failed (${response.status}) for ${url}. Skipping this page.`);
      continue;
    }

    const fileName = `listing-${String(listingPages.length + 1).padStart(2, "0")}.html`;
    await writeText(path.join(runDir, fileName), response.text);
    listingPages.push({ url: response.url, fileName });

    for (const nextUrl of extractLinks(response.text, response.url, /\/collections\//i)) {
      if (!seenListings.has(nextUrl)) queue.push(nextUrl);
    }
    for (const productUrl of extractLinks(response.text, response.url, /\/products\//i)) {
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
    throw new Error("No Alpha Bio Med Labs raw capture run found.");
  }

  let manifest = await readJson(path.join(rawRunDir, "manifest.json"));
  if (!manifest?.productPages?.length) {
    manifest = await buildManifestFromRawDir(rawRunDir);
  }
  const normalizedRunDir = path.join(NORMALIZED_BASE_DIR, VENDOR, path.basename(rawRunDir));
  await ensureDir(normalizedRunDir);

  const aliasMap = VENDOR_ALIAS_MAP[VENDOR];
  const vendorProducts = [];
  const unresolvedProducts = [];

  for (const page of manifest.productPages ?? []) {
    const rawHtml = await readText(path.join(rawRunDir, page.fileName));
    const title = titleFromHtml(rawHtml);
    if (!title) continue;

    const pageText = stripHtml(rawHtml);
    const slug = productSlugFromUrl(page.url);
    const imageUrl = firstImageFromHtml(rawHtml, page.url);
    const price = priceFromHtml(rawHtml);
    const purity = purityFromText(pageText);
    const weight = weightFromText(`${title} ${pageText}`);
    const stockStatus = stockFromHtml(rawHtml);
    const certificateUrl = certificateUrlFromHtml(rawHtml, page.url);
    const aliasHints = aliasHintsFromTitle(title);
    const matchedIds = matchedPeptideIds(title, aliasMap);
    const resolvedPeptideId = resolvePeptideId(title, aliasMap);
    const looksLikeBlend =
      /\b(?:blend|stack)\b/i.test(title) ||
      matchedIds.length > 1 ||
      (title.includes("/") && matchedIds.length >= 1);
    const isExactBlendEntity =
      Boolean(resolvedPeptideId) &&
      /^pepti-/.test(resolvedPeptideId) &&
      /(blend|complex)/.test(resolvedPeptideId);
    const peptideId = looksLikeBlend && !isExactBlendEntity ? undefined : resolvedPeptideId;

    if (!peptideId) {
      unresolvedProducts.push({
        vendorId: VENDOR_ID,
        slug,
        name: title,
        productUrl: page.url,
        imageUrl,
        price,
        purity,
        weight,
        stockStatus,
        aliasHints,
        notes: looksLikeBlend
          ? "Multiple actives or blend naming detected. Kept unresolved on purpose instead of forcing a single-peptide mapping."
          : "No safe peptide mapping found in the manual alias table.",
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
        notes: "Imported from public Alpha Bio Med Labs catalog capture.",
      }),
    );
  }

  const bundle = {
    vendor: VENDOR,
    sourceSite: SOURCE_SITE,
    fetchedAt: new Date().toISOString(),
    runNotes: ["Imported from public catalog pages.", ...(manifest.warnings ?? [])],
    vendors: [vendorRecord()],
    vendorProducts,
    unresolvedProducts,
  };

  await writeJson(path.join(normalizedRunDir, "bundle.json"), bundle);
  return bundle;
}
