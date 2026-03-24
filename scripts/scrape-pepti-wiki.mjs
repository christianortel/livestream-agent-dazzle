import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const ORIGIN = "https://pepti.wiki";
const REFERRAL_CODE = "TAT";
const PEPTI_SOURCE_ID = "src-pepti-wiki";
const PUBCHEM_SOURCE_ID = "src-pubchem";
const OUTPUT_PATH = path.join(rootDir, "src", "data", "generated", "pepti-catalog.json");
const AUDIT_PATH = path.join(rootDir, "src", "data", "generated", "pepti-audit.json");
const KNOWN_VENDOR_WEBSITES = {
  bulkpeptides: "https://bulkpeptides.com/",
  omegamino: "https://omegamino.net/",
};
const VENDOR_OVERRIDES = {
  "6-bio": {
    slug: "omegamino",
    name: "OmegAmino",
    websiteUrl: "https://omegamino.net/",
    sourceId: "src-omegamino",
    description:
      "OmegAmino vendor record maintained as the local replacement for the deprecated 6.Bio slot from the public Pepti.Wiki baseline.",
    shortDescription:
      "OmegAmino replaces the deprecated 6.Bio slot in the local baseline vendor catalog.",
    importOrigin: "manual-user-override",
  },
};
const REQUEST_HEADERS = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36",
  accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "accept-language": "en-US,en;q=0.9",
  pragma: "no-cache",
  "cache-control": "no-cache",
};
const PUBCHEM_HEADERS = {
  "user-agent": REQUEST_HEADERS["user-agent"],
  accept: "application/json",
};

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function sentenceSummary(value, fallback) {
  const clean = (value ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return fallback;
  const sentence = clean.split(/(?<=[.!?])\s+/)[0] ?? clean;
  return sentence.length > 220 ? `${sentence.slice(0, 217).trim()}...` : sentence;
}

function splitList(value) {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function parseNumber(value) {
  if (value == null || value === "") return undefined;
  const parsed = Number.parseFloat(String(value));
  return Number.isFinite(parsed) ? parsed : undefined;
}

function toIso(value) {
  if (!value) return new Date().toISOString();
  const normalized = String(value).replace(" ", "T");
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function siteOrigin(value) {
  try {
    return new URL(value).origin;
  } catch {
    return undefined;
  }
}

function referenceLabel(url, index) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("pubmed.ncbi.nlm.nih.gov")) {
      const pmid = parsed.pathname.split("/").filter(Boolean).pop();
      return pmid ? `PubMed ${pmid}` : "PubMed";
    }
    if (parsed.hostname.includes("doi.org")) return `DOI ${index + 1}`;
    if (parsed.hostname.includes("nejm.org")) return "NEJM";
    if (parsed.hostname.includes("nature.com")) return "Nature";
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return `Reference ${index + 1}`;
  }
}

function decodeFlightText(html) {
  const pattern = /self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)<\/script>/g;
  return [...html.matchAll(pattern)].map((match) => JSON.parse(`"${match[1]}"`)).join("\n");
}

function findMatchingBracket(text, start, openChar, closeChar) {
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = start; index < text.length; index += 1) {
    const char = text[index];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (char === "\\" && inString) {
      escaped = true;
      continue;
    }

    if (char === '"') {
      inString = !inString;
      continue;
    }

    if (inString) continue;

    if (char === openChar) depth += 1;
    if (char === closeChar) {
      depth -= 1;
      if (depth === 0) return index;
    }
  }

  return -1;
}

function extractHydrationQueries(flightText) {
  const entries = [];
  const seen = new Set();
  let cursor = 0;

  while ((cursor = flightText.indexOf('"dehydratedAt":', cursor)) !== -1) {
    let start = cursor;
    while (start >= 0 && flightText[start] !== "{") start -= 1;
    if (start < 0) {
      cursor += 14;
      continue;
    }

    const end = findMatchingBracket(flightText, start, "{", "}");
    if (end === -1) {
      cursor += 14;
      continue;
    }

    const raw = flightText.slice(start, end + 1);
    try {
      const parsed = JSON.parse(raw);
      const key = JSON.stringify(parsed.queryKey ?? []);
      if (!seen.has(key)) {
        seen.add(key);
        entries.push(parsed);
      }
    } catch {
      // ignore invalid fragments
    }

    cursor = end + 1;
  }

  return entries;
}

function findQueryData(queries, expectedKey) {
  const serialized = JSON.stringify(expectedKey);
  return queries.find((entry) => JSON.stringify(entry.queryKey) === serialized)?.state?.data;
}

function categoryGradient(slug) {
  const gradients = {
    anabolic: "from-sky-500/25 to-blue-500/5",
    "anti-inflammatory": "from-orange-500/25 to-amber-500/5",
    bioregulator: "from-teal-500/25 to-emerald-500/5",
    cognition: "from-indigo-500/25 to-sky-500/5",
    hormonal: "from-rose-500/25 to-red-500/5",
    "immune-modulation": "from-stone-500/25 to-emerald-500/5",
    longevity: "from-slate-500/25 to-cyan-500/5",
    metabolic: "from-amber-500/25 to-yellow-500/5",
    neuropeptide: "from-cyan-500/25 to-indigo-500/5",
    nootropic: "from-blue-500/25 to-slate-500/5",
    regeneration: "from-emerald-500/25 to-teal-500/5",
    solvent: "from-slate-500/25 to-slate-700/5",
    tanning: "from-orange-500/25 to-rose-500/5",
    uncategorized: "from-slate-700/25 to-slate-900/5",
  };

  return gradients[slug] ?? "from-slate-700/25 to-slate-900/5";
}

