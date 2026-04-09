import { ArrowRight, BookOpenText, FileStack, HeartHandshake, Mic2, ShieldAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useVaultData } from "@/hooks/use-vault-data";
import { getTopicLinkedPeptides } from "@/lib/catalog";
import type { Article, Document, Transcript } from "@/types/models";

type SexualHealthReadingItem = {
  id: string;
  kind: "Article" | "Document" | "Transcript";
  title: string;
  summary: string;
  preview: string;
  sourceLabel: string;
  href: string;
};

const sexualHealthSystems = [
  {
    title: "Libido versus endocrine state",
    markers: "Estradiol, prolactin, suppression, sleep, stress, timing",
    answer:
      "Useful when users are treating libido as a single-compound problem instead of checking whether endocrine state, recovery quality, or stress load is the real bottleneck.",
  },
  {
    title: "Fertility planning and timeline",
    markers: "Goals, timeframe, hCG, hMG, SERM framing, labs",
    answer:
      "Keeps fertility and sexual-health questions grounded in planning and realistic timelines instead of panic-driven protocol hopping.",
  },
  {
    title: "Acute effect versus system repair",
    markers: "PT-141, Oxytocin, symptomatic lift, baseline repair",
    answer:
      "Helps separate compounds used for shorter-term effect from the deeper endocrine or fertility work that actually changes the system over time.",
  },
  {
    title: "Risk, side effects, and honesty",
    markers: "Nausea, BP changes, expectations, overlap, caution",
    answer:
      "Useful when the discussion needs to stay educational and honest instead of turning libido compounds into simplified performance promises.",
  },
];

function clipPreview(value: string, limit = 900) {
  const normalized = value.trim().replace(/\n{3,}/g, "\n\n");
  if (normalized.length <= limit) return normalized;
  return `${normalized.slice(0, limit).trimEnd()}...`;
}

