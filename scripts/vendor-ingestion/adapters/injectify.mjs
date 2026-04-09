import path from "node:path";
import { VENDOR_ALIAS_MAP } from "../manual-aliases.mjs";
import {
  RAW_BASE_DIR,
  NORMALIZED_BASE_DIR,
  absoluteUrl,
  aliasHintsFromTitle,
  buildVendorProduct,
  ensureDir,
  fetchPage,
  getRunDir,
  readJson,
  resolvePeptideId,
  slugify,
  stripHtml,
  timestampStamp,
  weightFromText,
  writeJson,
  writeText,
} from "../shared.mjs";

const VENDOR = "injectify";
const SOURCE_SITE = "us.injectify.is";
const VENDOR_ID = "vendor-injectify";
const START_PAGES = [
  {
    key: "home",
    label: "Homepage",
    url: "https://us.injectify.is/",
  },
  {
    key: "testing",
    label: "Testing hub",
    url: "https://us.injectify.is/testing/",
  },
  {
    key: "shop",
    label: "Shop shell",
    url: "https://us.injectify.is/shop/",
  },
];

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
    .split("-")
    .filter(Boolean)
    .map((part) => {
      if (/^\d+(?:mg|mcg|ml|iu|x)$/i.test(part)) return part.toUpperCase();
      if (/^[a-z]{1,4}\d+(?:[a-z]+)?$/i.test(part)) return part.toUpperCase();
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(" ");
}

function cleanText(value) {
  return stripHtml(value).replace(/\s+/g, " ").trim();
}

function extractInjectifyWeight(name, summary) {
  const combined = `${name ?? ""} ${summary ?? ""}`;
  const normalized = combined.replace(/,/g, "");
  const totalMatch =
    normalized.match(/\b(?:one|total of)\s+(\d+(?:\.\d+)?)\s*mg\b/i) ??
    normalized.match(/\b(\d+(?:\.\d+)?)\s*mg\s+vial\b/i);
  if (totalMatch?.[1]) return `${totalMatch[1]} mg`;

  const weightMatches = [
    ...normalized.matchAll(/\b(\d+(?:\.\d+)?\s*mg(?:\s*\/\s*\d+(?:\.\d+)?\s*mg)?)\b/gi),
  ].map((match) => match[1].replace(/\s+/g, ""));

  if (!weightMatches.length) return weightFromText(normalized);

  const blended = weightMatches.find((match) => match.includes("/"));
  if (blended) return blended;
  return weightMatches.at(-1);
}

function extractLastTaggedText(fragment, tagPattern) {
  const matches = [...fragment.matchAll(new RegExp(`<${tagPattern}[^>]*>([\\s\\S]*?)<\\/${tagPattern}>`, "gi"))];
  return cleanText(matches.at(-1)?.[1] ?? "");
}

function extractLastImageSource(fragment, baseUrl) {
  const matches = [...fragment.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)];
  return absoluteUrl(matches.at(-1)?.[1], baseUrl);
}

