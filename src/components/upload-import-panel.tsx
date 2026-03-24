import { Upload, Globe2, FileJson, MessageSquareQuote } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { db } from "@/lib/db";
import {
  fileToDocument,
  parseBulkImport,
  transcriptFromManualInput,
  websiteImportAdapters,
} from "@/lib/importers";
import type { Source } from "@/types/models";

export function UploadImportPanel({ sources }: { sources: Source[] }) {
  const [articleUrl, setArticleUrl] = useState("");
  const [articleTitle, setArticleTitle] = useState("");
  const [articleBody, setArticleBody] = useState("");
  const [articleSummary, setArticleSummary] = useState("");
  const [selectedSourceId, setSelectedSourceId] = useState(sources[0]?.id ?? "");
  const [bulkText, setBulkText] = useState("");
  const [transcriptText, setTranscriptText] = useState("");
  const [transcriptTitle, setTranscriptTitle] = useState("");
  const quickSources = sources.filter((source) =>
    [
      "src-mpmd",
      "src-vigorous-steve",
      "src-pubmed",
      "src-reddit-steroids",
      "src-reddit-mpmd",
      "src-llewellyn-anabolics",
      "src-tanner-faq",
    ].includes(source.id),
  );

  async function handleDocumentUpload(files: FileList | null) {
    if (!files?.length || !selectedSourceId) return;
    for (const file of Array.from(files)) {
      const document = await fileToDocument(file, selectedSourceId);
      await db.importedDocuments.put(document);
    }
  }

  async function saveArticleImport() {
    const source = sources.find((item) => item.id === selectedSourceId);
    if (!source || !articleTitle.trim()) return;
    const adapter =
      websiteImportAdapters.find((item) => item.matches(articleUrl)) ??
      websiteImportAdapters[websiteImportAdapters.length - 1];
    await db.importedArticles.put(
      adapter.normalizeArticle({
        url: articleUrl,
        title: articleTitle,
        source,
        author: "Manual import",
        bodyText: articleBody,
        summary: articleSummary || articleBody.slice(0, 180),
        tags: ["imported"],
      }),
    );
    setArticleTitle("");
    setArticleUrl("");
    setArticleBody("");
    setArticleSummary("");
  }

  async function importTranscript() {
    if (!transcriptTitle.trim() || !selectedSourceId) return;
    await db.importedTranscripts.put(
      transcriptFromManualInput({
        sourceId: selectedSourceId,
        title: transcriptTitle,
        platform: "Manual import",
        channelName: "Manual transcript",
        transcriptText,
        summary: transcriptText.slice(0, 180),
      }),
    );
    setTranscriptTitle("");
    setTranscriptText("");
  }

  async function importBundledPreset() {
    const response = await fetch("/import-presets/provided-corpus.json");
    if (!response.ok) return;
    const payload = parseBulkImport(await response.text());
    await Promise.all([
      ...(payload.sourceCitations ?? []).map((item) => db.importedSourceCitations.put(item)),
      ...(payload.articles ?? []).map((item) => db.importedArticles.put(item)),
      ...(payload.documents ?? []).map((item) => db.importedDocuments.put(item)),
      ...(payload.transcripts ?? []).map((item) => db.importedTranscripts.put(item)),
      ...(payload.sources ?? []).map((item) => db.customSources.put(item)),
      ...(payload.notes ?? []).map((item) => db.notes.put(item)),
      ...(payload.favorites ?? []).map((item) => db.favorites.put(item)),
      ...(payload.ingestionJobs ?? []).map((item) => db.ingestionJobs.put(item)),
    ]);
  }

  async function importBulkJson() {
    const payload = parseBulkImport(bulkText);
    await Promise.all([
      ...(payload.sourceCitations ?? []).map((item) => db.importedSourceCitations.put(item)),
      ...(payload.articles ?? []).map((item) => db.importedArticles.put(item)),
      ...(payload.documents ?? []).map((item) => db.importedDocuments.put(item)),
      ...(payload.transcripts ?? []).map((item) => db.importedTranscripts.put(item)),
      ...(payload.sources ?? []).map((item) => db.customSources.put(item)),
      ...(payload.notes ?? []).map((item) => db.notes.put(item)),
      ...(payload.favorites ?? []).map((item) => db.favorites.put(item)),
      ...(payload.ingestionJobs ?? []).map((item) => db.ingestionJobs.put(item)),
    ]);
    setBulkText("");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="panel space-y-4 p-5">
        <div className="flex items-center gap-3 text-white">
          <Upload className="h-5 w-5 text-cyan-300" />
          <h3 className="text-lg font-semibold">Manual local file import</h3>
        </div>
        <select
          className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white"
          onChange={(event) => setSelectedSourceId(event.target.value)}
          value={selectedSourceId}
        >
          {sources.map((source) => (
            <option key={source.id} value={source.id}>
              {source.name}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap gap-2">
          {quickSources.map((source) => (
            <button
              className={`rounded-full border px-3 py-1.5 text-xs uppercase tracking-[0.18em] ${
                selectedSourceId === source.id
                  ? "border-cyan-300/30 bg-cyan-400/10 text-cyan-100"
                  : "border-white/10 bg-white/[0.03] text-slate-400"
              }`}
              key={source.id}
              onClick={() => setSelectedSourceId(source.id)}
              type="button"
            >
              {source.name}
            </button>
          ))}
        </div>
        <input
          accept=".pdf,.docx,.txt,.md,.json"
          className="block w-full rounded-2xl border border-dashed border-white/15 bg-slate-950/40 p-5 text-sm text-slate-300 file:mr-4 file:rounded-xl file:border-0 file:bg-cyan-400/10 file:px-4 file:py-2 file:text-cyan-100"
          multiple
          onChange={(event) => void handleDocumentUpload(event.target.files)}
          type="file"
        />
        <p className="text-sm text-slate-400">
          This is the fallback path for one-off files you already own locally. PDFs are parsed with
          `pdfjs-dist`, DOCX files with `mammoth`, and text-based formats are stored directly for
          offline search and retrieval.
        </p>
        <Button onClick={() => void importBundledPreset()} variant="secondary">
          Load provided local corpus preset
        </Button>
      </div>

      <div className="panel space-y-4 p-5">
        <div className="flex items-center gap-3 text-white">
          <Globe2 className="h-5 w-5 text-cyan-300" />
          <h3 className="text-lg font-semibold">Manual article normalization</h3>
        </div>
        <Input onChange={(event) => setArticleUrl(event.target.value)} placeholder="Source URL" value={articleUrl} />
        <Input onChange={(event) => setArticleTitle(event.target.value)} placeholder="Article title" value={articleTitle} />
        <Textarea onChange={(event) => setArticleSummary(event.target.value)} placeholder="Optional summary" value={articleSummary} />
        <Textarea onChange={(event) => setArticleBody(event.target.value)} placeholder="Paste cleaned article text or extracted HTML text here" value={articleBody} />
        <Button onClick={() => void saveArticleImport()}>Save article import</Button>
      </div>

      <div className="panel space-y-4 p-5">
        <div className="flex items-center gap-3 text-white">
          <MessageSquareQuote className="h-5 w-5 text-cyan-300" />
          <h3 className="text-lg font-semibold">Manual transcript fallback</h3>
        </div>
        <Input onChange={(event) => setTranscriptTitle(event.target.value)} placeholder="Video or transcript title" value={transcriptTitle} />
        <Textarea onChange={(event) => setTranscriptText(event.target.value)} placeholder="Paste transcript text or captions" value={transcriptText} />
        <Button onClick={() => void importTranscript()}>Store transcript</Button>
      </div>

      <div className="panel space-y-4 p-5">
        <div className="flex items-center gap-3 text-white">
          <FileJson className="h-5 w-5 text-cyan-300" />
          <h3 className="text-lg font-semibold">Bulk payload import</h3>
        </div>
        <Textarea onChange={(event) => setBulkText(event.target.value)} placeholder="Paste JSON containing articles, documents, transcripts, sources, notes, or favorites" value={bulkText} />
        <Button onClick={() => void importBulkJson()} variant="secondary">
          Import JSON payload
        </Button>
      </div>
    </div>
  );
}
