import Dexie, { type Table } from "dexie";
import type {
  AppSetting,
  Article,
  CalculatorHistoryEntry,
  ChatMessage,
  ChatSession,
  Category,
  Document,
  Favorite,
  IngestionJob,
  PeptideCompound,
  RecentView,
  SavedVial,
  SourceCitation,
  Source,
  Transcript,
  UserNote,
  Vendor,
  VendorProduct,
} from "@/types/models";

export class VaultDatabase extends Dexie {
  settings!: Table<AppSetting, string>;
  favorites!: Table<Favorite, string>;
  notes!: Table<UserNote, string>;
  recentViews!: Table<RecentView, string>;
  calculatorHistory!: Table<CalculatorHistoryEntry, string>;
  chatSessions!: Table<ChatSession, string>;
  chatMessages!: Table<ChatMessage, string>;
  importedArticles!: Table<Article, string>;
  importedDocuments!: Table<Document, string>;
  importedTranscripts!: Table<Transcript, string>;
  importedPeptides!: Table<PeptideCompound, string>;
  importedCategories!: Table<Category, string>;
  importedVendors!: Table<Vendor, string>;
  importedVendorProducts!: Table<VendorProduct, string>;
  importedSourceCitations!: Table<SourceCitation, string>;
  customSources!: Table<Source, string>;
  ingestionJobs!: Table<IngestionJob, string>;
  savedVials!: Table<SavedVial, string>;

  constructor() {
    super("research-vault");

    this.version(1).stores({
      settings: "key,updatedAt",
      favorites: "id,[entityType+entityId],createdAt",
      notes: "id,entityType,entityId,pinned,updatedAt",
      recentViews: "id,entityType,entityId,viewedAt",
      calculatorHistory: "id,calculatorType,createdAt",
      chatSessions: "id,updatedAt",
      chatMessages: "id,sessionId,createdAt",
      importedArticles: "id,sourceId,publishedAt,updatedAt",
      importedDocuments: "id,sourceId,updatedAt",
      importedTranscripts: "id,sourceId,publishedAt,updatedAt",
      customSources: "id,slug,type,updatedAt",
    });

    this.version(2).stores({
      settings: "key,updatedAt",
      favorites: "id,[entityType+entityId],createdAt",
      notes: "id,entityType,entityId,pinned,updatedAt",
      recentViews: "id,entityType,entityId,viewedAt",
      calculatorHistory: "id,calculatorType,createdAt",
      chatSessions: "id,updatedAt",
      chatMessages: "id,sessionId,createdAt",
      importedArticles: "id,sourceId,publishedAt,updatedAt",
      importedDocuments: "id,sourceId,updatedAt",
      importedTranscripts: "id,sourceId,publishedAt,updatedAt",
      customSources: "id,slug,type,updatedAt",
      ingestionJobs: "id,adapter,sourceId,status,updatedAt",
    });

    this.version(3).stores({
      settings: "key,updatedAt",
      favorites: "id,[entityType+entityId],createdAt",
      notes: "id,entityType,entityId,pinned,updatedAt",
      recentViews: "id,entityType,entityId,viewedAt",
      calculatorHistory: "id,calculatorType,createdAt",
      chatSessions: "id,updatedAt",
      chatMessages: "id,sessionId,createdAt",
      importedArticles: "id,sourceId,publishedAt,updatedAt",
      importedDocuments: "id,sourceId,updatedAt",
      importedTranscripts: "id,sourceId,publishedAt,updatedAt",
      importedPeptides: "id,slug,updatedAt",
      importedCategories: "id,slug",
      importedVendors: "id,slug,updatedAt",
      importedVendorProducts: "id,vendorId,peptideId,slug,updatedAt",
      customSources: "id,slug,type,updatedAt",
      ingestionJobs: "id,adapter,sourceId,status,updatedAt",
      savedVials: "id,label,updatedAt",
    });

    this.version(4).stores({
      settings: "key,updatedAt",
      favorites: "id,[entityType+entityId],createdAt",
      notes: "id,entityType,entityId,pinned,updatedAt",
      recentViews: "id,entityType,entityId,viewedAt",
      calculatorHistory: "id,calculatorType,createdAt",
      chatSessions: "id,updatedAt",
      chatMessages: "id,sessionId,createdAt",
      importedArticles: "id,sourceId,publishedAt,updatedAt",
      importedDocuments: "id,sourceId,updatedAt",
      importedTranscripts: "id,sourceId,publishedAt,updatedAt",
      importedPeptides: "id,slug,updatedAt",
      importedCategories: "id,slug",
      importedVendors: "id,slug,updatedAt",
      importedVendorProducts: "id,vendorId,peptideId,slug,updatedAt",
      importedSourceCitations: "id,sourceId,entityType,entityId,page,createdAt",
      customSources: "id,slug,type,updatedAt",
      ingestionJobs: "id,adapter,sourceId,status,updatedAt",
      savedVials: "id,label,updatedAt",
    });
  }
}

export const db = new VaultDatabase();
