import { useEffect, useState } from "react";
import type {
  Article,
  Category,
  Document,
  PeptideCompound,
  Source,
  SourceCitation,
  Topic,
  Transcript,
  Vendor,
  VendorProduct,
} from "@/types/models";
export interface SeedDataPayload {
  categories: Category[];
  topics: Topic[];
  sources: Source[];
  vendors: Vendor[];
  vendorProducts: VendorProduct[];
  peptides: PeptideCompound[];
  articles: Article[];
  documents: Document[];
  transcripts: Transcript[];
  sourceCitations: SourceCitation[];
}

let cachedSeedData: SeedDataPayload | null = null;
let seedDataPromise: Promise<SeedDataPayload> | null = null;

async function loadSeedDataModule() {
  if (cachedSeedData) return cachedSeedData;
  if (!seedDataPromise) {
    seedDataPromise = import("@/data/seed")
      .then((module) => module.loadSeedData())
      .then((payload) => {
        cachedSeedData = payload as SeedDataPayload;
        return cachedSeedData;
      });
  }

  return seedDataPromise;
}

export function useSeedData() {
  const [seedData, setSeedData] = useState<SeedDataPayload | null>(cachedSeedData);

  useEffect(() => {
    let isMounted = true;

    if (!seedData) {
      void loadSeedDataModule().then((payload) => {
        if (isMounted) setSeedData(payload);
      });
    }

    return () => {
      isMounted = false;
    };
  }, [seedData]);

  return {
    seedData,
    isReady: Boolean(seedData),
  };
}
