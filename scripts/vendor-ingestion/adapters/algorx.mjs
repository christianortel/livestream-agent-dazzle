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
  writeJson,
  writeText,
} from "../shared.mjs";

const VENDOR = "algorx";
const SOURCE_SITE = "algorx.ai";
const VENDOR_ID = "vendor-algorx";
const TREATMENTS_URL = "https://algorx.ai/treatments";
const ENCLOMIPHENE_URL = "https://algorx.ai/enclomiphene";

function stripHtml(value) {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function extractTreatmentCards(html) {
  const blocks = [
    ...html.matchAll(
      /<div class="w-full h-full flex flex-col bg-black overflow-hidden relative">([\s\S]*?)<\/button><\/div><\/div>/g,
    ),
  ];

  return blocks
    .map((match) => {
      const block = match[1];
      const category = block.match(
        /<p class="text-md font-bold mt-4 mb-2 font-orbitron"[^>]*>([^<]+)<\/p>/i,
      )?.[1]?.trim();
      const name = block.match(
        /<h2 class="font-montserrat text-xl font-semibold[^>]*>([^<]+)<\/h2>/i,
      )?.[1]?.trim();
      const price = [...block.matchAll(/<span class="font-bold"[^>]*>\$<!-- -->([^<]+)<\/span>/g)]
        .map((entry) => entry[1]?.trim())
        .filter(Boolean)
        .at(-1);
      const description = stripHtml(
        block.match(/<div class="text-sm mb-4[\s\S]*?text-black">([\s\S]*?)<\/div>\s*<button/i)?.[1] ??
          "",
      );
      const dataTestId = block.match(/data-testid="([^"]+)"/i)?.[1]?.trim();
      const imageUrl = [...block.matchAll(/<img alt="[^"]+"[^>]+src="([^"]+)"/g)]
        .map((entry) => entry[1]?.trim())
        .filter(Boolean)
        .at(-1);

      if (!category || !name || !dataTestId) return null;

      return {
        category,
        name,
        price: price ? `$${price}` : undefined,
        description,
        dataTestId,
        actionType: dataTestId.startsWith("treatments-stack-") ? "stack" : "treatment",
        slug: slugify(
          dataTestId
            .replace(/^treatments-(?:buy|stack)-/i, "")
            .replace(/\s+/g, " ")
            .trim(),
        ),
        imageUrl,
      };
    })
    .filter(Boolean);
}

function isExcludedEntry(entry) {
  return entry.category === "Lifestyle" || /\bcoaching\b/i.test(entry.name);
}

function isMappedAlgoRxEntry(entry) {
  return [
    "Enclomiphene",
    "Sermorelin",
    "NAD+",
    "NAD+ Oral Tablet",
    "Glutathione",
    "L-Carnitine (Injectable)",
    "PT-141 Nasal Spray",
    "Metformin (IR)",
    "Metformin (XR)",
    "Methylene Blue",
    "Oxytocin Nasal Spray",
    "VIP Nasal Spray",
  ].includes(entry.name);
}

function unresolvedClassificationForAlgoRx(entry) {
  if (entry.actionType === "stack") return "stack";
  if (
    entry.category === "Skincare" ||
    entry.category === "Hair Loss" ||
    /\b(cream|serum|gel|shampoo|topical|eyelash)\b/i.test(entry.name)
  ) {
    return "adjacent-treatment";
  }
  return "vendor-shelf-only-treatment";
}

function unresolvedNotesForAlgoRx(entry) {
  if (entry.actionType === "stack") {
    return "Public AlgoRX stack listing kept visible on the vendor shelf without forcing it into a single-compound card.";
  }
  if (unresolvedClassificationForAlgoRx(entry) === "adjacent-treatment") {
    return "Public AlgoRX treatment listing kept visible as an adjacent clinic treatment instead of being forced into a peptide compound card.";
  }
  return "Public AlgoRX clinic treatment listing kept visible on the vendor shelf without pretending it is already a first-class compound page.";
}

function detailUrlForAlgoRx(entry) {
  if (entry.name === "Enclomiphene") return ENCLOMIPHENE_URL;
  return TREATMENTS_URL;
}

function vendorRecord({ totalVisibleProducts, exactPublicRoutes }) {
  const now = new Date().toISOString();
  return {
    id: VENDOR_ID,
    slug: VENDOR,
    name: "AlgoRX",
    description:
      "Clinic-style treatment vendor with a broad public medications page. Public treatment coverage is tracked here while compound-aligned rows and shelf-only clinic treatments remain separated honestly.",
    shortDescription: "Public medications and stack listing with mixed compound-aligned and shelf-only treatments.",
    websiteUrl: "https://algorx.ai/",
    peptideCount: 0,
    categories: ["Metabolic", "Performance", "Longevity", "Clinic"],
    ratings: {},
    contact: [
      {
        label: "Website",
        value: "https://algorx.ai/",
        url: "https://algorx.ai/",
      },
      {
        label: "Treatments",
        value: "algorx.ai/treatments",
        url: TREATMENTS_URL,
      },
    ],
    couponCodes: [],
    featured: false,
    importMeta: {
      sourceSite: SOURCE_SITE,
      fetchedAt: now,
      listUrl: TREATMENTS_URL,
      detailUrl: TREATMENTS_URL,
      notes:
        "Public medications, treatments, and stacks were recovered from the live AlgoRX treatments page. Stable per-item public detail routes were not broadly exposed from the current capture, so listing coverage and compound-aligned mapping are tracked separately.",
      attributes: {
        detailSurface: "listing-only",
        publicExactSlugProducts: String(exactPublicRoutes),
        importedVisibleTreatmentRows: String(totalVisibleProducts),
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

  const response = await fetchPage(TREATMENTS_URL);
  if (!response.ok) {
    throw new Error(`AlgoRX treatments fetch failed (${response.status}) for ${TREATMENTS_URL}`);
  }

  const parsedEntries = extractTreatmentCards(response.text);
  await writeText(path.join(runDir, "listing-treatments.html"), response.text);

  const manifest = {
    vendor: VENDOR,
    sourceSite: SOURCE_SITE,
    fetchedAt: new Date().toISOString(),
    listingPages: [
      {
        key: "treatments",
        label: "Treatments listing",
        url: response.url,
        requestedUrl: TREATMENTS_URL,
        fileName: "listing-treatments.html",
        status: response.status,
      },
    ],
    productPages: parsedEntries,
  };
  await writeJson(path.join(runDir, "manifest.json"), manifest);
  return manifest;
}

export async function normalize(args) {
  const rawRunDir = await getRunDir(path.join(RAW_BASE_DIR, VENDOR), args.run);
  if (!rawRunDir) {
    throw new Error("No AlgoRX raw capture run found.");
  }

  const manifest = await readJson(path.join(rawRunDir, "manifest.json"));
  if (!manifest?.productPages?.length) {
    throw new Error("AlgoRX raw capture did not include any treatment rows.");
  }

  const normalizedRunDir = path.join(NORMALIZED_BASE_DIR, VENDOR, path.basename(rawRunDir));
  await ensureDir(normalizedRunDir);

  const aliasMap = VENDOR_ALIAS_MAP[VENDOR];
  const vendorProducts = [];
  const unresolvedProducts = [];
  let exactPublicRoutes = 0;
  let visibleTreatmentRows = 0;

  for (const entry of manifest.productPages) {
    if (isExcludedEntry(entry)) continue;
    visibleTreatmentRows += 1;

    const detailUrl = detailUrlForAlgoRx(entry);
    if (detailUrl === ENCLOMIPHENE_URL) exactPublicRoutes += 1;
    const peptideId = resolvePeptideId(`${entry.name} ${entry.slug}`, aliasMap);
    const listingOnlyNotes =
      detailUrl === ENCLOMIPHENE_URL
        ? "Public AlgoRX treatment row with a directly reachable public route recovered from the live site."
        : "Public AlgoRX treatment row recovered from the live treatments page. Stable per-item public detail was not broadly exposed from the current capture, so this row links back to the live treatments listing.";

    if (peptideId && isMappedAlgoRxEntry(entry)) {
      vendorProducts.push(
        buildVendorProduct({
          id: `product-${VENDOR}-${entry.slug}`,
          vendorId: VENDOR_ID,
          peptideId,
          slug: `${VENDOR}-${entry.slug}`,
          name: entry.name,
          productUrl: detailUrl,
          imageUrl: entry.imageUrl,
          price: entry.price,
          aliasHints: aliasHintsFromTitle(entry.name),
          sourceSite: SOURCE_SITE,
          detailUrl,
          listUrl: TREATMENTS_URL,
          notes: `${listingOnlyNotes} Category: ${entry.category}.`,
          importMetaAttributes: {
            detailSurface: detailUrl === ENCLOMIPHENE_URL ? "public-detail" : "listing-only",
            shelfCategory: entry.category,
            actionType: entry.actionType,
          },
        }),
      );
      continue;
    }

    unresolvedProducts.push({
      vendorId: VENDOR_ID,
      slug: entry.slug,
      name: entry.name,
      productUrl: detailUrl,
      imageUrl: entry.imageUrl,
      price: entry.price,
      aliasHints: aliasHintsFromTitle(entry.name),
      classification: unresolvedClassificationForAlgoRx(entry),
      notes: `${listingOnlyNotes} ${unresolvedNotesForAlgoRx(entry)}`,
      capturedAt: new Date().toISOString(),
    });
  }

  const bundle = {
    vendor: VENDOR,
    sourceSite: SOURCE_SITE,
    fetchedAt: new Date().toISOString(),
    runNotes: [
      "Imported from the live AlgoRX treatments page.",
      "Labs, coaching, merch, and non-treatment services remain outside the vendor-completeness scope.",
      "Only defensible compound-aligned treatments are mapped into vendor product cards; the rest stay visible as shelf-only clinic treatment rows.",
    ],
    vendors: [
      vendorRecord({
        totalVisibleProducts: visibleTreatmentRows,
        exactPublicRoutes,
      }),
    ],
    vendorProducts,
    unresolvedProducts,
  };

  await writeJson(path.join(normalizedRunDir, "bundle.json"), bundle);
  return bundle;
}
