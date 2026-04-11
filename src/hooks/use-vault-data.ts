import { useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useSharedRecentViews } from "@/hooks/use-shared-recent-views";
import { db } from "@/lib/db";
import { isPublicPeptideEntity } from "@/lib/catalog";
import { useSeedData } from "@/hooks/use-seed-data";

const EMPTY_DYNAMIC_VAULT_STATE = {
  favorites: [],
  notes: [],
  recentViews: [],
  calculatorHistory: [],
  chatSessions: [],
  chatMessages: [],
  importedArticles: [],
  importedDocuments: [],
  importedTranscripts: [],
  importedPeptides: [],
  importedCategories: [],
  importedVendors: [],
  importedVendorProducts: [],
  importedSourceCitations: [],
  customSources: [],
  ingestionJobs: [],
  settings: [],
  savedVials: [],
};

function mergeByKey<T>(base: T[], incoming: T[], keySelector: (item: T) => string) {
  const map = new Map<string, T>();
  for (const item of base) map.set(keySelector(item), item);
  for (const item of incoming) map.set(keySelector(item), item);
  return [...map.values()];
}

export function useVaultData() {
  const { seedData, isReady: isSeedReady } = useSeedData();
  const sharedRecentViews = useSharedRecentViews();
  const dynamic = useLiveQuery(async () => {
    try {
      const [
        favorites,
        notes,
        recentViews,
        calculatorHistory,
        chatSessions,
        chatMessages,
        importedArticles,
        importedDocuments,
        importedTranscripts,
        importedPeptides,
        importedCategories,
        importedVendors,
        importedVendorProducts,
        importedSourceCitations,
        customSources,
        ingestionJobs,
        settings,
        savedVials,
      ] = await Promise.all([
        db.favorites.toArray(),
        db.notes.toArray(),
        db.recentViews.orderBy("viewedAt").reverse().limit(24).toArray(),
        db.calculatorHistory.orderBy("createdAt").reverse().limit(24).toArray(),
        db.chatSessions.orderBy("updatedAt").reverse().toArray(),
        db.chatMessages.orderBy("createdAt").toArray(),
        db.importedArticles.toArray(),
        db.importedDocuments.toArray(),
        db.importedTranscripts.toArray(),
        db.importedPeptides.toArray(),
        db.importedCategories.toArray(),
        db.importedVendors.toArray(),
        db.importedVendorProducts.toArray(),
        db.importedSourceCitations.toArray(),
        db.customSources.toArray(),
        db.ingestionJobs.orderBy("updatedAt").reverse().toArray(),
        db.settings.toArray(),
        db.savedVials.orderBy("updatedAt").reverse().limit(12).toArray(),
      ]);

      return {
        favorites,
        notes,
        recentViews,
        calculatorHistory,
        chatSessions,
        chatMessages,
        importedArticles,
        importedDocuments,
        importedTranscripts,
        importedPeptides,
        importedCategories,
        importedVendors,
        importedVendorProducts,
        importedSourceCitations,
        customSources,
        ingestionJobs,
        settings,
        savedVials,
      };
    } catch {
      return EMPTY_DYNAMIC_VAULT_STATE;
    }
  }, []);

  const baseData = seedData ?? {
    categories: [],
    topics: [],
    sources: [],
    vendors: [],
    vendorProducts: [],
    peptides: [],
    articles: [],
    documents: [],
    transcripts: [],
    sourceCitations: [],
  };

  const allPeptides = mergeByKey(
    baseData.peptides,
    dynamic?.importedPeptides ?? [],
    (item) => item.slug,
  );

  return useMemo(
    () => ({
      categories: mergeByKey(
        baseData.categories,
        dynamic?.importedCategories ?? [],
        (item) => item.slug,
      ),
      topics: baseData.topics,
      sources: [...baseData.sources, ...(dynamic?.customSources ?? [])],
      vendors: mergeByKey(
        baseData.vendors ?? [],
        dynamic?.importedVendors ?? [],
        (item) => item.slug,
      ),
      vendorProducts: mergeByKey(
        baseData.vendorProducts ?? [],
        dynamic?.importedVendorProducts ?? [],
        (item) => item.slug,
      ),
      allPeptides,
      peptides: allPeptides.filter(isPublicPeptideEntity),
      articles: [...baseData.articles, ...(dynamic?.importedArticles ?? [])],
      documents: [...baseData.documents, ...(dynamic?.importedDocuments ?? [])],
      transcripts: [...baseData.transcripts, ...(dynamic?.importedTranscripts ?? [])],
      sourceCitations: mergeByKey(
        baseData.sourceCitations,
        dynamic?.importedSourceCitations ?? [],
        (item) => item.id,
      ),
      favorites: dynamic?.favorites ?? [],
      notes: dynamic?.notes ?? [],
      ingestionJobs: dynamic?.ingestionJobs ?? [],
      recentViews: mergeByKey(
        dynamic?.recentViews ?? [],
        sharedRecentViews.recentViews,
        (item) => item.id,
      )
        .sort((left, right) => right.viewedAt.localeCompare(left.viewedAt))
        .slice(0, 96),
      calculatorHistory: dynamic?.calculatorHistory ?? [],
      savedVials: dynamic?.savedVials ?? [],
      chatSessions: dynamic?.chatSessions ?? [],
      chatMessages: dynamic?.chatMessages ?? [],
      settings: dynamic?.settings ?? [],
      isReady: Boolean(dynamic) && isSeedReady,
    }),
    [allPeptides, baseData, dynamic, isSeedReady, sharedRecentViews.recentViews],
  );
}
