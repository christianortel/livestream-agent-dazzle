import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(value?: string) {
  if (!value) return "Unknown date";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export function formatCitationPageRange(page?: number, pageEnd?: number) {
  if (typeof page !== "number") return null;
  if (typeof pageEnd === "number" && pageEnd > page) {
    return `Pages ${page}-${pageEnd}`;
  }
  return `Page ${page}`;
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function truncate(value: string, length = 160) {
  if (value.length <= length) return value;
  return `${value.slice(0, length - 1).trim()}...`;
}

export function cleanVendorProductName(
  productName: string,
  vendorName?: string,
  peptideName?: string,
) {
  const normalizedProductName = productName.trim();
  if (peptideName) {
    const loweredProduct = normalizedProductName.toLowerCase();
    const loweredPeptide = peptideName.toLowerCase();
    if (loweredProduct.includes(loweredPeptide)) return peptideName;
  }

  if (!vendorName) return normalizedProductName;

  const escapedVendor = vendorName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return normalizedProductName
    .replace(new RegExp(`^${escapedVendor}\\s+`, "i"), "")
    .replace(/\s+/g, " ")
    .trim();
}

export function cleanDisplayText(value?: string) {
  if (!value) return value;
  return value
    .replace(/â€¢|•/g, " / ")
    .replace(/\s+\/\s+/g, " / ")
    .replace(/\s+/g, " ")
    .trim();
}

export function hasPurityValue(value?: string) {
  const cleaned = cleanDisplayText(value);
  return Boolean(cleaned && cleaned.toLowerCase() !== "not listed");
}

export function copyToClipboard(value: string) {
  return navigator.clipboard.writeText(value);
}

export type VendorProductSourceTier = "exact" | "legacy-exact" | "fallback";

export function getVendorProductSourceTier(
  sourceSite?: string,
  productUrl?: string,
): VendorProductSourceTier {
  if (
    sourceSite === "algorx.ai" &&
    Boolean(productUrl && /^https:\/\/algorx\.ai\/treatments\/?$/i.test(productUrl))
  ) {
    return "fallback";
  }

  if (
    Boolean(
      (sourceSite && /^staging\.kits4less\.com$/i.test(sourceSite)) ||
        (productUrl && /^https:\/\/staging\.kits4less\.com\/product\//i.test(productUrl)),
    )
  ) {
    return "legacy-exact";
  }

  if (
    sourceSite === "kits4less.com" &&
    Boolean(productUrl && /^https:\/\/kits4less\.com\/product\//i.test(productUrl))
  ) {
    return "exact";
  }

  if (sourceSite || productUrl) {
    return "exact";
  }

  return "fallback";
}

export function isLegacyVendorProduct(sourceSite?: string, productUrl?: string) {
  return getVendorProductSourceTier(sourceSite, productUrl) === "legacy-exact";
}

export function isFallbackVendorProduct(sourceSite?: string, productUrl?: string) {
  return getVendorProductSourceTier(sourceSite, productUrl) === "fallback";
}

export function getVendorProductSourceTierLabel(tier: VendorProductSourceTier) {
  if (tier === "exact") return "Exact listing";
  if (tier === "legacy-exact") return "Legacy exact listing";
  return "Fallback reference";
}

export function downloadJson(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  downloadBlob(filename, blob);
}

export function downloadText(filename: string, value: string, type = "text/plain;charset=utf-8") {
  const blob = new Blob([value], { type });
  downloadBlob(filename, blob);
}

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function isExternalUrl(value?: string) {
  return Boolean(value && /^https?:\/\//.test(value));
}

export function getWebsiteOrigin(value?: string) {
  if (!value) return undefined;
  try {
    return new URL(value).origin;
  } catch {
    return undefined;
  }
}

export function getVendorLogoCandidates(websiteUrl?: string, logoUrl?: string) {
  const origin = getWebsiteOrigin(websiteUrl);
  return [logoUrl, origin ? `${origin}/apple-touch-icon.png` : undefined, origin ? `${origin}/favicon.ico` : undefined]
    .filter(Boolean) as string[];
}