function normalizeCategory(rawCategory) {
  const slug = slugify(rawCategory.category_name ?? "uncategorized");
  return {
    id: `pepti-cat-${slug}`,
    slug,
    name: rawCategory.category_name ?? "Uncategorized",
    description: `${rawCategory.category_name ?? "Uncategorized"} records imported from the public Pepti.Wiki catalog.`,
    icon: rawCategory.icon ?? "FlaskConical",
    color: categoryGradient(slug),
    featured: ["metabolic", "anabolic", "anti-inflammatory", "bioregulator"].includes(slug),
  };
}

function normalizeSideEffect(effect, detailUrl) {
  return {
    id: `pepti-side-${effect.id}`,
    name: effect.name,
    description: effect.description ?? undefined,
    severityLevel: effect.severity_level ?? "unknown",
    frequency: effect.frequency ?? "unknown",
    category: effect.category ?? "Uncategorized",
    protocolLikelihood: effect.protocol_likelihood ?? undefined,
    protocolNotes: effect.protocol_notes ?? undefined,
    colorBg: effect.color_bg ?? undefined,
    colorText: effect.color_text ?? undefined,
    icon: effect.icon ?? undefined,
    importMeta: {
      sourceSite: "pepti.wiki",
      fetchedAt: new Date().toISOString(),
      detailUrl,
      fieldOrigins: {
        name: "detail-query",
        description: "detail-query",
        severityLevel: "detail-query",
        frequency: "detail-query",
      },
    },
  };
}

function normalizeSchedule(schedule) {
  return {
    id: `pepti-schedule-${schedule.id ?? slugify(schedule.name ?? "schedule")}`,
    name: schedule.name ?? "Schedule",
    frequency: schedule.frequency ?? "Custom",
    timing: schedule.timing ?? undefined,
    duration: schedule.duration ?? undefined,
    instructions: schedule.instructions ?? undefined,
    colorBg: schedule.color_bg ?? undefined,
    colorText: schedule.color_text ?? undefined,
    icon: schedule.icon ?? undefined,
  };
}

function normalizeDoseGuide(protocol, detailUrl, fetchedAt) {
  return {
    id: `pepti-guide-${protocol.id}`,
    name: protocol.name ?? protocol.administration_method?.name ?? "Protocol",
    description: protocol.description ?? undefined,
    administrationMethod: {
      id: `pepti-admin-${protocol.administration_method?.id ?? protocol.id}`,
      name: protocol.administration_method?.name ?? "Administration",
      description: protocol.administration_method?.description ?? undefined,
      icon: protocol.administration_method?.icon ?? undefined,
      colorBg: protocol.administration_method?.color_bg ?? undefined,
      colorText: protocol.administration_method?.color_text ?? undefined,
      sortOrder: protocol.administration_method?.sort_order ?? 0,
    },
    recommended: Boolean(protocol.is_recommended),
    sortOrder: protocol.sort_order ?? 0,
    dosageOptions: (protocol.protocol_dosages ?? [])
      .map((option) => ({
        id: `pepti-dose-${option.id}`,
        name: option.dosage?.name ?? "Dose",
        amount: Number(option.dosage?.amount ?? 0),
        unit: option.dosage?.unit ?? "mg",
        severityLevel: option.dosage?.severity_level ?? "unknown",
        description: option.dosage?.description ?? undefined,
        notes: option.notes ?? undefined,
        isRequired: Boolean(option.is_required),
        isDefault: Boolean(option.is_default),
        sortOrder: option.sort_order ?? 0,
        schedule: normalizeSchedule(option.schedule ?? {}),
        sideEffects: (option.side_effects ?? []).map((effect) => normalizeSideEffect(effect, detailUrl)),
      }))
      .sort((left, right) => left.sortOrder - right.sortOrder),
    importMeta: {
      sourceSite: "pepti.wiki",
      fetchedAt,
      detailUrl,
      fieldOrigins: {
        administrationMethod: "detail-query",
        description: "detail-query",
        dosageOptions: "detail-query",
      },
    },
  };
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: REQUEST_HEADERS,
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }

  return response.text();
}

async function fetchJson(url, headers = PUBCHEM_HEADERS) {
  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) return undefined;

  try {
    return response.json();
  } catch {
    return undefined;
  }
}

async function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function fetchFlightQueries(url) {
  const html = await fetchText(url);
  const flightText = decodeFlightText(html);
  return {
    url,
    html,
    flightText,
    queries: extractHydrationQueries(flightText),
  };
}

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;

  async function run() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(items[index], index);
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length || 1) }, run));
  return results;
}

