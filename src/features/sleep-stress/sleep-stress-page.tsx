import { ArrowRight, BookOpenText, FileStack, Mic2, MoonStar, Waves } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useVaultData } from "@/hooks/use-vault-data";
import type { Article, Document, Transcript } from "@/types/models";

type SleepStressReadingItem = {
  id: string;
  kind: "Article" | "Document" | "Transcript";
  title: string;
  summary: string;
  preview: string;
  sourceLabel: string;
  href: string;
};

const sleepStressFrames = [
  {
    title: "Sleep quality versus sleep fantasy",
    focus: "Sleep depth, awakenings, timing, rhythm, recovery quality",
    answer:
      "Useful when the question is not just what compound sounds calming, but whether the actual sleep pattern, timing, and recovery behavior make sense first.",
  },
  {
    title: "Stress load and nervous-system drag",
    focus: "Overreaching, anxiety, drive mismatch, chronic strain",
    answer:
      "Helps separate true calm-and-recovery issues from stimulant spillover, diet fatigue, and general life-system overload.",
  },
  {
    title: "GH-axis and nighttime recovery",
    focus: "Secretagogues, night dosing, recovery rhythm, sleep architecture",
    answer:
      "Keeps GH-axis and sleep discussion grounded in recovery rhythm instead of treating every night protocol as automatically restorative.",
  },
  {
    title: "Cognition, mood, and next-day function",
    focus: "Brain fog, calm, focus drift, next-day fatigue",
    answer:
      "Useful when poor sleep is spilling into memory, stress tolerance, and mental performance rather than showing up as a narrow bedtime issue.",
  },
];

function clipPreview(value: string, limit = 900) {
  const normalized = value.trim().replace(/\n{3,}/g, "\n\n");
  if (normalized.length <= limit) return normalized;
  return `${normalized.slice(0, limit).trimEnd()}...`;
}

function toReadingItem(record: Article | Document | Transcript, kind: SleepStressReadingItem["kind"]) {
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

export function SleepStressPage() {
  const data = useVaultData();
  const sleepCategory = data.categories.find((item) => item.id === "cat-sleep");
  const sleepTopic = data.topics.find((item) => item.id === "topic-sleep-stress");
  const cognitionTopic = data.topics.find((item) => item.id === "topic-cognition");
  const ghAxisTopic = data.topics.find((item) => item.id === "topic-gh-axis");

  const readingItems = useMemo<SleepStressReadingItem[]>(() => {
    const sleepArticles = data.articles
      .filter(
        (item) =>
          item.topicIds.includes("topic-sleep-stress") ||
          item.topicIds.includes("topic-cognition") ||
          item.categoryIds.includes("cat-sleep"),
      )
      .slice(0, 3)
      .map((item) => toReadingItem(item, "Article"));

    const sleepDocuments = data.documents
      .filter(
        (item) =>
          item.topicIds.includes("topic-sleep-stress") ||
          item.topicIds.includes("topic-cognition") ||
          item.categoryIds.includes("cat-sleep"),
      )
      .slice(0, 2)
      .map((item) => toReadingItem(item, "Document"));

    const sleepTranscripts = data.transcripts
      .filter(
        (item) =>
          item.topicIds.includes("topic-sleep-stress") ||
          item.topicIds.includes("topic-gh-axis") ||
          item.topicIds.includes("topic-cognition"),
      )
      .slice(0, 2)
      .map((item) => toReadingItem(item, "Transcript"));

    return [...sleepArticles, ...sleepDocuments, ...sleepTranscripts];
  }, [data.articles, data.documents, data.transcripts]);

  const linkedPeptides = useMemo(
    () =>
      data.peptides.filter(
        (item) =>
          item.categoryIds.includes("cat-sleep") ||
          item.topicIds.includes("topic-sleep-stress") ||
          item.topicIds.includes("topic-gh-axis") ||
          item.topicIds.includes("topic-cognition"),
      ),
    [data.peptides],
  );

  const [selectedId, setSelectedId] = useState("");
  const activeItem = readingItems.find((item) => item.id === selectedId) ?? readingItems[0];

  return (
    <div className="space-y-8">
      <section className="panel space-y-6 p-6">
        <div className="eyebrow">Sleep and stress education</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">Sleep quality, stress load, and recovery rhythm</h1>
            <p className="text-sm leading-7 text-slate-300">
              Use this lane when the question is not just what helps at bedtime, but whether poor
              sleep, recovery drag, anxiety, stimulant spillover, GH-axis timing, or next-day brain
              fog are all part of the same system problem.
            </p>
            <p className="text-sm leading-7 text-slate-400">
              The goal is to keep sleep and stress questions grounded in rhythm, load, and
              recovery behavior instead of treating every issue as a one-compound fix.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/gh-axis">
              <Button variant="secondary">Open GH-axis</Button>
            </Link>
            <Link to="/research">
              <Button variant="ghost">Open research</Button>
            </Link>
            <Link to="/assistant">
              <Button variant="ghost">Ask assistant</Button>
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {sleepCategory ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/categories/${sleepCategory.slug}`}
            >
              {sleepCategory.name}
            </Link>
          ) : null}
          {sleepTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${sleepTopic.slug}`}
            >
              {sleepTopic.name}
            </Link>
          ) : null}
          {cognitionTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${cognitionTopic.slug}`}
            >
              {cognitionTopic.name}
            </Link>
          ) : null}
          {ghAxisTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${ghAxisTopic.slug}`}
            >
              {ghAxisTopic.name}
            </Link>
          ) : null}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <div className="eyebrow">Start with systems</div>
          <h2 className="section-title">Review sleep questions through rhythm, load, recovery, and next-day function</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {sleepStressFrames.map((item) => (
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
              <h2 className="section-title">Sleep and stress reading workspace</h2>
              <p className="max-w-3xl text-sm leading-7 text-slate-300">
                Start with the existing sleep, cognition, and recovery notes already linked in the
                vault instead of bouncing between broad categories first.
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
              <h3 className="mt-2 text-xl font-semibold text-white">Choose the next sleep-path reading</h3>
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
            <MoonStar className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Use this lane when the question is...</h2>
          </div>
          <div className="space-y-3 text-sm leading-7 text-slate-300">
            <p>Is poor sleep really a rhythm and recovery issue rather than a missing bedtime peptide?</p>
            <p>Is stress load, stimulant spillover, or overreaching causing the nighttime problem?</p>
            <p>Are GH-axis protocols, appetite agents, or cognition compounds making sleep architecture worse?</p>
            <p>Is next-day calm, focus, and mood the better lens than only asking whether you fell asleep?</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/cognition"
            >
              Open cognition lane
            </Link>
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/gh-axis"
            >
              Open GH-axis lane
            </Link>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-2 text-white">
            <Waves className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Compounds and lanes tied to sleep and stress questions</h2>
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
                    "Linked because this record often sits inside sleep, stress, recovery, or next-day function questions."}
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
            Sleep and stress framing now has a dedicated public reading lane instead of being
            scattered across GH-axis, cognition, and mixed recovery pages.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <FileStack className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Guides</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Longer-form notes and handbook material can now be opened from a sleep-first surface
            instead of only through the general documents index.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <Mic2 className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Transcripts</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Creator transcript context for recovery rhythm, overreaching, nighttime protocols, and
            next-day function is now part of the same public sleep surface.
          </div>
        </Card>
      </section>
    </div>
  );
}
