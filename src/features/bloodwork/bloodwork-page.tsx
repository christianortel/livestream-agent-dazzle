import { Activity, ArrowRight, BookOpenText, FileStack, FlaskConical, Mic2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useVaultData } from "@/hooks/use-vault-data";
import type { Article, Document, Transcript } from "@/types/models";

type BloodworkReadingItem = {
  id: string;
  kind: "Article" | "Document" | "Transcript";
  title: string;
  summary: string;
  preview: string;
  sourceLabel: string;
  href: string;
};

const markerSystems = [
  {
    title: "Hematology and viscosity",
    markers: "CBC, hematocrit, hemoglobin, RBC",
    answer:
      "Useful when users are trying to separate true trend pressure from one-off noise caused by hydration, timing, or training load.",
  },
  {
    title: "Liver, recovery, and stress load",
    markers: "AST, ALT, training context, alcohol/oral overlap",
    answer:
      "Keeps liver interpretation grounded in broader recovery context instead of treating every enzyme bump as the same problem.",
  },
  {
    title: "Endocrine and fertility",
    markers: "Estradiol, prolactin, LH, FSH, testosterone context",
    answer:
      "Helps frame libido, suppression, fertility, and symptom questions as a system review instead of one-marker panic.",
  },
  {
    title: "Metabolic and cardiovascular",
    markers: "Fasting glucose, insulin, A1c, HDL, LDL, triglycerides",
    answer:
      "Useful for diet-phase, body-composition, insulin-sensitivity, and longer-view cardiovascular downside review.",
  },
];

function clipPreview(value: string, limit = 900) {
  const normalized = value.trim().replace(/\n{3,}/g, "\n\n");
  if (normalized.length <= limit) return normalized;
  return `${normalized.slice(0, limit).trimEnd()}...`;
}

function toReadingItem(record: Article | Document | Transcript, kind: BloodworkReadingItem["kind"]) {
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

export function BloodworkPage() {
  const data = useVaultData();
  const bloodworkTopic = data.topics.find((item) => item.id === "topic-bloodwork");
  const endocrineTopic = data.topics.find((item) => item.id === "topic-endocrine");
  const bloodworkCategory = data.categories.find((item) => item.id === "cat-bloodwork");

  const readingItems = useMemo<BloodworkReadingItem[]>(() => {
    const bloodworkArticles = data.articles
      .filter(
        (item) =>
          item.topicIds.includes("topic-bloodwork") || item.categoryIds.includes("cat-bloodwork"),
      )
      .slice(0, 3)
      .map((item) => toReadingItem(item, "Article"));

    const bloodworkDocuments = data.documents
      .filter(
        (item) =>
          item.topicIds.includes("topic-bloodwork") || item.categoryIds.includes("cat-bloodwork"),
      )
      .slice(0, 2)
      .map((item) => toReadingItem(item, "Document"));

    const bloodworkTranscripts = data.transcripts
      .filter((item) => item.topicIds.includes("topic-bloodwork") || item.topicIds.includes("topic-endocrine"))
      .slice(0, 2)
      .map((item) => toReadingItem(item, "Transcript"));

    return [...bloodworkArticles, ...bloodworkDocuments, ...bloodworkTranscripts];
  }, [data.articles, data.documents, data.transcripts]);

  const linkedPeptides = useMemo(
    () =>
      data.peptides.filter(
        (item) =>
          item.topicIds.includes("topic-bloodwork") ||
          item.topicIds.includes("topic-endocrine") ||
          item.categoryIds.includes("cat-bloodwork"),
      ),
    [data.peptides],
  );

  const [selectedId, setSelectedId] = useState("");
  const activeItem = readingItems.find((item) => item.id === selectedId) ?? readingItems[0];

  return (
    <div className="space-y-8">
      <section className="panel space-y-6 p-6">
        <div className="eyebrow">Bloodwork education</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <h1 className="text-3xl font-semibold text-white sm:text-4xl">
              Bloodwork, labs, and marker review
            </h1>
            <p className="text-sm leading-7 text-slate-300">
              Use this lane when the question is not just dose math, but how to read CBC, CMP,
              endocrine, lipid, and metabolic markers without flattening every lab into a single
              panic signal.
            </p>
            <p className="text-sm leading-7 text-slate-400">
              The goal is to move from isolated numbers toward trend review, timing, symptom
              context, and the right next reading.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/calculator">
              <Button variant="secondary">Open calculator</Button>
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
          {bloodworkCategory ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/categories/${bloodworkCategory.slug}`}
            >
              {bloodworkCategory.name}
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
          {endocrineTopic ? (
            <Link
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300"
              to={`/topics/${endocrineTopic.slug}`}
            >
              {endocrineTopic.name}
            </Link>
          ) : null}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <div className="eyebrow">Start with systems</div>
          <h2 className="section-title">Review marker groups, not random isolated numbers</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {markerSystems.map((item) => (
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
              <h2 className="section-title">Bloodwork reading workspace</h2>
              <p className="max-w-3xl text-sm leading-7 text-slate-300">
                Start with the existing bloodwork notes, guides, and transcripts already linked in
                the vault instead of bouncing across multiple indexes first.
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
            <p>Why did hematocrit move, and is it trend pressure or just one noisy snapshot?</p>
            <p>Is this a liver-stress issue, a recovery issue, or a timing/context issue?</p>
            <p>Do estradiol, prolactin, fertility, and symptom questions actually line up with the labs?</p>
            <p>Are lipids, glucose, insulin, or thyroid markers part of the real bottleneck?</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/calculator#bloodwork-checkpoints"
            >
              Open checkpoint list
            </Link>
            <Link
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200 transition hover:bg-white/[0.06]"
              to="/research?view=studies"
            >
              Open studies lane
            </Link>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center gap-2 text-white">
            <FlaskConical className="h-4 w-4 text-cyan-300" />
            <h2 className="text-lg font-semibold">Compounds and lanes tied to bloodwork questions</h2>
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
                    "Linked because this record frequently sits inside endocrine, fertility, or marker-review questions."}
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
            Bloodwork framing, endocrine troubleshooting, and fertility-context education now have a
            dedicated public reading lane instead of being buried under general research.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <FileStack className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Guides</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Longer-form notes and handbook material can now be opened from a bloodwork-first
            surface instead of only through the documents index.
          </div>
        </Card>
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-white">
            <Mic2 className="h-4 w-4 text-cyan-300" />
            <h3 className="text-lg font-semibold">Transcripts</h3>
          </div>
          <div className="text-sm leading-7 text-slate-300">
            Creator transcript context for timing, false alarms, and overcorrection is now part of
            the same public bloodwork surface.
          </div>
        </Card>
      </section>
    </div>
  );
}
