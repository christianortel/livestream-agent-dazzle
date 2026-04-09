import path from "node:path";
import { VENDOR_ALIAS_MAP } from "../manual-aliases.mjs";
import {
  RAW_BASE_DIR,
  NORMALIZED_BASE_DIR,
  aliasHintsFromTitle,
  buildVendorProduct,
  certificateUrlFromHtml,
  detectAuthFailure,
  ensureDir,
  extractLinks,
  fetchPage,
  firstImageFromHtml,
  getRunDir,
  loadCookieHeader,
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

const VENDOR = "omegamino";
const SOURCE_SITE = "omegamino.net";
const VENDOR_ID = "vendor-omegamino";
const DOMAIN_HINT = "omegamino.net";
const START_URLS = ["https://omegamino.net/shop/"];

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
    name: "OmegAmino",
    description:
      "Authenticated peptide catalog vendor imported through the vendor-ingestion pipeline.",
    shortDescription: "Authenticated peptide catalog vendor.",
    websiteUrl: "https://omegamino.net/",
    peptideCount: 0,
    categories: ["Peptides", "Metabolic", "Supplies"],
    ratings: {},
    contact: [
      {
        label: "Website",
        value: "https://omegamino.net/",
        url: "https://omegamino.net/",
      },
    ],
    sourceId: "src-omegamino",
    couponCodes: [],
    featured: false,
    createdAt: now,
    updatedAt: now,
  };
}

function unresolvedClassificationForOmegAmino({ slug, title }) {
  const combined = `${title} ${slug}`.toLowerCase();
  if (/\b(needle|needles|insulin|pen)\b/.test(combined)) return "supply";
  if (/^oma[\s-]/i.test(title) || /^oma-/.test(slug)) return "formula-coded";
  return undefined;
}

function unresolvedNotesForOmegAmino(classification) {
  if (classification === "formula-coded") {
    return "Authenticated shelf row uses an OmA formula code without enough public identity detail to map it safely into a named compound.";
  }
  if (classification === "supply") {
    return "Tracked supply row kept on the vendor shelf, but not treated as a peptide compound entity.";
  }
  return "No safe peptide mapping found in the manual alias table.";
}

export async function capture(args) {
  const rawVendorDir = path.join(RAW_BASE_DIR, VENDOR);
  const runStamp = args.run ?? timestampStamp();
  const runDir = path.join(rawVendorDir, runStamp);
  await ensureDir(runDir);

  const cookieHeader = await loadCookieHeader("OMEGAMINO_COOKIE_FILE", DOMAIN_HINT);
  const queue = [...START_URLS];
  const seenListings = new Set();
  const seenProducts = new Set();
  const listingPages = [];
  const productPages = [];

  while (queue.length) {
    const url = queue.shift();
    if (!url || seenListings.has(url)) continue;
    seenListings.add(url);

    const response = await fetchPage(url, { cookieHeader });
    if (!response.ok) {
      throw new Error(`OmegAmino listing fetch failed (${response.status}) for ${url}`);
    }
    if (detectAuthFailure(response.text, response.url)) {
      throw new Error("OmegAmino authentication failed. Cookie file is missing, expired, or redirected to login.");
    }

    const fileName = `listing-${String(listingPages.length + 1).padStart(2, "0")}.html`;
    await writeText(path.join(runDir, fileName), response.text);
    listingPages.push({ url: response.url, fileName });

    for (const nextUrl of extractLinks(response.text, response.url, /\/(?:shop|product-category)\//i)) {
      if (!seenListings.has(nextUrl)) queue.push(nextUrl);
    }
    for (const productUrl of extractLinks(response.text, response.url, /\/product\//i)) {
      if (seenProducts.has(productUrl)) continue;
      seenProducts.add(productUrl);

      const productResponse = await fetchPage(productUrl, { cookieHeader });
      if (!productResponse.ok) continue;
      if (detectAuthFailure(productResponse.text, productResponse.url)) {
        throw new Error("OmegAmino authentication failed during product crawl.");
      }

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
  };
  await writeJson(path.join(runDir, "manifest.json"), manifest);
  return manifest;
}

export async function normalize(args) {
  const rawRunDir = await getRunDir(path.join(RAW_BASE_DIR, VENDOR), args.run);
  if (!rawRunDir) {
    throw new Error("No OmegAmino raw capture run found.");
  }

  const manifest = await readJson(path.join(rawRunDir, "manifest.json"));
  if (!manifest?.productPages?.length) {
    throw new Error("OmegAmino raw capture did not include any product pages.");
  }

  const normalizedRunDir = path.join(NORMALIZED_BASE_DIR, VENDOR, path.basename(rawRunDir));
  await ensureDir(normalizedRunDir);

  const aliasMap = VENDOR_ALIAS_MAP[VENDOR];
  const vendorProducts = [];
  const unresolvedProducts = [];

  for (const page of manifest.productPages) {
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
    const peptideId = resolvePeptideId(`${title} ${slug}`, aliasMap);

    if (!peptideId) {
      const classification = unresolvedClassificationForOmegAmino({ slug, title });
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
        classification,
        notes: unresolvedNotesForOmegAmino(classification),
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
        notes: "Imported from authenticated OmegAmino catalog capture.",
      }),
    );
  }

  const bundle = {
    vendor: VENDOR,
    sourceSite: SOURCE_SITE,
    fetchedAt: new Date().toISOString(),
    runNotes: [
      "Authenticated using a local cookie export file.",
      "Products without safe alias resolution were kept in unresolvedProducts.",
    ],
    vendors: [vendorRecord()],
    vendorProducts,
    unresolvedProducts,
  };

  await writeJson(path.join(normalizedRunDir, "bundle.json"), bundle);
  return bundle;
}