function normalizeSearchCandidates(peptide) {
  const candidates = [peptide.name, ...(peptide.aliases ?? [])]
    .map((value) => value.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const variants = new Set(candidates);
  for (const candidate of candidates) {
    variants.add(candidate.replace(/\bNO DAC\b/gi, "").trim());
    variants.add(candidate.replace(/\+/g, ""));
    variants.add(candidate.replace(/-/g, " "));
  }

  return [...variants].filter(Boolean);
}

function buildPubChemImageUrl(cid) {
  return `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/PNG?image_size=large`;
}

async function fetchPubChemCandidate(term) {
  const url = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(
    term,
  )}/property/IUPACName,MolecularFormula,MolecularWeight/JSON`;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: PUBCHEM_HEADERS,
        signal: AbortSignal.timeout(30_000),
      });
      if (!response.ok) {
        if (response.status === 404) return undefined;
        if (response.status === 429 || response.status >= 500) {
          await sleep(500 * (attempt + 1));
          continue;
        }
        return undefined;
      }

      const payload = await response.json();
      const property = payload?.PropertyTable?.Properties?.[0];
      if (!property) return undefined;
      return {
        cid: property.CID,
        iupacName: property.IUPACName,
        chemicalFormula: property.MolecularFormula,
        molecularMass: property.MolecularWeight ? `${property.MolecularWeight} g/mol` : undefined,
        structureImageUrl: buildPubChemImageUrl(property.CID),
      };
    } catch {
      await sleep(500 * (attempt + 1));
    }
  }
  return undefined;
}

async function enrichPeptideChemistry(peptide) {
  const needsChemistry =
    !peptide.chemicalProfile?.iupacName ||
    !peptide.chemicalProfile?.chemicalFormula ||
    !peptide.chemicalProfile?.molecularMass ||
    !peptide.chemicalProfile?.structureImageUrl;

  if (!needsChemistry) return false;

  const candidates = normalizeSearchCandidates(peptide);
  for (const candidate of candidates) {
    const result = await fetchPubChemCandidate(candidate);
    if (!result) continue;

    peptide.chemicalProfile ??= {};
    peptide.importMeta ??= {
      sourceSite: "pepti.wiki",
      fetchedAt: new Date().toISOString(),
      fieldOrigins: {},
    };
    peptide.importMeta.fieldOrigins ??= {};

    let changed = false;

    if (!peptide.chemicalProfile.iupacName && result.iupacName) {
      peptide.chemicalProfile.iupacName = result.iupacName;
      peptide.importMeta.fieldOrigins["chemicalProfile.iupacName"] = "pubchem";
      changed = true;
    }
    if (!peptide.chemicalProfile.chemicalFormula && result.chemicalFormula) {
      peptide.chemicalProfile.chemicalFormula = result.chemicalFormula;
      peptide.importMeta.fieldOrigins["chemicalProfile.chemicalFormula"] = "pubchem";
      changed = true;
    }
    if (!peptide.chemicalProfile.molecularMass && result.molecularMass) {
      peptide.chemicalProfile.molecularMass = result.molecularMass;
      peptide.importMeta.fieldOrigins["chemicalProfile.molecularMass"] = "pubchem";
      changed = true;
    }
    if (!peptide.chemicalProfile.structureImageUrl && result.structureImageUrl) {
      peptide.chemicalProfile.structureImageUrl = result.structureImageUrl;
      peptide.importMeta.fieldOrigins["chemicalProfile.structureImageUrl"] = "pubchem";
      changed = true;
    }

    if (changed) {
      peptide.sourceIds = unique([...peptide.sourceIds, PUBCHEM_SOURCE_ID]);
      return true;
    }
  }

  return false;
}

function absoluteUrl(candidate, baseUrl) {
  try {
    return new URL(candidate, baseUrl).toString();
  } catch {
    return undefined;
  }
}

function extractHrefCandidates(html, baseUrl) {
  return [...html.matchAll(/href=["']([^"'#]+)["']/gi)]
    .map((match) => absoluteUrl(match[1], baseUrl))
    .filter(Boolean);
}

function discoverContactLinksFromHtml(html, pageUrl) {
  const contacts = [];
  const seen = new Set();
  const hrefs = extractHrefCandidates(html, pageUrl);

  const emailMatches = html.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? [];
  for (const email of emailMatches) {
    const key = `email:${email.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    contacts.push({
      label: "Email",
      value: email,
      url: `mailto:${email}`,
    });
  }

  for (const href of hrefs) {
    const normalized = href.toLowerCase();
    let label;
    if (normalized.startsWith("mailto:")) label = "Email";
    else if (normalized.startsWith("tel:")) label = "Phone";
    else if (normalized.includes("t.me/") || normalized.includes("telegram.me/")) label = "Telegram";
    else if (normalized.includes("instagram.com/")) label = "Instagram";
    else if (normalized.includes("facebook.com/")) label = "Facebook";
    else if (normalized.includes("twitter.com/") || normalized.includes("x.com/")) label = "X";
    else if (normalized.includes("discord.gg/") || normalized.includes("discord.com/")) label = "Discord";
    else if (normalized.includes("whatsapp.com/") || normalized.includes("wa.me/")) label = "WhatsApp";
    if (!label) continue;
    if (seen.has(href)) continue;
    seen.add(href);
    contacts.push({
      label,
      value: label === "Email" && href.startsWith("mailto:") ? href.replace(/^mailto:/i, "") : href,
      url: href,
    });
  }

  return contacts;
}

