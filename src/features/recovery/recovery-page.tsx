import { Activity, ArrowRight, BookOpenText, FileStack, HeartPulse, Mic2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useVaultData } from "@/hooks/use-vault-data";
import type { Article, Document, Transcript } from "@/types/models";

type RecoveryReadingItem = {
  id: string;
  kind: "Article" | "Document" | "Transcript";
  title: string;
  summary: string;
  preview: string;
  sourceLabel: string;
  href: string;
};

const recoverySystems = [
  {
    title: "Soft tissue and healing logs",
    markers: "Pain, mobility, tissue tolerance, reload progress",
    answer:
      "Useful when the real question is how recovery is being tracked over time rather than whether one compound is supposed to feel magical.",
  },
  {
    title: "Rehab quality and patience",
    markers: "Workload reduction, movement quality, reloading, timeline",
    answer:
      "Keeps users focused on whether rehab quality is improving instead of treating compounds as a replacement for coherent rehab.",
  },
  {
    title: "Inflammation and irritation context",
    markers: "Training irritation, movement friction, flare patterns",
    answer:
      "Helps frame whether the bottleneck is tissue healing, movement selection, or general inflammatory load around the injured area.",
  },
  {
    title: "Recovery versus training continuity",
    markers: "Pain management, mobility, deload needs, return-to-work logic",
    answer:
      "Useful when the real goal is staying functional and keeping training continuity instead of forcing a fast return for the wrong reason.",
  },
];

function clipPreview(value: string, limit = 900) {
  const normalized = value.trim().replace(/\n{3,}/g, "\n\n");
  if (normalized.length <= limit) return normalized;
  return `${normalized.slice(0, limit).trimEnd()}...`;
}

function toReadingItem(record: Article | Document | Transcript, kind: RecoveryReadingItem["kind"]) {
  if (kind === "Article") {
    const article = record as Article;
    return {
      id: article.id,
      kind,
      title: article.title,
      summary: article.summary,
      preview: clipPreview(article.excerpt || article.bodyText),
      sourceLabel: article.sourceSite,
      href: `/articles/${article.slug}`,
    };
  }

  if (kind === "Document") {
    const document = record as Document;
    return {
      id: document.id,
      kind,
      title: document.title,
      summary: document.summary,
      preview: clipPreview(document.extractedText),
      sourceLabel: document.fileName,
      href: `/documents/${document.slug}`,
    };
  }

  const transcript = record as Transcript;
  return {
    id: transcript.id,
    kind,
    title: transcript.title,
    summary: transcript.summary,
    preview: clipPreview(transcript.transcriptText),
    sourceLabel: transcript.channelName,
    href: `/transcripts/${transcript.slug}`,
  };
}

