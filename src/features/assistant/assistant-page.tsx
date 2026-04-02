import { useSearchParams } from "react-router-dom";
import { AssistantChatPanel } from "@/components/assistant-chat-panel";
import { useVaultData } from "@/hooks/use-vault-data";

export function AssistantPage() {
  const data = useVaultData();
  const [params] = useSearchParams();
  const selectedPackId = params.get("pack") ?? undefined;
  const assistantTileClassName =
    "group relative overflow-hidden rounded-[1.35rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.045),rgba(255,255,255,0.02))] p-4 shadow-[0_18px_45px_rgba(2,8,20,0.24)] transition duration-300 hover:-translate-y-1 hover:border-cyan-400/20 hover:bg-white/[0.07]";
  return (
    <div className="space-y-8 overflow-x-hidden">
      <div className="space-y-4">
        <div className="eyebrow">Peptide and performance chat</div>
        <h1 className="text-3xl font-semibold text-white sm:text-4xl">Assistant</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
          Ask direct questions about peptides, PEDs, bloodwork, recovery, training, vendors, and
          research themes through a normal chat-first interface. The live public assistant is built
          to stay grounded in the site corpus first, so compound, vendor, bloodwork, and research
          answers stay tied to the current knowledge base instead of drifting into unsupported claims.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <div className={assistantTileClassName}>
            <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
            <div className="absolute right-[-20%] top-[-24%] h-24 w-24 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15" />
            <div className="eyebrow">Compare compounds</div>
            <div className="mt-2 text-sm leading-7 text-slate-300">
              Use it to compare mechanisms, recovery use cases, appetite tools, endocrine support,
              and related research angles.
            </div>
          </div>
          <div className={assistantTileClassName}>
            <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
            <div className="absolute right-[-20%] top-[-24%] h-24 w-24 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15" />
            <div className="eyebrow">Retrieval-first answers</div>
            <div className="mt-2 text-sm leading-7 text-slate-300">
              The public assistant searches the current site corpus first so answers stay close to
              the compounds, studies, guides, and creator material already imported into Peptipedia.
            </div>
          </div>
          <div className={assistantTileClassName}>
            <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
            <div className="absolute right-[-20%] top-[-24%] h-24 w-24 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15" />
            <div className="eyebrow">Stay evidence-aware</div>
            <div className="mt-2 text-sm leading-7 text-slate-300">
              Answers surface grounded, weak, or insufficient evidence states so confidence stays visible without extra setup.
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
