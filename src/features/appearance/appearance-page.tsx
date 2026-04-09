import { ArrowRight, BookOpenText, FileStack, Mic2, Shield, SunMedium } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useVaultData } from "@/hooks/use-vault-data";
import { getTopicLinkedPeptides } from "@/lib/catalog";
import type { Article, Document, Transcript } from "@/types/models";

type AppearanceReadingItem = {
  id: string;
  kind: "Article" | "Document" | "Transcript";
  title: string;
  summary: string;
  preview: string;
  sourceLabel: string;
  href: string;
};

const appearanceSystems = [
  {
    title: "Skin quality versus repair context",
    markers: "Barrier quality, texture, irritation, repair carryover",
    answer:
      "Useful when users are mixing appearance goals with tissue-repair discussions and need to separate surface outcomes from broader recovery framing.",
  },
  {
    title: "Tanning and melanocortin risk",
    markers: "Pigmentation, nausea, flushing, sun exposure, caution",
    answer:
      "Keeps tanning and melanocortin discussion grounded in side effects, exposure context, and risk review instead of treating it like a purely cosmetic shortcut.",
  },
  {
    title: "Libido crossover versus aesthetics",
    markers: "PT-141 overlap, intent, side effects, context",
    answer:
      "Helps separate appearance-oriented browsing from compounds that sit partly in libido or neuroendocrine lanes rather than pure aesthetics.",
  },
  {
    title: "Mechanism over hype",
    markers: "Copper peptides, melanocortins, repair signals, confidence",
    answer:
      "Useful when users need mechanism-level framing so appearance compounds do not get oversold as universal looksmaxing fixes.",
  },
];

function clipPreview(value: string, limit = 900) {
  const normalized = value.trim().replace(/\n{3,}/g, "\n\n");
  if (normalized.length <= limit) return normalized;
  return `${normalized.slice(0, limit).trimEnd()}...`;
}