function extractHomepageEntries(html, baseUrl) {
  const blocks = [...html.matchAll(/<li class="shop_slider_li[\s\S]*?<\/li>/gi)];
  const entries = [];

  for (const match of blocks) {
    const block = match[0];
    const hrefMatch = block.match(/<a[^>]+href=["']([^"']*\/product\/[^"']+)["'][^>]*>/i);
    if (!hrefMatch?.[1]) continue;

    const productUrl = absoluteUrl(hrefMatch[1], baseUrl);
    if (!productUrl) continue;

    const title =
      hrefMatch[0].match(/aria-label=["']([^"']+)["']/i)?.[1] ?? titleFromSlug(productSlugFromUrl(productUrl));
    const imageUrl = absoluteUrl(block.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1], baseUrl);
    const priceAmount = block.match(/Current price is:\s*(?:&#0*36;|&#036;|\$)\s*([0-9]+(?:\.[0-9]{1,2})?)/i)?.[1];

    entries.push({
      productUrl,
      slug: productSlugFromUrl(productUrl),
      name: cleanText(title),
      imageUrl,
      price: priceAmount ? `$${priceAmount}` : undefined,
      sourceLabels: ["Homepage"],
      sourcePageUrls: [baseUrl],
      publicTestingEvidence: false,
    });
  }

  return entries;
}

function extractTestingEntries(html, baseUrl) {
  const linkMatches = [...html.matchAll(/<a[^>]+href=["']([^"']*\/product\/[^"']+)["'][^>]*>/gi)];
  const entries = [];

  for (const match of linkMatches) {
    const productUrl = absoluteUrl(match[1], baseUrl);
    if (!productUrl) continue;

    const start = Math.max(0, (match.index ?? 0) - 2500);
    const end = Math.min(html.length, (match.index ?? 0) + 800);
    const fragment = html.slice(start, end);
    const title =
      extractLastTaggedText(fragment, "h[1-6]") ||
      titleFromSlug(productSlugFromUrl(productUrl));
    const summary = extractLastTaggedText(fragment, "p");
    const imageUrl = extractLastImageSource(fragment, baseUrl);

    if (!title || title === "Login" || title === "Lab test results & quality assurance") continue;
    if (title.toLowerCase().includes("oral bioavailability study")) continue;

    entries.push({
      productUrl,
      slug: productSlugFromUrl(productUrl),
      name: title,
      imageUrl,
      summary: summary || undefined,
      sourceLabels: ["Testing hub"],
      sourcePageUrls: [baseUrl],
      publicTestingEvidence: true,
    });
  }

  return entries;
}

function mergeCaptureEntries(entries) {
  const merged = new Map();

  for (const entry of entries) {
    const existing = merged.get(entry.productUrl);
    if (!existing) {
      merged.set(entry.productUrl, {
        ...entry,
        sourceLabels: [...entry.sourceLabels],
        sourcePageUrls: [...entry.sourcePageUrls],
      });
      continue;
    }

    merged.set(entry.productUrl, {
      ...existing,
      name: existing.name || entry.name,
      imageUrl: existing.imageUrl || entry.imageUrl,
      price: existing.price || entry.price,
      summary: existing.summary || entry.summary,
      publicTestingEvidence: existing.publicTestingEvidence || entry.publicTestingEvidence,
      sourceLabels: [...new Set([...existing.sourceLabels, ...entry.sourceLabels])],
      sourcePageUrls: [...new Set([...existing.sourcePageUrls, ...entry.sourcePageUrls])],
    });
  }

  return [...merged.values()];
}

function vendorRecord(productCount) {
  const now = new Date().toISOString();
  return {
    id: VENDOR_ID,
    slug: VENDOR,
    name: "Injectify",
    description:
      "Testing-forward research-material vendor profile with a public homepage, public testing hub, and publicly recoverable exact product slugs even though direct product detail currently resolves through the registration shell.",
    shortDescription: "Public testing hub and exact product slugs with register-gated detail shells.",
    websiteUrl: "https://us.injectify.is/",
    peptideCount: 0,
    categories: ["Peptides", "Blends", "Support"],
    ratings: {},
    contact: [
      {
        label: "Website",
        value: "https://us.injectify.is/",
        url: "https://us.injectify.is/",
      },
      {
        label: "Testing",
        value: "https://us.injectify.is/testing/",
        url: "https://us.injectify.is/testing/",
      },
      {
        label: "Shop",
        value: "https://us.injectify.is/shop/",
        url: "https://us.injectify.is/shop/",
      },
      {
        label: "Email",
        value: "support@injectify.is",
        url: "mailto:support@injectify.is",
      },
    ],
    sourceId: "src-injectify",
    couponCodes: [],
    featured: false,
    importMeta: {
      sourceSite: SOURCE_SITE,
      fetchedAt: now,
      detailUrl: "https://us.injectify.is/testing/",
      notes:
        "Public product routes are recoverable from the homepage and testing hub, but direct product detail still resolves through the register shell.",
      attributes: {
        detailShellGate: "register",
        publicTestingPage: "true",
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

  const listingPages = [];
  const capturedEntries = [];

  for (const page of START_PAGES) {
    const response = await fetchPage(page.url);
    if (!response.ok) {
      throw new Error(`Injectify listing fetch failed (${response.status}) for ${page.url}`);
    }

    const fileName = `listing-${page.key}.html`;
    await writeText(path.join(runDir, fileName), response.text);
    listingPages.push({
      key: page.key,
      label: page.label,
      url: response.url,
      requestedUrl: page.url,
      fileName,
      status: response.status,
    });

    if (page.key === "home") {
      capturedEntries.push(...extractHomepageEntries(response.text, response.url));
    }
    if (page.key === "testing") {
      capturedEntries.push(...extractTestingEntries(response.text, response.url));
    }
  }

  const mergedEntries = mergeCaptureEntries(capturedEntries);
  const productPages = [];

  for (const entry of mergedEntries) {
    const response = await fetchPage(entry.productUrl);
    const fileName = `product-${entry.slug}.html`;
    await writeText(path.join(runDir, fileName), response.text);
    productPages.push({
      ...entry,
      requestedUrl: entry.productUrl,
      finalUrl: response.url,
      status: response.status,
      fileName,
    });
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
    throw new Error("No Injectify raw capture run found.");
  }

  const manifest = await readJson(path.join(rawRunDir, "manifest.json"));
  if (!manifest?.productPages?.length) {
    throw new Error("Injectify raw capture did not include any product pages.");
  }

  const normalizedRunDir = path.join(NORMALIZED_BASE_DIR, VENDOR, path.basename(rawRunDir));
  await ensureDir(normalizedRunDir);

  const aliasMap = VENDOR_ALIAS_MAP[VENDOR];
  const vendorProducts = [];
  const unresolvedProducts = [];

  for (const page of manifest.productPages) {
    const peptideId = resolvePeptideId(`${page.name} ${page.slug}`, aliasMap);
    const gatedDetail = String(page.finalUrl ?? "").includes("/register/");
    const noteParts = [];

    if (page.publicTestingEvidence) {
      noteParts.push("Exact Injectify product slug is public, and the public testing page exposes linked testing evidence.");
    } else {
      noteParts.push("Exact Injectify product slug is publicly exposed in homepage HTML.");
    }
    if (gatedDetail) {
      noteParts.push("The direct product route currently resolves through the register shell.");
    }
    if (page.slug === "bpc-157-tb500-10x-bundle") {
      noteParts.push("This is a bulk multi-vial shelf listing rather than the single-vial blend page.");
    }

    const sharedFields = {
      vendorId: VENDOR_ID,
      slug: page.slug,
      name: page.name,
      productUrl: page.productUrl,
      imageUrl: page.imageUrl,
      price: page.price,
      aliasHints: aliasHintsFromTitle(page.name),
      notes: noteParts.join(" ").trim(),
      capturedAt: new Date().toISOString(),
    };

    if (!peptideId) {
      unresolvedProducts.push({
        ...sharedFields,
        summary: page.summary,
        notes: `${sharedFields.notes} No safe peptide mapping found in the Injectify alias table.`,
      });
      continue;
    }

    vendorProducts.push(
      buildVendorProduct({
        id: `product-${VENDOR}-${page.slug}`,
        vendorId: VENDOR_ID,
        peptideId,
        slug: `${VENDOR}-${page.slug}`,
        name: page.name,
        productUrl: page.productUrl,
        imageUrl: page.imageUrl,
        price: page.price,
        weight: extractInjectifyWeight(page.name, page.summary),
        aliasHints: aliasHintsFromTitle(page.name),
        sourceSite: SOURCE_SITE,
        detailUrl: page.productUrl,
        listUrl: page.publicTestingEvidence
          ? "https://us.injectify.is/testing/"
          : "https://us.injectify.is/",
        notes: sharedFields.notes,
        importMetaAttributes: page.publicTestingEvidence
          ? {
              publicTestingEvidence: page.slug,
            }
          : undefined,
      }),
    );
  }

  const bundle = {
    vendor: VENDOR,
    sourceSite: SOURCE_SITE,
    fetchedAt: new Date().toISOString(),
    runNotes: [
      "Imported from the public homepage, public testing hub, and register-shell product-route checks.",
      "Exact product routes remain public even when deeper product detail resolves through registration.",
    ],
    vendors: [vendorRecord(vendorProducts.length + unresolvedProducts.length)],
    vendorProducts,
    unresolvedProducts,
  };

  await writeJson(path.join(normalizedRunDir, "bundle.json"), bundle);
  return bundle;
}