function toReadingItem(record: Article | Document | Transcript, kind: SexualHealthReadingItem["kind"]) {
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

function isAcuteSexualHealthRow(topicIds: string[], slug: string) {
  return (
    topicIds.includes("topic-sexual-health") &&
    (slug.includes("tadalafil") ||
      slug.includes("dapoxetine") ||
      slug.includes("melanotan") ||
      slug.includes("riociguat") ||
      slug.includes("fasudil") ||
      slug.includes("kisspeptin") ||
      slug.includes("oxytocin"))
  );
}

export function SexualHealthPage() {
  const data = useVaultData();
  const sexualHealthTopic = data.topics.find((item) => item.id === "topic-sexual-health");
  const endocrineTopic = data.topics.find((item) => item.id === "topic-endocrine");
  const fertilityTopic = data.topics.find((item) => item.id === "topic-fertility");
  const estrogenTopic = data.topics.find((item) => item.id === "topic-estrogen");

  const readingItems = useMemo<SexualHealthReadingItem[]>(() => {
    const articles = data.articles
      .filter(
        (item) =>
          item.topicIds.includes("topic-sexual-health") ||
          item.topicIds.includes("topic-fertility") ||
          item.topicIds.includes("topic-estrogen"),
      )
      .map((item) => toReadingItem(item, "Article"));

    const documents = data.documents
      .filter(
        (item) =>
          item.topicIds.includes("topic-sexual-health") ||
          item.topicIds.includes("topic-endocrine") ||
          item.topicIds.includes("topic-fertility"),
      )
      .map((item) => toReadingItem(item, "Document"));

    const transcripts = data.transcripts
      .filter(
        (item) =>
          item.topicIds.includes("topic-sexual-health") ||
          item.topicIds.includes("topic-fertility") ||
          item.topicIds.includes("topic-endocrine"),
      )
      .map((item) => toReadingItem(item, "Transcript"));

    const deduped = new Map<string, SexualHealthReadingItem>();
    for (const item of [...articles, ...documents, ...transcripts]) {
      deduped.set(`${item.kind}:${item.id}`, item);
    }

    return [...deduped.values()].sort((left, right) => {
      if (left.kind !== right.kind) return left.kind.localeCompare(right.kind);
      return left.title.localeCompare(right.title);
    });
  }, [data.articles, data.documents, data.transcripts]);

  const linkedPeptides = useMemo(() => {
    const linkedIds = new Set<string>();

    for (const topic of [sexualHealthTopic, fertilityTopic, endocrineTopic, estrogenTopic]) {
      if (!topic) continue;
      for (const peptide of getTopicLinkedPeptides(data, topic)) {
        linkedIds.add(peptide.id);
      }
    }

    if (!linkedIds.size) {
      return data.peptides.filter(
        (item) =>
          item.topicIds.includes("topic-sexual-health") ||
          item.topicIds.includes("topic-fertility") ||
          item.topicIds.includes("topic-endocrine") ||
          item.topicIds.includes("topic-estrogen"),
      );
    }

    return data.peptides.filter((item) => linkedIds.has(item.id));
  }, [data, endocrineTopic, estrogenTopic, fertilityTopic, sexualHealthTopic]);

  const coreSexualHealthPeptides = useMemo(() => {
    const coreIds = new Set(sexualHealthTopic?.relatedPeptideIds ?? []);
    return linkedPeptides.filter((item) => coreIds.has(item.id));
  }, [linkedPeptides, sexualHealthTopic]);

  const acuteSexualHealthPeptides = useMemo(() => {
    const coreIds = new Set(coreSexualHealthPeptides.map((item) => item.id));
    return linkedPeptides.filter(
      (item) => !coreIds.has(item.id) && isAcuteSexualHealthRow(item.topicIds, item.slug),
    );
  }, [coreSexualHealthPeptides, linkedPeptides]);

  const endocrineCrossoverPeptides = useMemo(() => {
    const excludedIds = new Set([
      ...coreSexualHealthPeptides.map((item) => item.id),
      ...acuteSexualHealthPeptides.map((item) => item.id),
    ]);
    return linkedPeptides.filter((item) => !excludedIds.has(item.id));
  }, [acuteSexualHealthPeptides, coreSexualHealthPeptides, linkedPeptides]);

  const [selectedId, setSelectedId] = useState("");
  const activeItem = readingItems.find((item) => item.id === selectedId) ?? readingItems[0];

  return (
    <div className="space-y-8">
      <section className="panel space-y-6 p-6">
        <div className="eyebrow">Sexual-health education</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">
              Sexual health, libido, fertility, and neuroendocrine context
            </h1>
            <p className="text-sm leading-7 text-slate-300">
              Use this lane when the question is libido, PT-141, Oxytocin, endocrine overlap,
              fertility planning, estrogen context, or how sexual-health compounds fit into a more
              complete endocrine picture.
            </p>
            <p className="text-sm leading-7 text-slate-400">
              The goal is to keep this lane educational and system-based instead of letting it
              collapse into oversimplified performance promises.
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
          <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-cyan-100">
            {linkedPeptides.length} mapped entities
          </span>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300">
            {readingItems.length} linked reading entries
          </span>
          {sexualHealthTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${sexualHealthTopic.slug}`}
            >
              {sexualHealthTopic.name}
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
          {estrogenTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${estrogenTopic.slug}`}
            >
              {estrogenTopic.name}
            </Link>
          ) : null}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <div className="eyebrow">Start with the system</div>
          <h2 className="section-title">Review sexual-health questions by endocrine context and intent</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {sexualHealthSystems.map((item) => (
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
              <h2 className="section-title">Sexual-health reading workspace</h2>
              <p className="max-w-3xl text-sm leading-7 text-slate-300">
                Libido, fertility, and neuroendocrine reading now lives in one public lane instead of
                stopping at a thin first slice across endocrine pages, scattered topic browse, and mixed research lists.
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
            <ShieldAlert className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Use this lane when the question is...</h2>
          </div>
          <div className="space-y-3 text-sm leading-7 text-slate-300">
            <p>Is this really a libido issue, or is endocrine suppression, stress, or estrogen overlap driving it?</p>
            <p>Does the user need short-term symptomatic effect, fertility planning, or deeper endocrine cleanup?</p>
            <p>Are the side effects and confidence level clear enough to keep the discussion honest?</p>
            <p>What is the next useful reading path before stacking more compounds blindly?</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/topics/sexual-health-libido"
            >
              Open sexual-health topic
            </Link>
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/endocrine"
            >
              Open endocrine lane
            </Link>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-2 text-white">
            <HeartHandshake className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Full mapped sexual-health lane</h2>
          </div>
          <div className="space-y-5">
            {[
              {
                title: "Core sexual-health compounds",
                description:
                  "The main educational lane for libido, fertility, melanocortin crossover, and neuroendocrine questions users actually start from.",
                items: coreSexualHealthPeptides,
              },
              {
                title: "Acute effect and timing rows",
                description:
                  "Short-window or acute-effect compounds that belong in the lane, but should stay clearly separated from deeper endocrine repair or fertility planning.",
                items: acuteSexualHealthPeptides,
              },
              {
                title: "Endocrine and fertility crossover rows",
                description:
                  "Broader endocrine and fertility compounds that matter when the real question is system cleanup, preservation, or reproductive planning rather than a narrow short-term effect.",
                items: endocrineCrossoverPeptides,
              },
            ]
              .filter((section) => section.items.length > 0)
              .map((section) => (
                <div className="space-y-3" key={section.title}>
                  <div>
                    <div className="text-sm font-semibold text-white">{section.title}</div>
                    <div className="mt-1 text-sm leading-6 text-slate-400">{section.description}</div>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    {section.items.map((peptide) => (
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
                            "Linked because this record repeatedly appears in libido, fertility, or neuroendocrine discussions."}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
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
            Sexual-health and libido reading now has a dedicated public lane instead of staying buried in endocrine browse.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <FileStack className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Guides</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Fertility and endocrine guide material that matters for this lane now sits inside the same focused flow.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <Mic2 className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Transcripts</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Creator transcript context around libido, fertility, and endocrine overlap now lives in the same public surface.
          </div>
        </Card>
      </section>
    </div>
  );
}
