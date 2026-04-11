import { db } from "@/lib/db";
import { recordSharedRecentView } from "@/lib/shared-analytics";
import { downloadJson, uid } from "@/lib/utils";
import type { GeneratedImportBundle, ImportMeta, ImportPayload, VaultEntityType } from "@/types/models";

export async function recordRecentView(
  entityType: VaultEntityType,
  entityId: string,
  title: string,
  slug?: string,
) {
  try {
    const existing = await db.recentViews
      .where("[entityType+entityId]")
      .equals([entityType, entityId])
      .first();

    const payload = {
      id: existing?.id ?? uid("recent"),
      entityType,
      entityId,
      title,
      slug,
      viewedAt: new Date().toISOString(),
    };

    await db.recentViews.put(payload);
    void recordSharedRecentView({
      entityType,
      entityId,
      title,
      slug,
      viewedAt: payload.viewedAt,
    });
  } catch {
    // Local recent-view persistence is optional and must never break public pages.
  }
}

export async function exportVaultMetadata() {
  const [
    notes,
    favorites,
    settings,
    chatSessions,
    chatMessages,
    documents,
    articles,
    transcripts,
    peptides,
    categories,
    vendors,
    vendorProducts,
    sourceCitations,
    sources,
    ingestionJobs,
    savedVials,
  ] =
    await Promise.all([
      db.notes.toArray(),
      db.favorites.toArray(),
      db.settings.toArray(),
      db.chatSessions.toArray(),
      db.chatMessages.toArray(),
      db.importedDocuments.toArray(),
      db.importedArticles.toArray(),
      db.importedTranscripts.toArray(),
      db.importedPeptides.toArray(),
      db.importedCategories.toArray(),
      db.importedVendors.toArray(),
      db.importedVendorProducts.toArray(),
      db.importedSourceCitations.toArray(),
      db.customSources.toArray(),
      db.ingestionJobs.toArray(),
      db.savedVials.toArray(),
    ]);

  downloadJson("research-vault-backup.json", {
    exportedAt: new Date().toISOString(),
    notes,
    favorites,
    settings,
    chatSessions,
    chatMessages,
    documents,
    articles,
    transcripts,
    peptides,
    categories,
    vendors,
    vendorProducts,
    sourceCitations,
    sources,
    ingestionJobs,
    savedVials,
  });
}

export async function importVaultMetadata(payload: ImportPayload) {
  await Promise.all([
    ...(payload.notes ?? []).map((item) => db.notes.put(item)),
    ...(payload.favorites ?? []).map((item) => db.favorites.put(item)),
    ...(payload.peptides ?? []).map((item) => db.importedPeptides.put(item)),
    ...(payload.categories ?? []).map((item) => db.importedCategories.put(item)),
    ...(payload.vendors ?? []).map((item) => db.importedVendors.put(item)),
    ...(payload.vendorProducts ?? []).map((item) => db.importedVendorProducts.put(item)),
    ...(payload.sourceCitations ?? []).map((item) => db.importedSourceCitations.put(item)),
    ...(payload.articles ?? []).map((item) => db.importedArticles.put(item)),
    ...(payload.documents ?? []).map((item) => db.importedDocuments.put(item)),
    ...(payload.transcripts ?? []).map((item) => db.importedTranscripts.put(item)),
    ...(payload.sources ?? []).map((item) => db.customSources.put(item)),
    ...(payload.ingestionJobs ?? []).map((item) => db.ingestionJobs.put(item)),
    ...(payload.savedVials ?? []).map((item) => db.savedVials.put(item)),
  ]);
}

function applyBundleImportContext(payload: ImportPayload, bundle: GeneratedImportBundle): ImportPayload {
  const isCuratedPack =
    bundle.adapter === "workspace-files" && String(bundle.query ?? "").startsWith("curated-pack");

  const decorateItems = <T extends { importMeta?: ImportMeta }>(items?: T[]): T[] =>
    items?.map((item) => ({
      ...item,
      importMeta: {
        ...(item.importMeta ?? {
          sourceSite: "generated-import",
          fetchedAt: new Date().toISOString(),
        }),
        bundleId: bundle.id,
        bundleLabel: bundle.label,
        ...(isCuratedPack
          ? {
              packId: bundle.id,
              packLabel: bundle.label,
              packTags: bundle.packSummary?.tags ?? [],
            }
          : {}),
      },
    }) as T) ?? [];

  return {
    ...payload,
    articles: decorateItems(payload.articles),
    documents: decorateItems(payload.documents),
    transcripts: decorateItems(payload.transcripts),
  };
}

export async function importGeneratedBundleIntoVault(bundle: GeneratedImportBundle) {
  const response = await fetch(bundle.href, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Failed to load bundle ${bundle.label}`);
  }

  const payload = (await response.json()) as ImportPayload;
  await importVaultMetadata(applyBundleImportContext(payload, bundle));

  const existingSetting = await db.settings.get("loadedGeneratedBundleIds");
  const currentIds = Array.isArray(existingSetting?.value) ? (existingSetting.value as string[]) : [];
  const nextIds = [...new Set([...currentIds, bundle.id, ...(bundle.packSummary?.bundleIds ?? [])])];

  await db.settings.put({
    key: "loadedGeneratedBundleIds",
    value: nextIds,
    updatedAt: new Date().toISOString(),
  });

  return nextIds;
}
