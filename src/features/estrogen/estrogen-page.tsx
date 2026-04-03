import {
  ArrowRight,
  BookOpenText,
  FileStack,
  Flame,
  Mic2,
  Orbit,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useVaultData } from "@/hooks/use-vault-data";
import type { Article, Document, Transcript } from "@/types/models";

type EstrogenReadingItem = {
  id: string;
  kind: "Article" | "Document" | "Transcript";
  title: string;
  summary: string;
  preview: string;
  sourceLabel: string;
  href: string;
};

const estrogenSystems = [
  {
    title: "Symptom overlap versus certainty",
    markers: "Water retention, mood, libido, sensitivity, timing, stress",
    answer:
      "Useful when users are turning every symptom cluster into an estradiol diagnosis without checking training stress, sleep, recovery timing, or broader endocrine context.",
  },
  {
    title: "Lab timing and trend review",
    markers: "Estradiol assay, trend lines, cycle phase, retest window",
    answer:
      "Keeps estrogen conversations tied to marker timing and repeated trend review instead of single-lab panic.",
  },
  {
    title: "Aromatization and context",
    markers: "hCG, androgens, body composition, dose pressure, overlap",
    answer:
      "Helps frame when estrogen issues belong to aromatization pressure, fertility support, general endocrine disruption, or unrelated symptom noise.",
  },
  {
    title: "Reaction versus restraint",
    markers: "Overcorrection, AI use, symptom chasing, confidence level",
    answer:
      "Useful when the real risk is not low awareness, but overreacting with blunt interventions before the system is actually understood.",
  },
];

function clipPreview(value: string, limit = 900) {
  const normalized = value.trim().replace(/\n{3,}/g, "\n\n");
  if (normalized.length <= limit) return normalized;
  return `${normalized.slice(0, limit).trimEnd()}...`;
}

function toReadingItem(record: Article | Document | Transcript, kind: EstrogenReadingItem["kind"]) {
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

export function EstrogenPage() {
  const data = useVaultData();
  const estrogenTopic = data.topics.find((item) => item.id === "topic-estrogen");
  const endocrineTopic = data.topics.find((item) => item.id === "topic-endocrine");
  const fertilityTopic = data.topics.find((item) => item.id === "topic-fertility");
  const bloodworkTopic = data.topics.find((item) => item.id === "topic-bloodwork");
  const sexualHealthTopic = data.topics.find((item) => item.id === "topic-sexual-health");
  const endocrineCategory = data.categories.find((item) => item.id === "cat-endocrine");

  const readingItems = useMemo<EstrogenReadingItem[]>(() => {
    const articles = data.articles
      .filter(
        (item) =>
          item.topicIds.includes("topic-estrogen") ||
          item.topicIds.includes("topic-endocrine") ||
          item.topicIds.includes("topic-sexual-health"),
      )
      .slice(0, 4)
      .map((item) => toReadingItem(item, "Article"));

    const documents = data.documents
      .filter(
        (item) =>
          item.topicIds.includes("topic-estrogen") ||
          item.topicIds.includes("topic-endocrine") ||
          item.topicIds.includes("topic-bloodwork"),
      )
      .slice(0, 3)
      .map((item) => toReadingItem(item, "Document"));

    const transcripts = data.transcripts
      .filter(
        (item) =>
          item.topicIds.includes("topic-estrogen") ||
          item.topicIds.includes("topic-endocrine") ||
          item.topicIds.includes("topic-sexual-health"),
      )
      .slice(0, 3)
      .map((item) => toReadingItem(item, "Transcript"));

    return [...articles, ...documents, ...transcripts];
  }, [data.articles, data.documents, data.transcripts]);

  const linkedPeptides = useMemo(
    () =>
      data.peptides.filter(
        (item) =>
          item.topicIds.includes("topic-estrogen") ||
          item.topicIds.includes("topic-endocrine") ||
          item.topicIds.includes("topic-sexual-health") ||
          item.topicIds.includes("topic-bloodwork"),
      ),
    [data.peptides],
  );

  const [selectedId, setSelectedId] = useState("");
  const activeItem = readingItems.find((item) => item.id === selectedId) ?? readingItems[0];

  return (
    <div className="space-y-8">
      <section className="panel space-y-6 p-6">
        <div className="eyebrow">Estrogen education</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">
              Estrogen management, symptoms, and restraint
            </h1>
            <p className="text-sm leading-7 text-slate-300">
              Use this lane when the question is estradiol, symptom overlap, aromatization pressure,
              lab timing, or how to avoid turning one bad day, one lab, or one symptom into a
              panicked estrogen-management decision.
            </p>
            <p className="text-sm leading-7 text-slate-400">
              The goal is to frame estrogen as part of a larger endocrine system, not a standalone
              villain that explains every problem by default.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/research">
              <Button variant="secondary">Open research</Button>
            </Link>
            <Link to="/endocrine">
              <Button variant="ghost">Open endocrine</Button>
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
          {estrogenTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${estrogenTopic.slug}`}
            >
              {estrogenTopic.name}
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
          {fertilityTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${fertilityTopic.slug}`}
            >
              {fertilityTopic.name}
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
          {sexualHealthTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${sexualHealthTopic.slug}`}
            >
              {sexualHealthTopic.name}
            </Link>
          ) : null}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <div className="eyebrow">Start with context</div>
          <h2 className="section-title">Review estrogen questions by timing, trend, and symptom overlap</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {estrogenSystems.map((item) => (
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
              <h2 className="section-title">Estrogen reading workspace</h2>
              <p className="max-w-3xl text-sm leading-7 text-slate-300">
                Estradiol and symptom-context reading now lives in one public lane instead of being
                scattered across endocrine pages, mixed research browse, and compound detail fragments.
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
            <p>Does this symptom picture actually support an estrogen issue, or is it generic endocrine or recovery noise?</p>
            <p>Was the lab timing good enough to justify a confident reaction?</p>
            <p>Is aromatization pressure the real mechanism here, or is the conversation collapsing multiple problems together?</p>
            <p>What is the next useful reading path before overcorrecting with AI-style symptom chasing?</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/topics/estrogen-management"
            >
              Open estrogen topic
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
            <h2 className="text-lg font-semibold">Compounds tied to estrogen-context questions</h2>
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
                  {peptide.quickFacts?.slice(0, 2).map((fact) => fact.value).join(" / ") ||
                    "Linked because this record repeatedly appears in estrogen, endocrine, or symptom-overlap discussions."}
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
            Estrogen-context editorial reading now has a direct public lane instead of staying buried in endocrine browse.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <FileStack className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Guides</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Endocrine handbook material that matters for estradiol and symptom review now sits inside the same focused flow.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <Mic2 className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Transcripts</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Creator transcript context around overcorrection, symptom overlap, and endocrine restraint now lives in the same public surface.
          </div>
        </Card>
      </section>
    </div>
  );
}
