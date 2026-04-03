import { ArrowRight, BookOpenText, FileStack, Leaf, Mic2, ShieldPlus } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useVaultData } from "@/hooks/use-vault-data";
import type { Article, Document, Transcript } from "@/types/models";

type LongevityReadingItem = {
  id: string;
  kind: "Article" | "Document" | "Transcript";
  title: string;
  summary: string;
  preview: string;
  sourceLabel: string;
  href: string;
};

const longevitySystems = [
  {
    title: "Foundational controls first",
    markers: "Sleep, stress, appetite, blood pressure, movement, recovery",
    answer:
      "Useful when users are drifting toward exotic add-ons before cleaning up the baseline variables that usually carry more leverage.",
  },
  {
    title: "Bioregulators and resilience",
    markers: "Thymic support, aging context, immune load, resilience framing",
    answer:
      "Keeps longevity discussion grounded in longer-horizon support instead of turning every bioregulator into a miracle claim.",
  },
  {
    title: "Metabolic stability over time",
    markers: "Body-composition stability, insulin sensitivity, energy regularity",
    answer:
      "Useful when the real longevity question is whether the metabolic floor is stable enough to support a longer-horizon plan.",
  },
  {
    title: "Healthspan versus novelty",
    markers: "Sleep regularity, recovery quality, inflammation load, patience",
    answer:
      "Helps separate durable healthspan work from short-term novelty chasing and keeps the lane credible.",
  },
];

function clipPreview(value: string, limit = 900) {
  const normalized = value.trim().replace(/\n{3,}/g, "\n\n");
  if (normalized.length <= limit) return normalized;
  return `${normalized.slice(0, limit).trimEnd()}...`;
}

function toReadingItem(record: Article | Document | Transcript, kind: LongevityReadingItem["kind"]) {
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

export function LongevityPage() {
  const data = useVaultData();
  const longevityTopic = data.topics.find((item) => item.id === "topic-longevity");
  const immuneTopic = data.topics.find((item) => item.id === "topic-immune-support");
  const sleepTopic = data.topics.find((item) => item.id === "topic-sleep-stress");
  const longevityCategory = data.categories.find((item) => item.id === "cat-immune");

  const readingItems = useMemo<LongevityReadingItem[]>(() => {
    const articles = data.articles
      .filter(
        (item) =>
          item.topicIds.includes("topic-longevity") ||
          item.topicIds.includes("topic-immune-support") ||
          item.categoryIds.includes("cat-immune"),
      )
      .slice(0, 3)
      .map((item) => toReadingItem(item, "Article"));

    const documents = data.documents
      .filter(
        (item) =>
          item.topicIds.includes("topic-longevity") ||
          item.topicIds.includes("topic-immune-support") ||
          item.categoryIds.includes("cat-immune"),
      )
      .slice(0, 3)
      .map((item) => toReadingItem(item, "Document"));

    const transcripts = data.transcripts
      .filter(
        (item) =>
          item.topicIds.includes("topic-longevity") ||
          item.topicIds.includes("topic-immune-support"),
      )
      .slice(0, 2)
      .map((item) => toReadingItem(item, "Transcript"));

    return [...articles, ...documents, ...transcripts];
  }, [data.articles, data.documents, data.transcripts]);

  const linkedPeptides = useMemo(
    () =>
      data.peptides.filter(
        (item) =>
          item.topicIds.includes("topic-longevity") ||
          item.topicIds.includes("topic-immune-support") ||
          item.topicIds.includes("topic-sleep-stress") ||
          item.categoryIds.includes("cat-immune"),
      ),
    [data.peptides],
  );

  const [selectedId, setSelectedId] = useState("");
  const activeItem = readingItems.find((item) => item.id === selectedId) ?? readingItems[0];

  return (
    <div className="space-y-8">
      <section className="panel space-y-6 p-6">
        <div className="eyebrow">Longevity education</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">
              Longevity, bioregulators, and resilience
            </h1>
            <p className="text-sm leading-7 text-slate-300">
              Use this lane when the question is healthspan, bioregulators, resilience, immune-aging
              context, sleep regularity, or whether a longer-horizon plan is actually built on
              strong foundations.
            </p>
            <p className="text-sm leading-7 text-slate-400">
              The goal is to keep longevity grounded in boring variables first and use bioregulator
              discussion as context, not fantasy.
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
          {longevityCategory ? (
            <Link className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300" to={`/categories/${longevityCategory.slug}`}>
              {longevityCategory.name}
            </Link>
          ) : null}
          {longevityTopic ? (
            <Link className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300" to={`/topics/${longevityTopic.slug}`}>
              {longevityTopic.name}
            </Link>
          ) : null}
          {immuneTopic ? (
            <Link className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300" to={`/topics/${immuneTopic.slug}`}>
              {immuneTopic.name}
            </Link>
          ) : null}
          {sleepTopic ? (
            <Link className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300" to={`/topics/${sleepTopic.slug}`}>
              {sleepTopic.name}
            </Link>
          ) : null}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <div className="eyebrow">Start with the foundation</div>
          <h2 className="section-title">Review longevity by leverage, not novelty</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {longevitySystems.map((item) => (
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
              <h2 className="section-title">Longevity reading workspace</h2>
              <p className="max-w-3xl text-sm leading-7 text-slate-300">
                Long-horizon resilience notes, bioregulator context, and longevity reading now live
                in one public lane instead of being spread across immune, sleep, and metabolic
                fragments.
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
            <Leaf className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Use this lane when the question is...</h2>
          </div>
          <div className="space-y-3 text-sm leading-7 text-slate-300">
            <p>Is this actually helping longer-horizon stability, or just adding novelty?</p>
            <p>Are the boring variables strong enough to justify deeper longevity work?</p>
            <p>Does this belong in resilience and immune-aging context, or is it really a metabolic question instead?</p>
            <p>What is the next useful reading path before overselling bioregulators?</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/topics/longevity"
            >
              Open longevity topic
            </Link>
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/research?view=guides"
            >
              Open longevity guides
            </Link>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-2 text-white">
            <ShieldPlus className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Compounds tied to longevity questions</h2>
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
                    "Linked because this record repeatedly appears in longevity, resilience, or bioregulator discussions."}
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
            Long-horizon resilience and baseline-control reading now has its own public surface
            instead of being left inside mixed topic browse.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <FileStack className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Guides</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Longevity notes and related guide material now sit inside a dedicated longevity flow.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <Mic2 className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Transcripts</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Long-view resilience transcript context now lives inside the same public surface.
          </div>
        </Card>
      </section>
    </div>
  );
}
