import { ArrowRight, BookOpenText, FileStack, Mic2, Orbit, TimerReset } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useVaultData } from "@/hooks/use-vault-data";
import type { Article, Document, Transcript } from "@/types/models";

type FertilityReadingItem = {
  id: string;
  kind: "Article" | "Document" | "Transcript";
  title: string;
  summary: string;
  preview: string;
  sourceLabel: string;
  href: string;
};

const fertilityFrames = [
  {
    title: "Timeline and planning first",
    focus: "Goal window, suppression depth, restoration pace, preservation logic",
    answer:
      "Useful when the question is not just what compound is popular, but how much time exists and whether the goal is preservation, restoration, or active fertility planning.",
  },
  {
    title: "Markers and reality checks",
    focus: "LH, FSH, testosterone context, estradiol, semen and lab interpretation",
    answer:
      "Keeps fertility questions tied to real markers and timelines instead of vague panic around shutdown or one isolated lab value.",
  },
  {
    title: "hCG, hMG, and SERM context",
    focus: "Use-case fit, timing, overlap, expectation setting",
    answer:
      "Helps separate the role of hCG, hMG, and SERMs instead of flattening every fertility conversation into one interchangeable protocol fantasy.",
  },
  {
    title: "Libido is not fertility",
    focus: "Symptom overlap, endocrine noise, sexual-health versus actual fertility planning",
    answer:
      "Useful when libido, arousal, and symptom relief are being confused with the actual work of fertility preservation or restoration.",
  },
];

function clipPreview(value: string, limit = 900) {
  const normalized = value.trim().replace(/\n{3,}/g, "\n\n");
  if (normalized.length <= limit) return normalized;
  return `${normalized.slice(0, limit).trimEnd()}...`;
}

function toReadingItem(record: Article | Document | Transcript, kind: FertilityReadingItem["kind"]) {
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

export function FertilityPage() {
  const data = useVaultData();
  const fertilityTopic = data.topics.find((item) => item.id === "topic-fertility");
  const endocrineTopic = data.topics.find((item) => item.id === "topic-endocrine");
  const estrogenTopic = data.topics.find((item) => item.id === "topic-estrogen");
  const bloodworkTopic = data.topics.find((item) => item.id === "topic-bloodwork");
  const endocrineCategory = data.categories.find((item) => item.id === "cat-endocrine");

  const readingItems = useMemo<FertilityReadingItem[]>(() => {
    const fertilityArticles = data.articles
      .filter(
        (item) =>
          item.topicIds.includes("topic-fertility") ||
          item.topicIds.includes("topic-endocrine") ||
          item.topicIds.includes("topic-estrogen"),
      )
      .slice(0, 3)
      .map((item) => toReadingItem(item, "Article"));

    const fertilityDocuments = data.documents
      .filter(
        (item) =>
          item.topicIds.includes("topic-fertility") ||
          item.topicIds.includes("topic-endocrine") ||
          item.topicIds.includes("topic-estrogen"),
      )
      .slice(0, 2)
      .map((item) => toReadingItem(item, "Document"));

    const fertilityTranscripts = data.transcripts
      .filter(
        (item) =>
          item.topicIds.includes("topic-fertility") ||
          item.topicIds.includes("topic-endocrine") ||
          item.topicIds.includes("topic-estrogen"),
      )
      .slice(0, 2)
      .map((item) => toReadingItem(item, "Transcript"));

    return [...fertilityArticles, ...fertilityDocuments, ...fertilityTranscripts];
  }, [data.articles, data.documents, data.transcripts]);

  const linkedPeptides = useMemo(
    () =>
      data.peptides.filter(
        (item) =>
          item.topicIds.includes("topic-fertility") ||
          item.topicIds.includes("topic-endocrine") ||
          item.topicIds.includes("topic-estrogen") ||
          item.topicIds.includes("topic-bloodwork") ||
          item.categoryIds.includes("cat-endocrine"),
      ),
    [data.peptides],
  );

  const [selectedId, setSelectedId] = useState("");
  const activeItem = readingItems.find((item) => item.id === selectedId) ?? readingItems[0];

  return (
    <div className="space-y-8">
      <section className="panel space-y-6 p-6">
        <div className="eyebrow">Fertility education</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">Fertility planning, preservation, and restoration context</h1>
            <p className="text-sm leading-7 text-slate-300">
              Use this lane when the question is not just suppression, but how fertility goals,
              restoration timelines, endocrine context, and marker review fit together before people
              overcorrect or improvise.
            </p>
            <p className="text-sm leading-7 text-slate-400">
              The goal is to move fertility questions out of vague panic and into timeline planning,
              lab context, and realistic next-step reading.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/endocrine">
              <Button variant="secondary">Open endocrine</Button>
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
          {endocrineCategory ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/categories/${endocrineCategory.slug}`}
            >
              {endocrineCategory.name}
            </Link>
          ) : null}
          {fertilityTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${fertilityTopic.slug}`}
            >
              {fertilityTopic.name}
            </Link>
          ) : null}
          {endocrineTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${endocrineTopic.slug}`}
            >
              {endocrineTopic.name}
            </Link>
          ) : null}
          {estrogenTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${estrogenTopic.slug}`}
            >
              {estrogenTopic.name}
            </Link>
          ) : null}
          {bloodworkTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${bloodworkTopic.slug}`}
            >
              {bloodworkTopic.name}
            </Link>
          ) : null}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <div className="eyebrow">Start with systems</div>
          <h2 className="section-title">Review fertility questions through goals, markers, timing, and preservation logic</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {fertilityFrames.map((item) => (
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
              <h2 className="section-title">Fertility reading workspace</h2>
              <p className="max-w-3xl text-sm leading-7 text-slate-300">
                Fertility, endocrine, estrogen, and marker-review reading now lives in one public
                lane instead of being scattered across topic pages and broad research browse.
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
              <h3 className="mt-2 text-xl font-semibold text-white">Choose the next fertility-path reading</h3>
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
            <TimerReset className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Use this lane when the question is...</h2>
          </div>
          <div className="space-y-3 text-sm leading-7 text-slate-300">
            <p>Is this a preservation problem, a restoration problem, or a timeline misunderstanding?</p>
            <p>Are fertility goals actually in play, and if so what matters before reacting?</p>
            <p>Do the markers and symptom picture support the story being told?</p>
            <p>What is the next reading path before turning fertility planning into panic or overcorrection?</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/endocrine"
            >
              Open endocrine lane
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
            <Orbit className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Compounds tied to fertility questions</h2>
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
                    "Linked because this record repeatedly appears in fertility, endocrine recovery, or marker-context questions."}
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
            Fertility-support and endocrine-context editorial reading now has a direct public lane
            instead of being buried under general research browse.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <FileStack className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Guides</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Fertility-support notes and handbook material now sit inside a dedicated public flow.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <Mic2 className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Transcripts</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Fertility-preservation and endocrine-recovery transcript context now lives inside the
            same public surface.
          </div>
        </Card>
      </section>
    </div>
  );
}
