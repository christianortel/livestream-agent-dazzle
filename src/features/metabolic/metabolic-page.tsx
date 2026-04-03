import { ArrowRight, BookOpenText, BrainCircuit, FileStack, Flame, Mic2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useVaultData } from "@/hooks/use-vault-data";
import type { Article, Document, Transcript } from "@/types/models";

type MetabolicReadingItem = {
  id: string;
  kind: "Article" | "Document" | "Transcript";
  title: string;
  summary: string;
  preview: string;
  sourceLabel: string;
  href: string;
};

const metabolicSystems = [
  {
    title: "Appetite and adherence",
    markers: "Food drive, satiety, routine friction, diet fatigue",
    answer:
      "Useful when the limiting factor is not theory, but whether the plan can actually be followed for long enough to matter.",
  },
  {
    title: "Glucose and insulin sensitivity",
    markers: "Fasting glucose, insulin, A1c, post-meal control",
    answer:
      "Helps separate appetite tools from true glucose-management questions and keeps insulin-sensitivity conversations grounded.",
  },
  {
    title: "Diet-phase bottlenecks",
    markers: "Output, recovery debt, consistency, training drag",
    answer:
      "Keeps users from treating every fat-loss plateau like a medication problem when the real bottleneck is fatigue or adherence.",
  },
  {
    title: "Thyroid and metabolic slowdown",
    markers: "TSH, free T3, free T4, lethargy, coldness, low output",
    answer:
      "Good for reviewing whether a stalled phase looks like simple diet friction or broader thyroid-context slowdown.",
  },
];

function clipPreview(value: string, limit = 900) {
  const normalized = value.trim().replace(/\n{3,}/g, "\n\n");
  if (normalized.length <= limit) return normalized;
  return `${normalized.slice(0, limit).trimEnd()}...`;
}