async function discoverVendorContacts(vendor) {
  const websiteUrl = vendor.websiteUrl ?? KNOWN_VENDOR_WEBSITES[vendor.slug];
  if (!websiteUrl) return false;

  vendor.websiteUrl = websiteUrl;
  vendor.contact = unique([...(vendor.contact ?? []), { label: "Website", value: websiteUrl, url: websiteUrl }].map((item) => JSON.stringify(item))).map((value) => JSON.parse(value));
  vendor.importMeta ??= {
    sourceSite: "pepti.wiki",
    fetchedAt: new Date().toISOString(),
    fieldOrigins: {},
  };
  vendor.importMeta.fieldOrigins ??= {};
  vendor.importMeta.fieldOrigins.contact = "website-homepage";

  try {
    const visited = new Set();
    const pages = [];
    const homepage = await fetchText(websiteUrl);
    pages.push({ url: websiteUrl, html: homepage });
    visited.add(websiteUrl);

    const sameOrigin = siteOrigin(websiteUrl);
    const candidateLinks = extractHrefCandidates(homepage, websiteUrl)
      .filter((url) => siteOrigin(url) === sameOrigin)
      .filter((url) => /contact|about|support/i.test(url))
      .slice(0, 3);

    for (const candidate of candidateLinks) {
      if (visited.has(candidate)) continue;
      visited.add(candidate);
      try {
        pages.push({ url: candidate, html: await fetchText(candidate) });
      } catch {
        // ignore bad contact pages
      }
    }

    const discovered = pages.flatMap((page) => discoverContactLinksFromHtml(page.html, page.url));
    const deduped = unique(
      [...vendor.contact, ...discovered].map((item) => JSON.stringify(item)),
    ).map((value) => JSON.parse(value));

    vendor.contact = deduped;
    if (discovered.length) {
      vendor.importMeta.fieldOrigins.contact = "website-homepage+contact-pages";
    }
    return discovered.length > 0;
  } catch {
    return false;
  }
}

function extractDisclaimerFromChunk(chunkSource) {
  const anchor = 'This information is for research purposes only.';
  const start = chunkSource.indexOf(anchor);
  if (start === -1) return undefined;
  const end = chunkSource.indexOf('"', start);
  return end === -1 ? chunkSource.slice(start).trim() : chunkSource.slice(start, end).trim();
}

async function fetchPeptideDisclaimer(detailHtml) {
  const match = detailHtml.match(
    /<script src="([^"]*app\/\(pages\)\/\(public\)\/peptide\/%5Bslug%5D\/page-[^"]+\.js)"/,
  );
  if (!match) return undefined;
  const scriptUrl = new URL(match[1], ORIGIN).toString();
  const chunkSource = await fetchText(scriptUrl);
  return extractDisclaimerFromChunk(chunkSource);
}

function buildSourceRecord() {
  const now = new Date().toISOString();
  return {
    id: PEPTI_SOURCE_ID,
    slug: "pepti-wiki-reference",
    name: "Pepti.Wiki Reference Dataset",
    type: "website",
    baseUrl: `${ORIGIN}/`,
    description:
      "Imported reference dataset built from the publicly accessible Pepti.Wiki catalog, peptide detail pages, vendor detail pages, and public calculator-related UI copy.",
    shortDescription: "Imported peptide/vendor baseline from the public Pepti.Wiki site.",
    contentModes: ["articles", "product-catalog", "notes"],
    tags: ["peptides", "vendors", "reference"],
    trustLevel: "Reference aggregator; verify against primary sources where precision matters",
    evidenceStyle: "mixed",
    notes:
      "This local bundle is treated as the baseline parity layer for public Pepti.Wiki content before broader research-vault enrichment.",
    featured: true,
    createdAt: now,
    updatedAt: now,
  };
}

function buildPubChemSourceRecord() {
  const now = new Date().toISOString();
  return {
    id: PUBCHEM_SOURCE_ID,
    slug: "pubchem-reference",
    name: "PubChem Reference",
    type: "website",
    baseUrl: "https://pubchem.ncbi.nlm.nih.gov/",
    description:
      "Chemical metadata source used to enrich missing public compound fields such as molecular formula, molecular weight, IUPAC naming, and structure imagery.",
    shortDescription: "PubChem chemical metadata enrichment source.",
    contentModes: ["notes"],
    tags: ["chemistry", "reference", "metadata"],
    trustLevel: "Primary chemistry metadata source",
    evidenceStyle: "educational",
    notes:
      "Used only to fill missing chemistry fields when the public Pepti baseline leaves them blank.",
    featured: false,
    createdAt: now,
    updatedAt: now,
  };
}

function buildVendorContact(vendorProducts) {
  const websiteUrls = unique(vendorProducts.map((product) => siteOrigin(product.productUrl)));
  return websiteUrls.map((url) => ({
    label: "Website",
    value: url,
    url,
  }));
}