function toReadingItem(record: Article | Document | Transcript, kind: AppearanceReadingItem["kind"]) {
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

function isAppearanceSupportRow(slug: string, name: string) {
  const normalizedName = name.toLowerCase();
  return (
    slug.includes("blend") ||
    slug.includes("cu-glow") ||
    normalizedName.includes("blend") ||
    normalizedName.includes("serum") ||
    normalizedName.includes("cream") ||
    normalizedName.includes("balm")
  );
}

export function AppearancePage() {
  const data = useVaultData();
  const appearanceTopic = data.topics.find((item) => item.id === "topic-appearance");
  const sexualHealthTopic = data.topics.find((item) => item.id === "topic-sexual-health");
  const recoveryTopic = data.topics.find((item) => item.id === "topic-recovery");
  const appearanceCategory = data.categories.find((item) => item.id === "cat-cosmetic");

  const readingItems = useMemo<AppearanceReadingItem[]>(() => {
    const articles = data.articles
      .filter(
        (item) =>
          item.topicIds.includes("topic-appearance") ||
          item.categoryIds.includes("cat-cosmetic") ||
          item.topicIds.includes("topic-sexual-health"),
      )
      .map((item) => toReadingItem(item, "Article"));

    const documents = data.documents
      .filter(
        (item) =>
          item.topicIds.includes("topic-appearance") ||
          item.categoryIds.includes("cat-cosmetic") ||
          item.topicIds.includes("topic-recovery"),
      )
      .map((item) => toReadingItem(item, "Document"));

    const transcripts = data.transcripts
      .filter(
        (item) =>
          item.topicIds.includes("topic-appearance") ||
          item.topicIds.includes("topic-sexual-health") ||
          item.topicIds.includes("topic-recovery"),
      )
      .map((item) => toReadingItem(item, "Transcript"));

    const deduped = new Map<string, AppearanceReadingItem>();
    for (const item of [...articles, ...documents, ...transcripts]) {
      deduped.set(`${item.kind}:${item.id}`, item);
    }

    return [...deduped.values()].sort((left, right) => {
      if (left.kind !== right.kind) return left.kind.localeCompare(right.kind);
      return left.title.localeCompare(right.title);
    });
  }, [data.articles, data.documents, data.transcripts]);

  const appearanceLinkedPeptides = useMemo(() => {
    if (appearanceTopic) {
      return getTopicLinkedPeptides(data, appearanceTopic);
    }

    return data.peptides.filter(
      (item) =>
        item.topicIds.includes("topic-appearance") ||
        item.topicIds.includes("topic-sexual-health") ||
        item.topicIds.includes("topic-recovery") ||
        item.categoryIds.includes("cat-cosmetic"),
    );
  }, [appearanceTopic, data]);

  const coreAppearancePeptides = useMemo(() => {
    const coreIds = new Set(appearanceTopic?.relatedPeptideIds ?? []);
    return appearanceLinkedPeptides.filter((item) => coreIds.has(item.id));
  }, [appearanceLinkedPeptides, appearanceTopic]);

  const supportAppearancePeptides = useMemo(() => {
    const coreIds = new Set(coreAppearancePeptides.map((item) => item.id));
    return appearanceLinkedPeptides.filter(
      (item) => !coreIds.has(item.id) && isAppearanceSupportRow(item.slug, item.name),
    );
  }, [appearanceLinkedPeptides, coreAppearancePeptides]);

  const adjacentAppearancePeptides = useMemo(() => {
    const excludedIds = new Set([
      ...coreAppearancePeptides.map((item) => item.id),
      ...supportAppearancePeptides.map((item) => item.id),
    ]);
    return appearanceLinkedPeptides.filter((item) => !excludedIds.has(item.id));
  }, [appearanceLinkedPeptides, coreAppearancePeptides, supportAppearancePeptides]);

  const [selectedId, setSelectedId] = useState("");
  const activeItem = readingItems.find((item) => item.id === selectedId) ?? readingItems[0];

  return (
    <div className="space-y-8">
      <section className="panel space-y-6 p-6">
        <div className="eyebrow">Appearance education</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">
              Appearance, skin quality, tanning, and aesthetics context
            </h1>
            <p className="text-sm leading-7 text-slate-300">
              Use this lane when the question is skin quality, tanning, copper peptides,
              melanocortin crossover, repair-to-appearance carryover, or where GHK-Cu, Melanotan I,
              Melanotan II, and PT-141 actually fit.
            </p>
            <p className="text-sm leading-7 text-slate-400">
              The goal is to keep appearance discussion useful and honest instead of letting
              aesthetics drift into vague looksmaxing hype.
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
          <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-cyan-100">
            {appearanceLinkedPeptides.length} mapped entities
          </span>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300">
            {readingItems.length} linked reading entries
          </span>
          {appearanceCategory ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/categories/${appearanceCategory.slug}`}
            >
              {appearanceCategory.name}
            </Link>
          ) : null}
          {appearanceTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${appearanceTopic.slug}`}
            >
              {appearanceTopic.name}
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
          {recoveryTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${recoveryTopic.slug}`}
            >
              {recoveryTopic.name}
            </Link>
          ) : null}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <div className="eyebrow">Start with the context</div>
          <h2 className="section-title">Review appearance questions by mechanism, crossover, and caution</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {appearanceSystems.map((item) => (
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
              <h2 className="section-title">Appearance reading workspace</h2>
              <p className="max-w-3xl text-sm leading-7 text-slate-300">
                Appearance, tanning, and repair-to-aesthetics reading now lives in one public lane
                instead of stopping at a thin first slice across topic pages, recovery notes, and mixed research browse.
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
            <Shield className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Use this lane when the question is...</h2>
          </div>
          <div className="space-y-3 text-sm leading-7 text-slate-300">
            <p>Is this really an appearance question, or is it partly recovery or sexual-health crossover?</p>
            <p>Does the user need skin-quality context, tanning context, or melanocortin risk context?</p>
            <p>Is the mechanism and confidence level clear enough to keep the discussion honest?</p>
            <p>What is the next useful reading path before overselling aesthetics compounds?</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/topics/appearance-aesthetics"
            >
              Open appearance topic
            </Link>
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/categories/cosmetic-tanning"
            >
              Open appearance category
            </Link>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-2 text-white">
            <SunMedium className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Full mapped appearance lane</h2>
          </div>
          <div className="space-y-5">
            {[
              {
                title: "Core appearance compounds",
                description:
                  "The flagship appearance lane: tanning, melanocortin crossover, copper-peptide repair crossover, and the main compounds users actually start from.",
                items: coreAppearancePeptides,
              },
              {
                title: "Adjacent appearance compounds",
                description:
                  "Real appearance-adjacent compounds that belong in the lane without being treated like the main tanning or cosmetic anchors.",
                items: adjacentAppearancePeptides,
              },
              {
                title: "Support and topical rows",
                description:
                  "Support-product and blend rows that should stay visible, but clearly separated from the core compound lane so shelf clutter does not masquerade as core evidence.",
                items: supportAppearancePeptides,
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
                            "Linked because this record repeatedly appears in appearance, tanning, or repair-to-aesthetics discussions."}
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
            Appearance and aesthetics reading now has its own public lane instead of staying buried in mixed browse.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <FileStack className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Guides</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Repair and mechanism-oriented notes that matter for aesthetics now sit inside the same focused flow.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <Mic2 className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Transcripts</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Transcript context around appearance compounds and crossover tradeoffs now lives in the same public surface.
          </div>
        </Card>
      </section>
    </div>
  );
}
