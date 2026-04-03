import { ArrowRight, BookOpenText, FileStack, Mic2, ShieldAlert, Waves } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useVaultData } from "@/hooks/use-vault-data";
import type { Article, Document, Transcript } from "@/types/models";

type GutInflammationReadingItem = {
  id: string;
  kind: "Article" | "Document" | "Transcript";
  title: string;
  summary: string;
  preview: string;
  sourceLabel: string;
  href: string;
};

const gutFrames = [
  {
    title: "Barrier stress versus generic inflammation talk",
    focus: "Gut irritation, permeability narratives, recovery friction, vague symptom buckets",
    answer:
      "Useful when users are flattening every GI or recovery complaint into one inflammation story instead of reviewing the actual stressors and pattern.",
  },
  {
    title: "Repair overlap and tissue context",
    focus: "BPC-157, VIP, soft-tissue repair, chronic irritation, downstream stress load",
    answer:
      "Keeps gut-support questions connected to broader repair and inflammatory-friction context instead of treating them as totally separate systems.",
  },
  {
    title: "Diet phase, appetite, and digestion",
    focus: "Food volume, appetite pressure, cutting friction, meal tolerance",
    answer:
      "Useful when the real bottleneck is how aggressive diet structure and food choice are interacting with digestion and compliance.",
  },
  {
    title: "Immune and systemic crossover",
    focus: "Immune-support overlap, stress susceptibility, recovery debt",
    answer:
      "Helps separate stand-alone gut complaints from broader immune-support and systemic stress patterns that keep resurfacing.",
  },
];

function clipPreview(value: string, limit = 900) {
  const normalized = value.trim().replace(/\n{3,}/g, "\n\n");
  if (normalized.length <= limit) return normalized;
  return `${normalized.slice(0, limit).trimEnd()}...`;
}

function toReadingItem(record: Article | Document | Transcript, kind: GutInflammationReadingItem["kind"]) {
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

export function GutInflammationPage() {
  const data = useVaultData();
  const gutTopic = data.topics.find((item) => item.id === "topic-gut-inflammation");
  const recoveryTopic = data.topics.find((item) => item.id === "topic-recovery");
  const immuneTopic = data.topics.find((item) => item.id === "topic-immune-support");
  const recoveryCategory = data.categories.find((item) => item.id === "cat-recovery");

  const readingItems = useMemo<GutInflammationReadingItem[]>(() => {
    const gutArticles = data.articles
      .filter(
        (item) =>
          item.topicIds.includes("topic-gut-inflammation") ||
          item.topicIds.includes("topic-recovery") ||
          item.topicIds.includes("topic-immune-support"),
      )
      .slice(0, 3)
      .map((item) => toReadingItem(item, "Article"));

    const gutDocuments = data.documents
      .filter(
        (item) =>
          item.topicIds.includes("topic-gut-inflammation") ||
          item.topicIds.includes("topic-recovery") ||
          item.topicIds.includes("topic-immune-support"),
      )
      .slice(0, 2)
      .map((item) => toReadingItem(item, "Document"));

    const gutTranscripts = data.transcripts
      .filter(
        (item) =>
          item.topicIds.includes("topic-gut-inflammation") ||
          item.topicIds.includes("topic-recovery") ||
          item.topicIds.includes("topic-immune-support"),
      )
      .slice(0, 2)
      .map((item) => toReadingItem(item, "Transcript"));

    return [...gutArticles, ...gutDocuments, ...gutTranscripts];
  }, [data.articles, data.documents, data.transcripts]);

  const linkedPeptides = useMemo(
    () =>
      data.peptides.filter(
        (item) =>
          item.topicIds.includes("topic-gut-inflammation") ||
          item.topicIds.includes("topic-recovery") ||
          item.topicIds.includes("topic-immune-support") ||
          item.categoryIds.includes("cat-recovery"),
      ),
    [data.peptides],
  );

  const [selectedId, setSelectedId] = useState("");
  const activeItem = readingItems.find((item) => item.id === selectedId) ?? readingItems[0];

  return (
    <div className="space-y-8">
      <section className="panel space-y-6 p-6">
        <div className="eyebrow">Gut and inflammation education</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">Gut irritation, inflammation, and repair overlap</h1>
            <p className="text-sm leading-7 text-slate-300">
              Use this lane when the question is not just whether a gut-support compound exists, but
              whether barrier stress, food tolerance, recovery friction, inflammation, and immune
              overlap are part of the same system problem.
            </p>
            <p className="text-sm leading-7 text-slate-400">
              The goal is to connect gut and inflammation questions to repair context, diet
              structure, and broader stress load instead of treating them like isolated GI trivia.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/recovery">
              <Button variant="secondary">Open recovery</Button>
            </Link>
            <Link to="/immune">
              <Button variant="ghost">Open immune</Button>
            </Link>
            <Link to="/assistant">
              <Button variant="ghost">Ask assistant</Button>
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {gutTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${gutTopic.slug}`}
            >
              {gutTopic.name}
            </Link>
          ) : null}
          {recoveryTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${recoveryTopic.slug}`}
            >
              {recoveryTopic.name}
            </Link>
          ) : null}
          {immuneTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${immuneTopic.slug}`}
            >
              {immuneTopic.name}
            </Link>
          ) : null}
          {recoveryCategory ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/categories/${recoveryCategory.slug}`}
            >
              {recoveryCategory.name}
            </Link>
          ) : null}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <div className="eyebrow">Start with systems</div>
          <h2 className="section-title">Review gut questions through repair, irritation, diet pressure, and immune crossover</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {gutFrames.map((item) => (
            <Card className="space-y-3 p-5" key={item.title}>
              <div className="text-sm font-semibold text-white">{item.title}</div>
              <div className="text-[11px] uppercase tracking-[0.18em] text-cyan-300">{item.focus}</div>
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
              <h2 className="section-title">Gut and inflammation reading workspace</h2>
              <p className="max-w-3xl text-sm leading-7 text-slate-300">
                Start with the existing gut, recovery, and immune-support notes already linked in
                the vault instead of bouncing through mixed research indexes first.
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
              <h3 className="mt-2 text-xl font-semibold text-white">Choose the next gut-path reading</h3>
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
            <ShieldAlert className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Use this lane when the question is...</h2>
          </div>
          <div className="space-y-3 text-sm leading-7 text-slate-300">
            <p>Is this really a gut-support problem, or just a vague inflammation label being used too broadly?</p>
            <p>Are food volume, digestion, and cutting structure making the gut problem worse?</p>
            <p>Is repair overlap and chronic irritation the bigger issue than one narrow GI symptom?</p>
            <p>Are immune-support and resilience questions part of the same downstream pattern?</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/recovery"
            >
              Open recovery lane
            </Link>
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/immune"
            >
              Open immune lane
            </Link>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-2 text-white">
            <Waves className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Compounds and lanes tied to gut and inflammation questions</h2>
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
                    "Linked because this record often sits inside gut irritation, repair, inflammation, or immune-overlap questions."}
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
            Gut and inflammation framing now has a dedicated public reading lane instead of being
            scattered across recovery, immune, and mixed research pages.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <FileStack className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Guides</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Longer-form notes and handbook material can now be opened from a gut-first surface
            instead of only through the general documents index.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <Mic2 className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Transcripts</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Creator transcript context for gut support, inflammation, repair, and immune overlap is
            now part of the same public gut surface.
          </div>
        </Card>
      </section>
    </div>
  );
}
