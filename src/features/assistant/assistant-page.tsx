import { useSearchParams } from "react-router-dom";
import { AssistantChatPanel } from "@/components/assistant-chat-panel";
import { useVaultData } from "@/hooks/use-vault-data";

export function AssistantPage() {
  const data = useVaultData();
  const [params] = useSearchParams();
  const selectedPackId = params.get("pack") ?? undefined;
  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">Source-grounded chat</div>
        <h1 className="text-4xl font-semibold text-white">Assistant</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
          Retrieval stays local to your vault. When the local companion is running, synthesis can be
          routed through Ollama or an OpenAI-compatible provider without exposing secrets in the
          browser.
        </p>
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
