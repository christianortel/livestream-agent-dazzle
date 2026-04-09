import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArticleCard, DocumentCard, PeptideCard, SourceCard, TranscriptCard, VendorCard } from "@/components/cards";
import { EmptyState } from "@/components/empty-state";
import { useVaultData } from "@/hooks/use-vault-data";
import { getLinkedContentCounts, getPeptidePresentation, getSourceImportSummary } from "@/lib/catalog";

export function FavoritesPage() {
  const data = useVaultData();
  const [packTag, setPackTag] = useState("");
  const [packMappedOnly, setPackMappedOnly] = useState(false);
  const favoritePeptides = data.peptides.filter((item) => data.favorites.some((favorite) => favorite.entityType === "peptide" && favorite.entityId === item.id));
  const favoriteArticles = data.articles.filter((item) => data.favorites.some((favorite) => favorite.entityType === "article" && favorite.entityId === item.id));
  const favoriteDocuments = data.documents.filter((item) => data.favorites.some((favorite) => favorite.entityType === "document" && favorite.entityId === item.id));
  const favoriteSources = data.sources.filter((item) => data.favorites.some((favorite) => favorite.entityType === "source" && favorite.entityId === item.id));
  const favoriteVendors = data.vendors.filter((item) => data.favorites.some((favorite) => favorite.entityType === "vendor" && favorite.entityId === item.id));
  const favoriteTranscripts = data.transcripts.filter((item) => data.favorites.some((favorite) => favorite.entityType === "transcript" && favorite.entityId === item.id));
  const packTagOptions = useMemo(
    () =>
      [
        ...new Set(
          [
            ...favoriteArticles.flatMap((item) => item.importMeta?.packTags ?? []),
            ...favoriteDocuments.flatMap((item) => item.importMeta?.packTags ?? []),
            ...favoriteTranscripts.flatMap((item) => item.importMeta?.packTags ?? []),
            ...favoriteSources.flatMap((item) => getSourceImportSummary(data, item.id).packTags),
          ],
        ),
      ].sort((left, right) => left.localeCompare(right)),
    [data, favoriteArticles, favoriteDocuments, favoriteSources, favoriteTranscripts],
  );

  const sourceImportSummaries = useMemo(
    () => new Map(favoriteSources.map((item) => [item.id, getSourceImportSummary(data, item.id)])),
    [data, favoriteSources],
  );
  const filteredFavoriteArticles = favoriteArticles.filter(
    (item) =>
      (!packTag || (item.importMeta?.packTags ?? []).includes(packTag)) &&
      (!packMappedOnly || Boolean(item.importMeta?.packId)),
  );
  const filteredFavoriteDocuments = favoriteDocuments.filter(
    (item) =>
      (!packTag || (item.importMeta?.packTags ?? []).includes(packTag)) &&
      (!packMappedOnly || Boolean(item.importMeta?.packId)),
  );
  const filteredFavoriteTranscripts = favoriteTranscripts.filter(
    (item) =>
      (!packTag || (item.importMeta?.packTags ?? []).includes(packTag)) &&
      (!packMappedOnly || Boolean(item.importMeta?.packId)),
  );
  const filteredFavoriteSources = favoriteSources.filter((item) => {
    const summary = sourceImportSummaries.get(item.id);
    return (!packTag || summary?.packTags.includes(packTag)) && (!packMappedOnly || Boolean(summary?.packs.length));
  });
  const packMappedFavoriteCount =
    filteredFavoriteArticles.filter((item) => item.importMeta?.packId).length +
    filteredFavoriteDocuments.filter((item) => item.importMeta?.packId).length +
    filteredFavoriteTranscripts.filter((item) => item.importMeta?.packId).length +
    filteredFavoriteSources.filter((item) => (sourceImportSummaries.get(item.id)?.packs.length ?? 0) > 0).length;

  const hasFavorites = data.favorites.length > 0;

  return (
    <div className="space-y-8">
      <div>
        <div className="eyebrow">Saved shortlist</div>
        <h1 className="text-4xl font-semibold text-white">Favorites</h1>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">Favorites</div>
          <div className="text-2xl font-semibold text-white">{data.favorites.length}</div>
          <div className="text-sm text-slate-400">Saved entities in the shortlist</div>
        </div>
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">Collection mapped</div>
          <div className="text-2xl font-semibold text-white">{packMappedFavoriteCount}</div>
          <div className="text-sm text-slate-400">Visible favorites tied to curated collections</div>
        </div>
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">Collection themes</div>
          <div className="text-2xl font-semibold text-white">{packTagOptions.length}</div>
          <div className="text-sm text-slate-400">Themes represented in imported favorites</div>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,260px)_auto]">
        <div className="panel space-y-4 p-5">
          <select className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setPackTag(event.target.value)} value={packTag}>
            <option value="">All collection themes</option>
            {packTagOptions.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <label className="flex items-center gap-3 text-sm text-slate-300">
            <input checked={packMappedOnly} onChange={(event) => setPackMappedOnly(event.target.checked)} type="checkbox" />
            Collection mapped only
          </label>
        </div>
        <div className="flex items-center justify-end">
          <Link className="text-sm text-cyan-300" to="/internal/collections">
            Open collection explorer
          </Link>
        </div>
      </div>
      {!hasFavorites ? <EmptyState description="Star compounds, documents, or sources to keep a fast recall board here." title="No favorites yet" /> : null}
      {favoritePeptides.length ? <div className="space-y-4"><h2 className="section-title">Compounds</h2><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{favoritePeptides.map((item) => <PeptideCard key={item.id} peptide={item} preview={getPeptidePresentation(data, item)} />)}</div></div> : null}
      {favoriteVendors.length ? <div className="space-y-4"><h2 className="section-title">Vendors</h2><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{favoriteVendors.map((item) => <VendorCard key={item.id} vendor={item} />)}</div></div> : null}
      {filteredFavoriteSources.length ? <div className="space-y-4"><h2 className="section-title">Sources</h2><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filteredFavoriteSources.map((item) => <SourceCard counts={{ ...getLinkedContentCounts(data, item.id), importedRecords: sourceImportSummaries.get(item.id)?.importedRecords ?? 0, citationChunks: sourceImportSummaries.get(item.id)?.citationChunks ?? 0, importedPacks: sourceImportSummaries.get(item.id)?.packs.length ?? 0, packThemes: sourceImportSummaries.get(item.id)?.packTags.length ?? 0 }} key={item.id} source={item} />)}</div></div> : null}
      {filteredFavoriteArticles.length ? <div className="space-y-4"><h2 className="section-title">Articles</h2><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filteredFavoriteArticles.map((item) => <ArticleCard article={item} key={item.id} />)}</div></div> : null}
      {filteredFavoriteDocuments.length ? <div className="space-y-4"><h2 className="section-title">Documents</h2><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filteredFavoriteDocuments.map((item) => <DocumentCard document={item} key={item.id} />)}</div></div> : null}
      {filteredFavoriteTranscripts.length ? <div className="space-y-4"><h2 className="section-title">Transcripts</h2><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filteredFavoriteTranscripts.map((item) => <TranscriptCard key={item.id} transcript={item} />)}</div></div> : null}
    </div>
  );
}