function buildVendorProductsFromPeptide(peptide, detailUrl, fetchedAt) {
  return (peptide.vendors ?? [])
    .filter((vendor) => vendor.shopnow_link)
    .map((vendor) => ({
      id: `vendor-product-${slugify(vendor.name)}-${peptide.slug}`,
      vendorId: `vendor-${slugify(vendor.name)}`,
      peptideId: `pepti-${peptide.slug}`,
      slug: `${slugify(vendor.name)}-${peptide.slug}`,
      name: `${vendor.name} ${peptide.name}`,
      productUrl: vendor.shopnow_link,
      imageUrl: vendor.product_photo ?? undefined,
      purity: vendor.purity ?? undefined,
      weight: vendor.weight ?? undefined,
      certificateUrl: vendor.certificate_of_authenticity_link ?? undefined,
      couponCode: REFERRAL_CODE,
      importMeta: {
        sourceSite: "pepti.wiki",
        fetchedAt,
        detailUrl,
        fieldOrigins: {
          imageUrl: vendor.product_photo ? "detail-query" : "missing-upstream",
          productUrl: "detail-query",
          purity: vendor.purity ? "detail-query" : "missing-upstream",
          weight: vendor.weight ? "detail-query" : "missing-upstream",
          certificateUrl: vendor.certificate_of_authenticity_link
            ? "detail-query"
            : "missing-upstream",
          couponCode: "page-referral-context",
        },
      },
      createdAt: toIso(vendor.created_at || peptide.created_at),
      updatedAt: toIso(vendor.updated_at || peptide.updated_at),
    }));
}

function normalizeVendor(rawVendor, vendorPeptides, vendorProducts, detailUrl, fetchedAt) {
  const originalSlug = slugify(rawVendor.name);
  const vendorOverride = VENDOR_OVERRIDES[originalSlug];
  const slug = vendorOverride?.slug ?? originalSlug;
  const categories = unique(vendorPeptides.map((peptide) => peptide.category_name)).sort();
  const websiteUrl =
    vendorOverride?.websiteUrl ??
    (vendorProducts[0]?.productUrl ? siteOrigin(vendorProducts[0].productUrl) : undefined) ??
    KNOWN_VENDOR_WEBSITES[slug];
  const name = vendorOverride?.name ?? rawVendor.name;
  const description =
    vendorOverride?.description ??
    ((rawVendor.company_description ?? "").trim() ||
      `${name} imported from the public Pepti.Wiki vendor directory.`);
  const shortDescription =
    vendorOverride?.shortDescription ??
    sentenceSummary(
      rawVendor.company_description,
      `${name} vendor record imported from the public Pepti.Wiki vendor directory.`,
    );
  const contact = buildVendorContact(vendorProducts);
  if (vendorOverride?.websiteUrl) {
    contact.push({
      label: "Website",
      value: vendorOverride.websiteUrl,
      url: vendorOverride.websiteUrl,
    });
  }

  return {
    id: `vendor-${slug}`,
    slug,
    name,
    description,
    shortDescription,
    websiteUrl,
    icon: rawVendor.icon ?? undefined,
    accentColor: rawVendor.color_text ?? undefined,
    accentBackground: rawVendor.color_bg ?? undefined,
    peptideCount: Number(vendorPeptides.length ?? 0),
    categories,
    ratings: {
      quality: parseNumber(rawVendor.quality_rating),
      affordability: parseNumber(rawVendor.affordability_rating),
      shipping: parseNumber(rawVendor.shipping_speed_rating),
      service: parseNumber(rawVendor.customer_service_rating),
    },
    contact: unique(contact.map((item) => JSON.stringify(item))).map((value) => JSON.parse(value)),
    couponCodes: unique(vendorProducts.map((product) => product.couponCode)),
    sourceId: vendorOverride?.sourceId ?? PEPTI_SOURCE_ID,
    importMeta: {
      sourceSite: "pepti.wiki",
      fetchedAt,
      listUrl: `${ORIGIN}/vendors?ref=${REFERRAL_CODE}`,
      detailUrl,
      fieldOrigins: {
        description: vendorOverride?.importOrigin ?? (rawVendor.company_description ? "detail-query" : "missing-upstream"),
        ratings: "detail-query",
        contact:
          vendorOverride?.importOrigin ??
          (vendorProducts.length ? "derived-from-product-urls" : "missing-upstream"),
        categories: vendorPeptides.length ? "detail-query" : "missing-upstream",
      },
    },
    featured: vendorPeptides.length >= 20,
    createdAt: toIso(rawVendor.created_at),
    updatedAt: toIso(rawVendor.updated_at),
  };
}

