import { useSearchParams } from "react-router-dom";
import { AssistantChatPanel } from "@/components/assistant-chat-panel";
import { useVaultData } from "@/hooks/use-vault-data";

export function AssistantPage() {
  const data = useVaultData();
  const [params] = useSearchParams();
  const selectedPackId = params.get("pack") ?? undefined;
  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <div className="eyebrow">Peptide and performance chat</div>
        <h1 className="text-4xl font-semibold text-white">Assistant</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
          Ask direct questions about peptides, PEDs, bloodwork, recovery, training, vendors, and
          research themes through a cleaner chat-first interface. The deeper source and collection
          controls are still available, but they stay out of the way until you need them.
        </p>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="eyebrow">Compare compounds</div>
            <div className="mt-2 text-sm leading-7 text-slate-300">
              Use it to compare mechanisms, recovery use cases, appetite tools, endocrine support,
              and related research angles.
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="eyebrow">Find stronger reading</div>
            <div className="mt-2 text-sm leading-7 text-slate-300">
              Let the assistant point you toward studies, guides, transcripts, and creator material
              worth opening next.
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="eyebrow">Stay evidence-aware</div>
            <div className="mt-2 text-sm leading-7 text-slate-300">
              Answers surface grounded, weak, or insufficient evidence states so the confidence stays visible.
            </div>
          </div>
        </div>
      </div>
      <AssistantChatPanel
        articles={data.articles}
        documents={data.documents}
        messages={data.chatMessages}
        notes={data.notes}
        peptides={data.peptides}
        selectedPackId={selectedPackId}
        sessions={data.chatSessions}
        sourceCitations={data.sourceCitations}
        sources={data.sources}
        transcripts={data.transcripts}
      />
    </div>
  );
}