function toReadingItem(record: Article | Document | Transcript, kind: MetabolicReadingItem["kind"]) {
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

export function MetabolicPage() {
  const data = useVaultData();
  const insulinTopic = data.topics.find((item) => item.id === "topic-insulin");
  const metabolicTopic = data.topics.find((item) => item.id === "topic-metabolic");
  const dietPhaseTopic = data.topics.find((item) => item.id === "topic-diet-phase");
  const thyroidTopic = data.topics.find((item) => item.id === "topic-thyroid");
  const metabolicCategory = data.categories.find((item) => item.id === "cat-metabolic");
  const thyroidCategory = data.categories.find((item) => item.id === "cat-thyroid");

  const readingItems = useMemo<MetabolicReadingItem[]>(() => {
    const articles = data.articles
      .filter(
        (item) =>
          item.topicIds.includes("topic-insulin") ||
          item.topicIds.includes("topic-metabolic") ||
          item.topicIds.includes("topic-diet-phase") ||
          item.topicIds.includes("topic-thyroid"),
      )
      .slice(0, 4)
      .map((item) => toReadingItem(item, "Article"));

    const documents = data.documents
      .filter(
        (item) =>
          item.topicIds.includes("topic-insulin") ||
          item.topicIds.includes("topic-metabolic") ||
          item.topicIds.includes("topic-diet-phase") ||
          item.topicIds.includes("topic-thyroid"),
      )
      .slice(0, 3)
      .map((item) => toReadingItem(item, "Document"));

    const transcripts = data.transcripts
      .filter(
        (item) =>
          item.topicIds.includes("topic-insulin") ||
          item.topicIds.includes("topic-metabolic") ||
          item.topicIds.includes("topic-diet-phase") ||
          item.topicIds.includes("topic-thyroid"),
      )
      .slice(0, 3)
      .map((item) => toReadingItem(item, "Transcript"));

    return [...articles, ...documents, ...transcripts];
  }, [data.articles, data.documents, data.transcripts]);

  const linkedPeptides = useMemo(
    () =>
      data.peptides.filter(
        (item) =>
          item.topicIds.includes("topic-insulin") ||
          item.topicIds.includes("topic-metabolic") ||
          item.topicIds.includes("topic-diet-phase") ||
          item.topicIds.includes("topic-thyroid") ||
          item.categoryIds.includes("cat-metabolic") ||
          item.categoryIds.includes("cat-thyroid"),
      ),
    [data.peptides],
  );

  const [selectedId, setSelectedId] = useState("");
  const activeItem = readingItems.find((item) => item.id === selectedId) ?? readingItems[0];

  return (
    <div className="space-y-8">
      <section className="panel space-y-6 p-6">
        <div className="eyebrow">Metabolic education</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">
              Metabolic control, appetite, and diet phase
            </h1>
            <p className="text-sm leading-7 text-slate-300">
              Use this lane when the real question is appetite, insulin sensitivity, diet fatigue,
              thyroid slowdown, or whether a fat-loss phase is stalling because of behavior,
              recovery, or true metabolic friction.
            </p>
            <p className="text-sm leading-7 text-slate-400">
              The goal is to keep users grounded in the right system first, then move them into the
              most relevant compounds, reading, and follow-up research.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/research">
              <Button variant="secondary">Open research</Button>
            </Link>
            <Link to="/peptides">
              <Button variant="ghost">Browse compounds</Button>
            </Link>
            <Link to="/assistant">
              <Button variant="ghost">Ask assistant</Button>
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {metabolicCategory ? (
            <Link className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300" to={`/categories/${metabolicCategory.slug}`}>
              {metabolicCategory.name}
            </Link>
          ) : null}
          {thyroidCategory ? (
            <Link className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300" to={`/categories/${thyroidCategory.slug}`}>
              {thyroidCategory.name}
            </Link>
          ) : null}
          {insulinTopic ? (
            <Link className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300" to={`/topics/${insulinTopic.slug}`}>
              {insulinTopic.name}
            </Link>
          ) : null}
          {metabolicTopic ? (
            <Link className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300" to={`/topics/${metabolicTopic.slug}`}>
              {metabolicTopic.name}
            </Link>
          ) : null}
          {dietPhaseTopic ? (
            <Link className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300" to={`/topics/${dietPhaseTopic.slug}`}>
              {dietPhaseTopic.name}
            </Link>
          ) : null}
          {thyroidTopic ? (
            <Link className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300" to={`/topics/${thyroidTopic.slug}`}>
              {thyroidTopic.name}
            </Link>
          ) : null}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <div className="eyebrow">Start with the bottleneck</div>
          <h2 className="section-title">Review metabolic questions by system, not by hype</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {metabolicSystems.map((item) => (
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
              <h2 className="section-title">Metabolic reading workspace</h2>
              <p className="max-w-3xl text-sm leading-7 text-slate-300">
                Appetite, GLP-1, glucose-management, diet-phase, and thyroid-context reading now
                lives in one public lane instead of being buried across topics and generic research.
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
            <Flame className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Use this lane when the question is...</h2>
          </div>
          <div className="space-y-3 text-sm leading-7 text-slate-300">
            <p>Is appetite the real bottleneck, or is adherence still the deeper issue?</p>
            <p>Is this a glucose-management problem, a nutrient-partitioning problem, or just poor routine control?</p>
            <p>Does the stalled phase look like simple diet fatigue, or broader thyroid-context slowdown?</p>
            <p>Which compounds actually belong in the conversation, and which are just hype attached to a plateau?</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/research?view=guides"
            >
              Open metabolic guides
            </Link>
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/topics/insulin-sensitivity"
            >
              Open insulin topic
            </Link>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-2 text-white">
            <BrainCircuit className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Compounds and lanes tied to metabolic questions</h2>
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
                    "Linked because this record frequently shows up in appetite, insulin-sensitivity, or diet-phase discussions."}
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
            GLP-1 adherence, GDA/metformin context, and metabolic-stall framing are now gathered
            into one public lane instead of being left as separate article fragments.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <FileStack className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Guides</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Insulin-sensitivity and cutting-framework documents now have a cleaner public entry
            point than the generic documents index.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <Mic2 className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Transcripts</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Creator transcript context for adherence, bottlenecks, and fat-loss pharmacology now
            sits inside the same metabolic surface.
          </div>
        </Card>
      </section>
    </div>
  );
}
