import { Upload } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { useVaultData } from "@/hooks/use-vault-data";
import { exportVaultMetadata, importVaultMetadata } from "@/lib/actions";
import { getEntityHrefById, getEntityPackContext } from "@/lib/catalog";

export function NotesPage() {
  const data = useVaultData();
  const [query, setQuery] = useState("");
  const [entityType, setEntityType] = useState("");
  const [packTag, setPackTag] = useState("");
  const [importedOnly, setImportedOnly] = useState(false);
  const packTagOptions = [...new Set(data.notes.flatMap((note) => getEntityPackContext(data, note.entityType, note.entityId).packTags))].sort((left, right) => left.localeCompare(right));
  const items = data.notes.filter((note) => {
    const packContext = getEntityPackContext(data, note.entityType, note.entityId);
    return (
      (!query || `${note.title} ${note.body} ${note.tags.join(" ")}`.toLowerCase().includes(query.toLowerCase())) &&
      (!entityType || note.entityType === entityType) &&
      (!packTag || packContext.packTags.includes(packTag)) &&
      (!importedOnly || Boolean(packContext.packId))
    );
  });

  async function onImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const payload = JSON.parse(await file.text());
    await importVaultMetadata(payload);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="eyebrow">Central notes</div>
          <h1 className="text-4xl font-semibold text-white">Notes</h1>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => void exportVaultMetadata()} variant="secondary">Export JSON</Button>
          <label className="inline-flex cursor-pointer items-center rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white">
            <Upload className="mr-2 h-4 w-4" />
            Import JSON
            <input className="hidden" onChange={(event) => void onImport(event)} type="file" />
          </label>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">Visible notes</div>
          <div className="text-2xl font-semibold text-white">{items.length}</div>
          <div className="text-sm text-slate-400">Notes in the current view</div>
        </div>
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">Collection mapped</div>
          <div className="text-2xl font-semibold text-white">
            {items.filter((note) => getEntityPackContext(data, note.entityType, note.entityId).packId).length}
          </div>
          <div className="text-sm text-slate-400">Visible notes linked to imported collections</div>
        </div>
        <div className="panel space-y-2 p-4">
          <div className="eyebrow">Collection themes</div>
          <div className="text-2xl font-semibold text-white">{packTagOptions.length}</div>
          <div className="text-sm text-slate-400">Imported themes referenced by notes</div>
        </div>
      </div>
      <div className="grid gap-6 xl:grid-cols-[0.8fr_2fr]">
        <div className="panel sticky top-24 h-fit space-y-4 p-5">
          <input className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setQuery(event.target.value)} placeholder="Search notes" value={query} />
          <select className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setEntityType(event.target.value)} value={entityType}>
            <option value="">All entity types</option>
            {["peptide", "source", "article", "document", "transcript"].map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white" onChange={(event) => setPackTag(event.target.value)} value={packTag}>
            <option value="">All collection themes</option>
            {packTagOptions.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <label className="flex items-center gap-3 text-sm text-slate-300">
            <input checked={importedOnly} onChange={(event) => setImportedOnly(event.target.checked)} type="checkbox" />
            Imported only
          </label>
        </div>
        <div>
          {items.length ? <div className="grid gap-4 md:grid-cols-2">{items.map((note) => { const packContext = getEntityPackContext(data, note.entityType, note.entityId); const href = getEntityHrefById(data, note.entityType, note.entityId); return <div className="panel p-5" key={note.id}><div className="flex items-center justify-between gap-3"><div><div className="text-lg font-semibold text-white">{note.title}</div><div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">{note.entityType}</div></div><div className="text-xs uppercase tracking-[0.18em] text-cyan-300">{note.pinned ? "Pinned" : "Note"}</div></div>{packContext.packLabel ? <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-cyan-400/20 bg-cyan-400/10 px-4 py-3 text-sm text-cyan-100"><div><div className="font-medium">{packContext.packLabel}</div><div className="mt-1 text-[10px] uppercase tracking-[0.18em] text-cyan-200">{packContext.packTags.join(" · ")}</div></div>{packContext.packId ? <Link className="text-xs uppercase tracking-[0.18em] text-cyan-200" to={`/internal/collections/${packContext.packId}`}>Open collection</Link> : null}</div> : null}<p className="mt-4 text-sm leading-7 text-slate-300">{note.body}</p><div className="mt-4 flex flex-wrap gap-2">{note.tags.map((tag) => <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] uppercase tracking-[0.18em] text-slate-400" key={tag}>{tag}</span>)}</div><div className="mt-4 flex flex-wrap gap-3">{href ? <Link className="text-sm text-cyan-300" to={href}>Open linked entity</Link> : null}{packContext.packId ? <Link className="text-sm text-cyan-300" to={`/assistant?pack=${packContext.packId}`}>Ask assistant in collection</Link> : null}</div></div>; })}</div> : <EmptyState description="Create notes from compound, article, document, transcript, or source detail pages." title="No notes matched" />}
        </div>
      </div>
    </div>
  );
}
