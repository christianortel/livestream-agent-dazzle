import { ArrowRight, BookOpenText, FileStack, Flame, Gauge, Mic2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useVaultData } from "@/hooks/use-vault-data";
import type { Article, Document, Transcript } from "@/types/models";

type ThyroidReadingItem = {
  id: string;
  kind: "Article" | "Document" | "Transcript";
  title: string;
  summary: string;
  preview: string;
  sourceLabel: string;
  href: string;
};

const thyroidFrames = [
  {
    title: "Metabolic drag versus simple under-eating",
    focus: "Output, body temperature, recovery, adherence, false plateaus",
    answer:
      "Useful when someone is blaming thyroid too early and needs to separate real system slowdown from ordinary diet fatigue and compliance problems.",
  },
  {
    title: "Diet phase and bottleneck review",
    focus: "Cutting friction, appetite mismatch, stress load, longer timelines",
    answer:
      "Keeps thyroid discussion grounded in the larger diet-phase context instead of treating it like a stand-alone magic lever.",
  },
  {
    title: "Insulin, glucose, and crossover context",
    focus: "Metabolic coordination, bloodwork overlap, partitioning signals",
    answer:
      "Useful when thyroid questions are really mixed together with insulin-sensitivity, glucose management, and broader metabolic decision-making.",
  },
  {
    title: "GH-axis and energy-perception overlap",
    focus: "Recovery rhythm, fatigue, fullness, output expectations",
    answer:
      "Helps separate thyroid issues from recovery and GH-axis expectations when users flatten every low-energy pattern into the same story.",
  },
];

function clipPreview(value: string, limit = 900) {
  const normalized = value.trim().replace(/\n{3,}/g, "\n\n");
  if (normalized.length <= limit) return normalized;
  return `${normalized.slice(0, limit).trimEnd()}...`;
}

function toReadingItem(record: Article | Document | Transcript, kind: ThyroidReadingItem["kind"]) {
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

export function ThyroidPage() {
  const data = useVaultData();
  const thyroidCategory = data.categories.find((item) => item.id === "cat-thyroid");
  const thyroidTopic = data.topics.find((item) => item.id === "topic-thyroid");
  const metabolicTopic = data.topics.find((item) => item.id === "topic-metabolic");
  const dietPhaseTopic = data.topics.find((item) => item.id === "topic-diet-phase");

  const readingItems = useMemo<ThyroidReadingItem[]>(() => {
    const thyroidArticles = data.articles
      .filter(
        (item) =>
          item.topicIds.includes("topic-thyroid") ||
          item.topicIds.includes("topic-metabolic") ||
          item.topicIds.includes("topic-diet-phase") ||
          item.categoryIds.includes("cat-thyroid"),
      )
      .slice(0, 3)
      .map((item) => toReadingItem(item, "Article"));

    const thyroidDocuments = data.documents
      .filter(
        (item) =>
          item.topicIds.includes("topic-thyroid") ||
          item.topicIds.includes("topic-metabolic") ||
          item.topicIds.includes("topic-diet-phase") ||
          item.categoryIds.includes("cat-thyroid"),
      )
      .slice(0, 2)
      .map((item) => toReadingItem(item, "Document"));

    const thyroidTranscripts = data.transcripts
      .filter(
        (item) =>
          item.topicIds.includes("topic-thyroid") ||
          item.topicIds.includes("topic-metabolic") ||
          item.topicIds.includes("topic-diet-phase"),
      )
      .slice(0, 2)
      .map((item) => toReadingItem(item, "Transcript"));

    return [...thyroidArticles, ...thyroidDocuments, ...thyroidTranscripts];
  }, [data.articles, data.documents, data.transcripts]);

  const linkedPeptides = useMemo(
    () =>
      data.peptides.filter(
        (item) =>
          item.categoryIds.includes("cat-thyroid") ||
          item.topicIds.includes("topic-thyroid") ||
          item.topicIds.includes("topic-metabolic") ||
          item.topicIds.includes("topic-diet-phase"),
      ),
    [data.peptides],
  );

  const [selectedId, setSelectedId] = useState("");
  const activeItem = readingItems.find((item) => item.id === selectedId) ?? readingItems[0];

  return (
    <div className="space-y-8">
      <section className="panel space-y-6 p-6">
        <div className="eyebrow">Thyroid education</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">Thyroid, metabolic pace, and diet-phase bottlenecks</h1>
            <p className="text-sm leading-7 text-slate-300">
              Use this lane when the question is not just whether thyroid is “low,” but whether
              diet fatigue, output mismatch, stress load, insulin context, or a real metabolic
              bottleneck is driving the problem.
            </p>
            <p className="text-sm leading-7 text-slate-400">
              The goal is to connect thyroid questions to metabolic pace, bloodwork, diet phase,
              and realistic troubleshooting instead of treating every plateau like a thyroid-only story.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/metabolic">
              <Button variant="secondary">Open metabolic</Button>
            </Link>
            <Link to="/bloodwork">
              <Button variant="ghost">Open bloodwork</Button>
            </Link>
            <Link to="/assistant">
              <Button variant="ghost">Ask assistant</Button>
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {thyroidCategory ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/categories/${thyroidCategory.slug}`}
            >
              {thyroidCategory.name}
            </Link>
          ) : null}
          {thyroidTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${thyroidTopic.slug}`}
            >
              {thyroidTopic.name}
            </Link>
          ) : null}
          {metabolicTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${metabolicTopic.slug}`}
            >
              {metabolicTopic.name}
            </Link>
          ) : null}
          {dietPhaseTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${dietPhaseTopic.slug}`}
            >
              {dietPhaseTopic.name}
            </Link>
          ) : null}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <div className="eyebrow">Start with systems</div>
          <h2 className="section-title">Review thyroid questions through pacing, diet load, and bloodwork context</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {thyroidFrames.map((item) => (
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
              <h2 className="section-title">Thyroid reading workspace</h2>
              <p className="max-w-3xl text-sm leading-7 text-slate-300">
                Start with the existing thyroid, metabolic, and diet-phase notes already linked in
                the vault instead of bouncing through broad category browse first.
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
              <h3 className="mt-2 text-xl font-semibold text-white">Choose the next thyroid-path reading</h3>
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
            <Gauge className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Use this lane when the question is...</h2>
          </div>
          <div className="space-y-3 text-sm leading-7 text-slate-300">
            <p>Is this a real thyroid bottleneck, or just predictable diet-phase drag and lower output?</p>
            <p>Are bloodwork, insulin sensitivity, and metabolic context part of the same problem?</p>
            <p>Is the plateau really thyroid-related, or is adherence, stress load, and recovery debt doing most of the work?</p>
            <p>Are users expecting rapid body-composition changes from a system that is still constrained elsewhere?</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/metabolic"
            >
              Open metabolic lane
            </Link>
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/bloodwork"
            >
              Open bloodwork lane
            </Link>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-2 text-white">
            <Flame className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Compounds and lanes tied to thyroid questions</h2>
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
                    "Linked because this record often sits inside thyroid, diet-phase, or broader metabolic bottleneck questions."}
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
            Thyroid framing now has a dedicated public reading lane instead of being scattered across
            metabolic, bloodwork, and mixed diet-phase pages.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <FileStack className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Guides</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Longer-form notes and handbook material can now be opened from a thyroid-first surface
            instead of only through the general documents index.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <Mic2 className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Transcripts</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Creator transcript context for dieting friction, low-output plateaus, and metabolic
            troubleshooting is now part of the same public thyroid surface.
          </div>
        </Card>
      </section>
    </div>
  );
}