export function RecoveryPage() {
  const data = useVaultData();
  const recoveryTopic = data.topics.find((item) => item.id === "topic-recovery");
  const sleepStressTopic = data.topics.find((item) => item.id === "topic-sleep-stress");
  const recoveryCategory = data.categories.find((item) => item.id === "cat-recovery");

  const readingItems = useMemo<RecoveryReadingItem[]>(() => {
    const articles = data.articles
      .filter((item) => item.topicIds.includes("topic-recovery") || item.categoryIds.includes("cat-recovery"))
      .slice(0, 3)
      .map((item) => toReadingItem(item, "Article"));

    const documents = data.documents
      .filter((item) => item.topicIds.includes("topic-recovery") || item.categoryIds.includes("cat-recovery"))
      .slice(0, 2)
      .map((item) => toReadingItem(item, "Document"));

    const transcripts = data.transcripts
      .filter((item) => item.topicIds.includes("topic-recovery"))
      .slice(0, 2)
      .map((item) => toReadingItem(item, "Transcript"));

    return [...articles, ...documents, ...transcripts];
  }, [data.articles, data.documents, data.transcripts]);

  const linkedPeptides = useMemo(
    () =>
      data.peptides.filter(
        (item) =>
          item.topicIds.includes("topic-recovery") ||
          item.categoryIds.includes("cat-recovery") ||
          item.topicIds.includes("topic-gut-inflammation") ||
          item.topicIds.includes("topic-sleep-stress"),
      ),
    [data.peptides],
  );

  const [selectedId, setSelectedId] = useState("");
  const activeItem = readingItems.find((item) => item.id === selectedId) ?? readingItems[0];

  return (
    <div className="space-y-8">
      <section className="panel space-y-6 p-6">
        <div className="eyebrow">Recovery education</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">
              Recovery, tissue repair, and rehab context
            </h1>
            <p className="text-sm leading-7 text-slate-300">
              Use this lane when the question is soft tissue repair, injury tracking, mobility,
              reloading, inflammation, or how recovery compounds fit into a rehab process without
              pretending they replace actual rehab quality.
            </p>
            <p className="text-sm leading-7 text-slate-400">
              The goal is to frame healing around logs, movement quality, patience, and realistic
              return-to-training logic.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/research">
              <Button variant="secondary">Open research</Button>
            </Link>
            <Link to="/assistant">
              <Button variant="ghost">Ask assistant</Button>
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {recoveryCategory ? (
            <Link className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300" to={`/categories/${recoveryCategory.slug}`}>
              {recoveryCategory.name}
            </Link>
          ) : null}
          {recoveryTopic ? (
            <Link className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300" to={`/topics/${recoveryTopic.slug}`}>
              {recoveryTopic.name}
            </Link>
          ) : null}
          {sleepStressTopic ? (
            <Link className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300" to={`/topics/${sleepStressTopic.slug}`}>
              {sleepStressTopic.name}
            </Link>
          ) : null}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <div className="eyebrow">Start with the process</div>
          <h2 className="section-title">Review recovery by healing variables, not magic expectations</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {recoverySystems.map((item) => (
            <Card className="space-y-3 p-5" key={item.title}>
              <div className="text-sm font-semibold text-white">{item.title}</div>
              <div className="text-[11px] uppercase tracking-[0.18em] text-cyan-300">
                {item.markers}
              </div>
              <div className="text-sm leading-7 text-slate-300">{item.answer}</div>
            </Card>
          ))}
        </div>
      </section>

      {activeItem ? (
        <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <Card className="space-y-5 p-6">
            <div className="space-y-3">
              <div className="eyebrow">Read next</div>
              <h2 className="section-title">Recovery reading workspace</h2>
              <p className="max-w-3xl text-sm leading-7 text-slate-300">
                Recovery notes, rehab documents, and healing transcripts now live in one public lane
                instead of being spread across compounds, topics, and general research browse.
              </p>
            </div>

            <div className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-cyan-100">
                      {activeItem.kind}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300">
                      {activeItem.sourceLabel}
                    </span>
                  </div>
                  <h3 className="text-2xl font-semibold text-white">{activeItem.title}</h3>
                  <p className="max-w-3xl text-sm leading-7 text-slate-300">{activeItem.summary}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link to={activeItem.href}>
                    <Button variant="secondary">Open full entry</Button>
                  </Link>
                  <Link to="/assistant">
                    <Button variant="ghost">Ask assistant</Button>
                  </Link>
                </div>
              </div>

              <div className="mt-5 rounded-[1.35rem] border border-white/10 bg-slate-950/45 p-5">
                <div className="eyebrow">Preview</div>
                <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-200">
                  {activeItem.preview}
                </div>
              </div>
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <div>
              <div className="eyebrow">Queue</div>
              <h3 className="mt-2 text-xl font-semibold text-white">Choose the next reading path</h3>
            </div>
            <div className="space-y-3">
              {readingItems.map((item) => {
                const isActive = item.id === activeItem.id;
                return (
                  <button
                    className={`w-full rounded-[1.35rem] border px-4 py-4 text-left transition ${
                      isActive
                        ? "border-cyan-400/30 bg-cyan-400/10"
                        : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                    }`}
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    type="button"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-white/10 bg-black/20 px-2.5 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300">
                        {item.kind}
                      </span>
                      <span className="text-[11px] uppercase tracking-[0.16em] text-slate-500">
                        {item.sourceLabel}
                      </span>
                    </div>
                    <div className="mt-3 text-sm font-semibold text-white">{item.title}</div>
                    <div className="mt-2 text-sm leading-6 text-slate-400">{item.summary}</div>
                  </button>
                );
              })}
            </div>
          </Card>
        </section>
      ) : null}

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-2 text-white">
            <Activity className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Use this lane when the question is...</h2>
          </div>
          <div className="space-y-3 text-sm leading-7 text-slate-300">
            <p>Is this actually helping tissue tolerance, mobility, and reloading, or just masking impatience?</p>
            <p>What belongs in the recovery log besides compounds?</p>
            <p>Is inflammation the issue, or is the rehab structure still weak?</p>
            <p>What is the next useful reading path before forcing a faster return to training?</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/topics/recovery"
            >
              Open recovery topic
            </Link>
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/research?view=guides"
            >
              Open rehab guides
            </Link>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-2 text-white">
            <HeartPulse className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Compounds tied to recovery questions</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {linkedPeptides.slice(0, 8).map((peptide) => (
              <Link
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:bg-white/[0.06]"
                key={peptide.id}
                to={`/peptides/${peptide.slug}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-white">{peptide.name}</div>
                    <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                      {peptide.summary}
                    </div>
                  </div>
                  <ArrowRight className="mt-0.5 h-4 w-4 text-slate-500" />
                </div>
                <div className="mt-3 text-sm leading-6 text-slate-300">
                  {peptide.quickFacts?.slice(0, 2).map((fact) => fact.value).join(" • ") ||
                    "Linked because this record repeatedly shows up in soft tissue, rehab, or recovery discussions."}
                </div>
              </Link>
            ))}
          </div>
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <BookOpenText className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Articles</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Recovery article context now has its own public surface instead of being buried under
            generic topic and research browse.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <FileStack className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Guides</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            The rehab playbook now sits inside a dedicated recovery flow instead of only in the
            documents index.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <Mic2 className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Transcripts</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Healing and rehab transcript context is now part of the same public recovery surface.
          </div>
        </Card>
      </section>
    </div>
  );
}
