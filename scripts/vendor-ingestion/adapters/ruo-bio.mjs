import path from "node:path";
import { VENDOR_ALIAS_MAP } from "../manual-aliases.mjs";
import {
  RAW_BASE_DIR,
  NORMALIZED_BASE_DIR,
  aliasHintsFromTitle,
  buildVendorProduct,
  ensureDir,
  fetchPage,
  getRunDir,
  readJson,
  resolvePeptideId,
  slugify,
  timestampStamp,
  weightFromText,
  writeJson,
  writeText,
} from "../shared.mjs";

const VENDOR = "ruo-bio";
const SOURCE_SITE = "ruo.bio";
const VENDOR_ID = "vendor-ruo-bio";
const PRODUCT_SITEMAP_URL = "https://ruo.bio/product-sitemap.xml";

function productSlugFromUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.pathname.split("/").filter(Boolean).at(-1) ?? slugify(url);
  } catch {
    return slugify(url);
  }
}

function titleFromSlug(slug) {
  return slug
    .replace(/-coming-soon$/i, "")
    .split("-")
    .filter(Boolean)
    .map((part) => {
      if (/^\d+(?:mg|mcg|ml|iu|x)?$/i.test(part)) return part.toUpperCase();
      if (/^[a-z]{1,5}\d+(?:[a-z]+)?$/i.test(part)) return part.toUpperCase();
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(" ");
}

function unresolvedClassificationForRuoBio({ slug, title }) {
  const combined = `${title} ${slug}`.toLowerCase();
  if (/\bice\s*pack\b/.test(combined)) return "supply";
  if (/\baccess\s*code\b/.test(combined)) return "opaque";
  if (/\badamax\b/.test(combined)) return "opaque";
  if (/^[a-z]+\d+[a-z0-9-]*$/i.test(slug)) return "opaque";
  return undefined;
}

function unresolvedNotesForRuoBio(classification) {
  if (classification === "supply") {
    return "Tracked support/supply row kept on the vendor shelf, but not treated as a peptide compound entity.";
  }
  if (classification === "opaque") {
    return "Tracked RUO.bio row still lacks a safe public compound identity, so it remains outside mapped compound cards.";
  }
  return "No safe peptide mapping found in the RUO.bio alias table.";
}

function extractSitemapEntries(xml) {
  const blocks = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/gi)];
  return blocks
    .map((match) => {
      const block = match[1];
      const productUrl = block.match(/<loc>(.*?)<\/loc>/i)?.[1]?.trim();
      if (!productUrl || !/\/product\//i.test(productUrl)) return null;

      return {
        productUrl,
        slug: productSlugFromUrl(productUrl),
        imageUrl: block.match(/<image:loc>(.*?)<\/image:loc>/i)?.[1]?.trim(),
      };
    })
    .filter(Boolean);
}

function vendorRecord(productCount) {
  const now = new Date().toISOString();
  return {
    id: VENDOR_ID,
    slug: VENDOR,
    name: "RUO.bio",
    description:
      "Public sitemap-backed peptide catalog vendor with exact product routes exposed while richer product detail currently resolves through the registration shell.",
    shortDescription: "Public exact product routes with register-gated detail.",
    websiteUrl: "https://ruo.bio/",
    peptideCount: 0,
    categories: ["Peptides", "Bioregulators", "Support"],
    ratings: {},
    contact: [
      {
        label: "Website",
        value: "https://ruo.bio/",
        url: "https://ruo.bio/",
      },
      {
        label: "Shop",
        value: "https://ruo.bio/shop/",
        url: "https://ruo.bio/shop/",
      },
    ],
    couponCodes: ["TAT"],
    featured: false,
    importMeta: {
      sourceSite: SOURCE_SITE,
      fetchedAt: now,
      listUrl: "https://ruo.bio/shop/",
      detailUrl: PRODUCT_SITEMAP_URL,
      notes:
        "Exact RUO.bio product routes are recoverable from the public product sitemap, but direct product detail currently resolves through the registration shell.",
      attributes: {
        detailShellGate: "register",
        publicExactSlugProducts: String(productCount),
      },
      fieldOrigins: {
        description: "vendor-ingestion",
        contact: "vendor-ingestion",
      },
    },
    createdAt: now,
    updatedAt: now,
  };
}

export async function capture(args) {
  const rawVendorDir = path.join(RAW_BASE_DIR, VENDOR);
  const runStamp = args.run ?? timestampStamp();
  const runDir = path.join(rawVendorDir, runStamp);
  await ensureDir(runDir);

  const response = await fetchPage(PRODUCT_SITEMAP_URL);
  if (!response.ok) {
    throw new Error(`RUO.bio sitemap fetch failed (${response.status}) for ${PRODUCT_SITEMAP_URL}`);
  }

  await writeText(path.join(runDir, "listing-product-sitemap.xml"), response.text);
  const productPages = extractSitemapEntries(response.text);

  const manifest = {
    vendor: VENDOR,
    sourceSite: SOURCE_SITE,
    fetchedAt: new Date().toISOString(),
    listingPages: [
      {
        key: "product-sitemap",
        label: "Product sitemap",
        url: response.url,
        requestedUrl: PRODUCT_SITEMAP_URL,
        fileName: "listing-product-sitemap.xml",
        status: response.status,
      },
    ],
    productPages,
  };
  await writeJson(path.join(runDir, "manifest.json"), manifest);
  return manifest;
}

export async function normalize(args) {
  const rawRunDir = await getRunDir(path.join(RAW_BASE_DIR, VENDOR), args.run);
  if (!rawRunDir) {
    throw new Error("No RUO.bio raw capture run found.");
  }

  const manifest = await readJson(path.join(rawRunDir, "manifest.json"));
  if (!manifest?.productPages?.length) {
    throw new Error("RUO.bio raw capture did not include any product pages.");
  }

  const normalizedRunDir = path.join(NORMALIZED_BASE_DIR, VENDOR, path.basename(rawRunDir));
  await ensureDir(normalizedRunDir);

  const aliasMap = VENDOR_ALIAS_MAP[VENDOR];
  const vendorProducts = [];
  const unresolvedProducts = [];

  for (const page of manifest.productPages) {
    const name = titleFromSlug(page.slug);
    const peptideId = resolvePeptideId(`${name} ${page.slug}`, aliasMap);
    const notes =
      "Exact RUO.bio product route recovered from the public sitemap. Richer product detail currently resolves through the registration shell.";

    if (!peptideId) {
      const classification = unresolvedClassificationForRuoBio({ slug: page.slug, title: name });
      unresolvedProducts.push({
        vendorId: VENDOR_ID,
        slug: page.slug,
        name,
        productUrl: page.productUrl,
        imageUrl: page.imageUrl,
        aliasHints: aliasHintsFromTitle(name),
        classification,
        notes: `${notes} ${unresolvedNotesForRuoBio(classification)}`,
        capturedAt: new Date().toISOString(),
      });
      continue;
    }

    vendorProducts.push(
      buildVendorProduct({
        id: `product-${VENDOR}-${page.slug}`,
        vendorId: VENDOR_ID,
        peptideId,
        slug: `${VENDOR}-${page.slug}`,
        name,
        productUrl: page.productUrl,
        imageUrl: page.imageUrl,
        weight: weightFromText(name),
        aliasHints: aliasHintsFromTitle(name),
        sourceSite: SOURCE_SITE,
        detailUrl: page.productUrl,
        listUrl: "https://ruo.bio/shop/",
        notes,
      }),
    );
  }

  const bundle = {
    vendor: VENDOR,
    sourceSite: SOURCE_SITE,
    fetchedAt: new Date().toISOString(),
    runNotes: [
      "Imported from the public RUO.bio product sitemap.",
      "Exact product routes are visible, but direct product detail currently resolves through the registration shell.",
    ],
    vendors: [vendorRecord(vendorProducts.length + unresolvedProducts.length)],
    vendorProducts,
    unresolvedProducts,
  };

  await writeJson(path.join(normalizedRunDir, "bundle.json"), bundle);
  return bundle;
}