function normalizePeptide(rawPeptide, protocols, categoriesByName, disclaimer, relatedBySlug, detailUrl, fetchedAt) {
  const slug = rawPeptide.slug;
  const relatedResearchFields = unique(splitList(rawPeptide.potential_research_fields));
  const aliases = unique(splitList(rawPeptide.synonyms));
  const vendorIds = unique((rawPeptide.vendors ?? []).map((vendor) => `vendor-${slugify(vendor.name)}`));
  const selectedProtocols =
    Array.isArray(protocols) && protocols.length > 0 ? protocols : rawPeptide.protocols ?? [];
  const administrationMethods = unique(
    selectedProtocols.map((protocol) => protocol.administration_method?.name).filter(Boolean),
  );
  const category = categoriesByName.get(rawPeptide.category_name ?? "");

  return {
    id: `pepti-${slug}`,
    slug,
    name: rawPeptide.name,
    aliases,
    summary: sentenceSummary(rawPeptide.overview, `${rawPeptide.name} imported from Pepti.Wiki.`),
    overview: rawPeptide.overview ?? "",
    mechanism: rawPeptide.mechanism_of_action ?? "",
    sequence: rawPeptide.sequence ?? undefined,
    categoryIds: [category?.id ?? `pepti-cat-${slugify(rawPeptide.category_name ?? "uncategorized")}`],
    topicIds: [],
    tagIds: unique(
      [...relatedResearchFields.map((field) => slugify(field)), ...administrationMethods.map((method) => slugify(method))]
        .filter(Boolean)
        .slice(0, 10),
    ),
    researchApplications: relatedResearchFields,
    relatedPeptideIds: relatedBySlug.map((entry) => `pepti-${entry.slug}`),
    sourceIds: [PEPTI_SOURCE_ID],
    references: splitList(rawPeptide.citations).map((url, index) => ({
      label: referenceLabel(url, index),
      url,
      type: "study",
    })),
    quickFacts: [
      { label: "Category", value: rawPeptide.category_name ?? "Uncategorized" },
      { label: "Vendor coverage", value: `${vendorIds.length}` },
      { label: "Administration", value: administrationMethods.join(", ") || "Not specified" },
    ],
    chemicalProfile: {
      iupacName: rawPeptide.iupac_name || undefined,
      molecularMass: rawPeptide.molecular_mass || undefined,
      chemicalFormula: rawPeptide.chemical_formula || undefined,
      structureImageUrl: rawPeptide.two_d_structure_photo || undefined,
    },
    potentialResearchFields: relatedResearchFields,
    doseGuides: selectedProtocols
      .map((protocol) => normalizeDoseGuide(protocol, detailUrl, fetchedAt))
      .sort((left, right) => left.sortOrder - right.sortOrder),
    vendorIds,
    medicalDisclaimer: disclaimer,
    importMeta: {
      sourceSite: "pepti.wiki",
      fetchedAt,
      listUrl: `${ORIGIN}/peptides?ref=${REFERRAL_CODE}`,
      detailUrl,
      fieldOrigins: {
        overview: rawPeptide.overview ? "detail-query" : "missing-upstream",
        mechanism: rawPeptide.mechanism_of_action ? "detail-query" : "missing-upstream",
        sequence: rawPeptide.sequence ? "detail-query" : "missing-upstream",
        "chemicalProfile.iupacName": rawPeptide.iupac_name ? "detail-query" : "missing-upstream",
        "chemicalProfile.molecularMass": rawPeptide.molecular_mass
          ? "detail-query"
          : "missing-upstream",
        "chemicalProfile.chemicalFormula": rawPeptide.chemical_formula
          ? "detail-query"
          : "missing-upstream",
        "chemicalProfile.structureImageUrl": rawPeptide.two_d_structure_photo
          ? "detail-query"
          : "missing-upstream",
        potentialResearchFields: rawPeptide.potential_research_fields
          ? "detail-query"
          : "missing-upstream",
        doseGuides: selectedProtocols.length ? "detail-query" : "missing-upstream",
        vendorIds: vendorIds.length ? "detail-query" : "missing-upstream",
        medicalDisclaimer: disclaimer ? "page-chunk" : "missing-upstream",
        relatedPeptideIds: relatedBySlug.length ? "detail-query" : "missing-upstream",
      },
    },
    featured: vendorIds.length >= 3,
    createdAt: toIso(rawPeptide.created_at),
    updatedAt: toIso(rawPeptide.updated_at),
  };
}

function buildAudit(payload, rawContext) {
  const peptides = payload.peptides;
  const vendors = payload.vendors;

  const peptideRawBySlug = rawContext.peptideDetailsBySlug;
  const vendorRawBySlug = rawContext.vendorDetailsBySlug;
  const protocolsBySlug = rawContext.protocolsBySlug;

  const missing = {
    medicalDisclaimer: [],
    structureImage: [],
    iupacName: [],
    molecularMass: [],
    chemicalFormula: [],
    doseGuides: [],
    vendorCoverage: [],
    relatedPeptides: [],
    vendorContact: [],
  };

  const importBugs = {
    medicalDisclaimer: [],
    structureImage: [],
    iupacName: [],
    molecularMass: [],
    chemicalFormula: [],
    doseGuides: [],
  };

  for (const peptide of peptides) {
    const raw = peptideRawBySlug.get(peptide.slug);
    const protocols = protocolsBySlug.get(peptide.slug) ?? [];

    if (!peptide.medicalDisclaimer) {
      if (rawContext.disclaimerText) importBugs.medicalDisclaimer.push(peptide.slug);
      else missing.medicalDisclaimer.push(peptide.slug);
    }

    if (!peptide.chemicalProfile?.structureImageUrl) {
      if (raw?.two_d_structure_photo) importBugs.structureImage.push(peptide.slug);
      else missing.structureImage.push(peptide.slug);
    }

    if (!peptide.chemicalProfile?.iupacName) {
      if (raw?.iupac_name) importBugs.iupacName.push(peptide.slug);
      else missing.iupacName.push(peptide.slug);
    }

    if (!peptide.chemicalProfile?.molecularMass) {
      if (raw?.molecular_mass) importBugs.molecularMass.push(peptide.slug);
      else missing.molecularMass.push(peptide.slug);
    }

    if (!peptide.chemicalProfile?.chemicalFormula) {
      if (raw?.chemical_formula) importBugs.chemicalFormula.push(peptide.slug);
      else missing.chemicalFormula.push(peptide.slug);
    }

    if (!(peptide.doseGuides?.length ?? 0)) {
      if (protocols.length || raw?.protocols?.length) importBugs.doseGuides.push(peptide.slug);
      else missing.doseGuides.push(peptide.slug);
    }

    if (!(peptide.vendorIds?.length ?? 0)) missing.vendorCoverage.push(peptide.slug);
    if (!(peptide.relatedPeptideIds?.length ?? 0)) missing.relatedPeptides.push(peptide.slug);
  }

  for (const vendor of vendors) {
    if (!vendor.contact.length) {
      const raw = vendorRawBySlug.get(vendor.slug);
      if (raw) missing.vendorContact.push(vendor.slug);
    }
  }

  const coverage = {
    medicalDisclaimer: peptides.length - missing.medicalDisclaimer.length - importBugs.medicalDisclaimer.length,
    structureImage: peptides.length - missing.structureImage.length - importBugs.structureImage.length,
    iupacName: peptides.length - missing.iupacName.length - importBugs.iupacName.length,
    molecularMass: peptides.length - missing.molecularMass.length - importBugs.molecularMass.length,
    chemicalFormula: peptides.length - missing.chemicalFormula.length - importBugs.chemicalFormula.length,
    doseGuides: peptides.length - missing.doseGuides.length - importBugs.doseGuides.length,
    vendorCoverage: peptides.length - missing.vendorCoverage.length,
    vendorContact: vendors.length - missing.vendorContact.length,
  };

  const enrichment = {
    pubchemChemistry: peptides.filter((peptide) =>
      Object.values(peptide.importMeta?.fieldOrigins ?? {}).some((value) => value === "pubchem"),
    ).length,
    vendorContactDiscovery: vendors.filter(
      (vendor) =>
        typeof vendor.importMeta?.fieldOrigins?.contact === "string" &&
        vendor.importMeta.fieldOrigins.contact.includes("website"),
    ).length,
  };

  const administrationCounts = {};
  for (const peptide of peptides) {
    for (const guide of peptide.doseGuides ?? []) {
      const name = guide.administrationMethod.name;
      administrationCounts[name] = (administrationCounts[name] ?? 0) + 1;
    }
  }

  return {
    generatedAt: payload.generatedAt,
    fetchedOn: rawContext.fetchedOn,
    publicCounts: {
      peptides: rawContext.publicPeptideCount,
      vendors: rawContext.publicVendorCount,
      categories: payload.categories.length,
      vendorProducts: payload.vendorProducts.length,
    },
    coverage,
    enrichment,
    administrationCounts,
    missing,
    importBugs,
  };
}

