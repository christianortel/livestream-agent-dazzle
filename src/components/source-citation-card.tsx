import { Link2, Quote } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatCitationPageRange, formatDate } from "@/lib/utils";
import type { SourceCitation } from "@/types/models";

export function SourceCitationCard({ citation }: { citation: SourceCitation }) {
  const pageLabel = formatCitationPageRange(citation.page, citation.pageEnd);

  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="text-sm font-semibold text-white">{citation.label}</div>
          <div className="flex flex-wrap gap-2">
            {citation.section ? <Badge variant="muted">{citation.section}</Badge> : null}
            {pageLabel ? <Badge variant="muted">{pageLabel}</Badge> : null}
            {citation.timestamp ? (
              <Badge variant="muted">{citation.timestamp}</Badge>
            ) : null}
          </div>
        </div>
        {citation.url ? (
          <a
            className="rounded-xl border border-white/10 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
            href={citation.url}
            rel="noreferrer"
            target="_blank"
          >
            <Link2 className="h-4 w-4" />
          </a>
        ) : null}
      </div>
      <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4 text-sm leading-6 text-slate-300">
        <Quote className="mb-2 h-4 w-4 text-cyan-300" />
        {citation.excerpt}
      </div>
      <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
        Added {formatDate(citation.createdAt)}
      </div>
    </Card>
  );
}