async function main() {
  const fetchedOn = new Date().toISOString();

  const peptidesPage = await fetchFlightQueries(`${ORIGIN}/peptides?ref=${REFERRAL_CODE}`);
  const vendorsPage = await fetchFlightQueries(`${ORIGIN}/vendors?ref=${REFERRAL_CODE}`);

  const rawPeptides = findQueryData(peptidesPage.queries, ["peptides", "list"]);
  const rawCategories = findQueryData(peptidesPage.queries, ["categories", "list"]);
  const rawVendors =
    findQueryData(vendorsPage.queries, ["vendors", "list"]) ??
    findQueryData(vendorsPage.queries, ["vendors", "with-peptides"]);

  if (!Array.isArray(rawPeptides) || !rawPeptides.length) {
    throw new Error("Unable to extract the public peptide list from Pepti.Wiki.");
  }

  if (!Array.isArray(rawCategories) || !rawCategories.length) {
    throw new Error("Unable to extract the public category list from Pepti.Wiki.");
  }

  if (!Array.isArray(rawVendors) || !rawVendors.length) {
    throw new Error("Unable to extract the public vendor list from Pepti.Wiki.");
  }

  const disclaimerPageHtml = await fetchText(
    `${ORIGIN}/peptide/${rawPeptides[0].slug}?ref=${REFERRAL_CODE}`,
  );
  const disclaimerText = await fetchPeptideDisclaimer(disclaimerPageHtml);

  const peptidePages = await mapWithConcurrency(rawPeptides, 6, async (rawPeptide, index) => {
    const url = `${ORIGIN}/peptide/${rawPeptide.slug}?ref=${REFERRAL_CODE}`;
    const page = await fetchFlightQueries(url);
    const detail = findQueryData(page.queries, ["peptides", "slug", rawPeptide.slug]) ?? rawPeptide;
    const protocols =
      findQueryData(page.queries, ["protocols", "peptide", detail.id]) ??
      detail.protocols ??
      rawPeptide.protocols ??
      [];
    const related =
      findQueryData(page.queries, ["peptides", "related", detail.id]) ??
      [];

    console.log(`Peptide ${index + 1}/${rawPeptides.length}: ${rawPeptide.slug}`);

    return {
      slug: rawPeptide.slug,
      url,
      detail,
      protocols,
      related,
      fetchedAt: new Date().toISOString(),
    };
  });

  const vendorPages = await mapWithConcurrency(rawVendors, 4, async (rawVendor, index) => {
    const slug = slugify(rawVendor.name);
    const url = `${ORIGIN}/vendor/${slug}?ref=${REFERRAL_CODE}`;
    const page = await fetchFlightQueries(url);
    const detail = findQueryData(page.queries, ["vendors", "slug", slug]) ?? rawVendor;
    const vendorPeptides =
      findQueryData(page.queries, ["vendors", "peptides", detail.id ?? rawVendor.id]) ?? [];

    console.log(`Vendor ${index + 1}/${rawVendors.length}: ${slug}`);

    return {
      slug,
      url,
      detail,
      vendorPeptides,
      fetchedAt: new Date().toISOString(),
    };
  });

  const categories = rawCategories.map(normalizeCategory);
  const categoriesByName = new Map(categories.map((category) => [category.name, category]));

  const peptideDetailsBySlug = new Map(peptidePages.map((entry) => [entry.slug, entry.detail]));
  const protocolsBySlug = new Map(peptidePages.map((entry) => [entry.slug, entry.protocols]));
  const relatedBySlug = new Map(peptidePages.map((entry) => [entry.slug, entry.related]));
  const vendorDetailsBySlug = new Map(vendorPages.map((entry) => [entry.slug, entry.detail]));
  const vendorPeptidesBySlug = new Map(vendorPages.map((entry) => [entry.slug, entry.vendorPeptides]));

  const vendorProducts = unique(
    peptidePages.flatMap((entry) =>
      buildVendorProductsFromPeptide(entry.detail, entry.url, entry.fetchedAt).map((product) =>
        JSON.stringify(product),
      ),
    ),
  ).map((value) => JSON.parse(value));

  const vendorProductsByVendorId = vendorProducts.reduce((map, product) => {
    const group = map.get(product.vendorId) ?? [];
    group.push(product);
    map.set(product.vendorId, group);
    return map;
  }, new Map());

  const vendors = rawVendors
    .map((rawVendor) => {
      const slug = slugify(rawVendor.name);
      const detail = vendorDetailsBySlug.get(slug) ?? rawVendor;
      const vendorPeptides = vendorPeptidesBySlug.get(slug) ?? [];
      const products = vendorProductsByVendorId.get(`vendor-${slug}`) ?? [];
      const vendorPage = vendorPages.find((entry) => entry.slug === slug);
      return normalizeVendor(
        detail,
        vendorPeptides,
        products,
        vendorPage?.url ?? `${ORIGIN}/vendor/${slug}?ref=${REFERRAL_CODE}`,
        vendorPage?.fetchedAt ?? fetchedOn,
      );
    })
    .sort((left, right) => right.peptideCount - left.peptideCount);

  const peptides = peptidePages.map((entry) =>
    normalizePeptide(
      entry.detail,
      entry.protocols,
      categoriesByName,
      disclaimerText,
      (relatedBySlug.get(entry.slug) ?? []).filter((item) => item?.slug && item.slug !== entry.slug),
      entry.url,
      entry.fetchedAt,
    ),
  );

  const peptidesByCategory = peptides.reduce((map, peptide) => {
    const categoryId = peptide.categoryIds[0];
    const group = map.get(categoryId) ?? [];
    group.push(peptide);
    map.set(categoryId, group);
    return map;
  }, new Map());

  for (const peptide of peptides) {
    if (peptide.relatedPeptideIds.length) continue;
    const siblings = (peptidesByCategory.get(peptide.categoryIds[0]) ?? [])
      .filter((entry) => entry.id !== peptide.id)
      .slice(0, 6)
      .map((entry) => entry.id);
    peptide.relatedPeptideIds = siblings;

    if (siblings.length && peptide.importMeta?.fieldOrigins) {
      peptide.importMeta.fieldOrigins.relatedPeptideIds = "derived-category-fallback";
    }
  }

  await mapWithConcurrency(peptides, 2, async (peptide) => {
    const changed = await enrichPeptideChemistry(peptide);
    if (changed) console.log(`PubChem enrichment: ${peptide.slug}`);
    return changed;
  });

  await mapWithConcurrency(vendors, 3, async (vendor) => {
    const changed = await discoverVendorContacts(vendor);
    if (changed) console.log(`Vendor contact enrichment: ${vendor.slug}`);
    return changed;
  });

  const includePubChemSource = peptides.some((peptide) => peptide.sourceIds.includes(PUBCHEM_SOURCE_ID));

  const payload = {
    generatedAt: new Date().toISOString(),
    metadata: {
      fetchedOn,
      sourcePages: {
        peptides: `${ORIGIN}/peptides?ref=${REFERRAL_CODE}`,
        vendors: `${ORIGIN}/vendors?ref=${REFERRAL_CODE}`,
      },
      disclaimerText: disclaimerText ?? null,
      enrichment: {
        pubchem: includePubChemSource,
      },
    },
    sources: includePubChemSource ? [buildSourceRecord(), buildPubChemSourceRecord()] : [buildSourceRecord()],
    categories,
    vendors,
    vendorProducts,
    peptides,
  };

  const audit = buildAudit(payload, {
    fetchedOn,
    disclaimerText,
    publicPeptideCount: rawPeptides.length,
    publicVendorCount: rawVendors.length,
    peptideDetailsBySlug,
    vendorDetailsBySlug,
    protocolsBySlug,
  });

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  await fs.writeFile(AUDIT_PATH, `${JSON.stringify(audit, null, 2)}\n`, "utf8");

  console.log(
    `Wrote ${payload.peptides.length} peptides, ${payload.vendors.length} vendors, ${payload.vendorProducts.length} vendor products to ${OUTPUT_PATH}`,
  );
  console.log(`Audit written to ${AUDIT_PATH}`);
  console.log(
    `Coverage: disclaimer ${audit.coverage.medicalDisclaimer}/${payload.peptides.length}, structure ${audit.coverage.structureImage}/${payload.peptides.length}, doseGuides ${audit.coverage.doseGuides}/${payload.peptides.length}`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
