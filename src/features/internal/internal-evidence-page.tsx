import { Link } from "react-router-dom";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useVaultData } from "@/hooks/use-vault-data";
import { getEvidenceAuditReport } from "@/lib/catalog";
import type {
  CompoundEvidenceAudit,
  CreatorEvidenceAudit,
  EvidenceAuditStatus,
  TopicEvidenceAudit,
} from "@/types/models";

function getStatusBadgeVariant(status: EvidenceAuditStatus) {
  if (status === "complete") return "success" as const;
  if (status === "partial") return "warning" as const;
  return "muted" as const;
}

function formatPercent(value: number) {
  return `${Math.round(value * 100)}%`;
}

function QueueSection({
  title,
  description,
  items,
  renderMeta,
  hrefPrefix,
}: {
  title: string;
  description: string;
  items: CompoundEvidenceAudit[];
  renderMeta: (item: CompoundEvidenceAudit) => string;
  hrefPrefix: string;
}) {
  return (
    <Card className="space-y-4 p-5">
      <div>
        <div className="eyebrow">{title}</div>
        <p className="mt-2 text-sm leading-7 text-slate-300">{description}</p>
      </div>
      <div className="space-y-3">
        {items.slice(0, 8).map((item) => (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={item.peptideId}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="eyebrow">{formatPercent(item.score)} complete</div>
                <h3 className="text-lg font-semibold text-white">{item.name}</h3>
              </div>
              <Badge variant={getStatusBadgeVariant(item.status)}>{item.status}</Badge>
            </div>
            <div className="mt-3 text-sm text-slate-400">{renderMeta(item)}</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {item.missing.slice(0, 4).map((missing) => (
                <Badge key={`${item.peptideId}-${missing}`} variant="muted">
                  {missing}
                </Badge>
              ))}
            </div>
            <Link className="mt-3 inline-flex text-sm font-medium text-cyan-300" to={`${hrefPrefix}/${item.slug}`}>
              Open {item.name.toLowerCase()}
            </Link>
          </div>
        ))}
      </div>
    </Card>
  );
}

function CompoundTable({ items }: { items: CompoundEvidenceAudit[] }) {
  const getVendorContextLabel = (mode: CompoundEvidenceAudit["vendorContextMode"]) => {
    if (mode === "direct-product") return "Direct product";
    if (mode === "inherited-context") return "Inherited context";
    if (mode === "not-applicable") return "Not applicable";
    return "Missing";
  };

  return (
    <Card className="space-y-4 p-5">
      <div>
        <div className="eyebrow">Compound audit</div>
        <h2 className="text-2xl font-semibold text-white">Lowest-completion compounds first</h2>
      </div>
      <div className="space-y-3">
        {items.slice(0, 14).map((item) => (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={item.peptideId}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="eyebrow">{item.featured ? "Featured compound" : "Catalog compound"}</div>
                <h3 className="text-lg font-semibold text-white">{item.name}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={getStatusBadgeVariant(item.status)}>{item.status}</Badge>
                <div className="text-sm text-slate-400">{formatPercent(item.score)}</div>
              </div>
            </div>
            <div className="mt-4 grid gap-3 text-sm text-slate-400 sm:grid-cols-2 xl:grid-cols-4">
              <div>PubMed: <span className="text-white">{item.pubmedCount}</span></div>
              <div>Articles: <span className="text-white">{item.articleCount}</span></div>
              <div>Transcripts: <span className="text-white">{item.transcriptCount}</span></div>
              <div>Creator sources: <span className="text-white">{item.creatorSourceCount}</span></div>
              <div>Documents: <span className="text-white">{item.documentCount}</span></div>
              <div>Total readings: <span className="text-white">{item.totalReadingCount}</span></div>
              <div>Vendor context: <span className="text-white">{getVendorContextLabel(item.vendorContextMode)}</span></div>
              <div>Guide / dose: <span className="text-white">{item.hasGuide ? "Guide" : "No guide"} / {item.hasDoseGuides ? "Dose" : "No dose"}</span></div>
              <div>PK / use case: <span className="text-white">{item.hasPharmacokinetics ? "PK" : "No PK"} / {item.hasUseCaseDepth ? "Use case" : "Thin use case"}</span></div>
              <div>Risk / storage: <span className="text-white">{item.hasRiskCoverage ? "Risk" : "No risk"} / {item.hasStorageReconstitution ? "Storage" : "Thin storage"}</span></div>
              <div>Confidence framing: <span className="text-white">{item.hasEvidenceConfidenceLanguage ? "Present" : "Missing"}</span></div>
              <div>Systems: <span className="text-white">{[
                item.hasBloodworkRelevance ? "Bloodwork" : null,
                item.hasEndocrineRelevance ? "Endocrine" : null,
                item.hasFertilityRelevance ? "Fertility" : null,
                item.hasTrainingRelevance ? "Training" : null,
                item.hasRecoveryRelevance ? "Recovery" : null,
                item.hasCognitionRelevance ? "Cognition" : null,
              ].filter(Boolean).join(", ") || "Unmapped"}</span></div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {item.missing.slice(0, 6).map((missing) => (
                <Badge key={`${item.peptideId}-${missing}`} variant="muted">
                  {missing}
                </Badge>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function TopicTable({ items }: { items: TopicEvidenceAudit[] }) {
  return (
    <Card className="space-y-4 p-5">
      <div>
        <div className="eyebrow">Topic audit</div>
        <h2 className="text-2xl font-semibold text-white">Topics that still need evidence depth</h2>
      </div>
      <div className="space-y-3">
        {items.slice(0, 12).map((item) => (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={item.topicId}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="eyebrow">{item.featured ? "Featured topic" : "Topic"}</div>
                <h3 className="text-lg font-semibold text-white">{item.name}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={getStatusBadgeVariant(item.status)}>{item.status}</Badge>
                <div className="text-sm text-slate-400">{formatPercent(item.score)}</div>
              </div>
            </div>
            <div className="mt-4 grid gap-3 text-sm text-slate-400 sm:grid-cols-2 xl:grid-cols-4">
              <div>PubMed: <span className="text-white">{item.pubmedCount}</span></div>
              <div>Articles: <span className="text-white">{item.articleCount}</span></div>
              <div>Transcripts: <span className="text-white">{item.transcriptCount}</span></div>
              <div>Creator sources: <span className="text-white">{item.creatorSourceCount}</span></div>
              <div>Documents: <span className="text-white">{item.documentCount}</span></div>
              <div>Total readings: <span className="text-white">{item.totalReadingCount}</span></div>
              <div>Compounds linked: <span className="text-white">{item.relatedCompoundCount}</span></div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {item.missing.slice(0, 5).map((missing) => (
                <Badge key={`${item.topicId}-${missing}`} variant="muted">
                  {missing}
                </Badge>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function CreatorTable({ items }: { items: CreatorEvidenceAudit[] }) {
  return (
    <Card className="space-y-4 p-5">
      <div>
        <div className="eyebrow">Creator audit</div>
        <h2 className="text-2xl font-semibold text-white">Creator lanes that still need depth</h2>
      </div>
      <div className="space-y-3">
        {items.slice(0, 12).map((item) => (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={item.sourceId}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="eyebrow">Creator source</div>
                <h3 className="text-lg font-semibold text-white">{item.name}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={getStatusBadgeVariant(item.status)}>{item.status}</Badge>
                <div className="text-sm text-slate-400">{formatPercent(item.score)}</div>
              </div>
            </div>
            <div className="mt-4 grid gap-3 text-sm text-slate-400 sm:grid-cols-2 xl:grid-cols-4">
              <div>Articles: <span className="text-white">{item.articleCount}</span></div>
              <div>Documents: <span className="text-white">{item.documentCount}</span></div>
              <div>Transcripts: <span className="text-white">{item.transcriptCount}</span></div>
              <div>Total readings: <span className="text-white">{item.totalReadingCount}</span></div>
              <div>Compounds linked: <span className="text-white">{item.linkedCompoundCount}</span></div>
              <div>Topics linked: <span className="text-white">{item.linkedTopicCount}</span></div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {item.missing.slice(0, 5).map((missing) => (
                <Badge key={`${item.sourceId}-${missing}`} variant="muted">
                  {missing}
                </Badge>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function InternalEvidencePage() {
  const data = useVaultData();
  const report = getEvidenceAuditReport({
    ...data,
    peptides: data.allPeptides,
  });

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: "Internal", href: "/internal" }, { label: "Evidence audit" }]} />

      <section className="panel space-y-5 p-6">
        <div className="eyebrow">Evidence operating system</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <h1 className="text-4xl font-semibold text-white">Compound, topic, and creator evidence audit</h1>
            <p className="text-sm leading-7 text-slate-300">
              This internal view turns evidence depth into a real operating system: every compound,
              topic, and creator lane is scored against PubMed, article, transcript, creator,
              reading-depth, pharmacokinetic, risk, storage, confidence-framing, and system-relevance
              minimums so the next content pass can be driven by gaps instead of guesswork. The
              reduced compound queue now excludes vendor-shelf-only support and shelf clutter so
              urgency stays focused on real public entities.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/internal">
              <Button variant="ghost">Back to internal hub</Button>
            </Link>
            <Link to="/research">
              <Button variant="secondary">Open research</Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Compounds scoped out</div>
          <div className="text-2xl font-semibold text-white">{report.summary.compoundsScopedOut}</div>
          <div className="text-sm text-slate-400">Vendor-shelf-only rows excluded from the reduced compound queue</div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Compounds complete</div>
          <div className="text-2xl font-semibold text-white">{report.summary.compoundsComplete}</div>
          <div className="text-sm text-slate-400">Compounds already clearing the current evidence minimums</div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Compounds partial</div>
          <div className="text-2xl font-semibold text-white">{report.summary.compoundsPartial}</div>
          <div className="text-sm text-slate-400">Compounds that are serviceable but still below full evidence standard</div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Compounds thin</div>
          <div className="text-2xl font-semibold text-white">{report.summary.compoundsThin}</div>
          <div className="text-sm text-slate-400">Compounds that still need substantial evidence work</div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Topics below standard</div>
          <div className="text-2xl font-semibold text-white">{report.queues.topicsBelowStandard.length}</div>
          <div className="text-sm text-slate-400">Topic lanes still missing enough reading, creator depth, or compound links</div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Creators below standard</div>
          <div className="text-2xl font-semibold text-white">{report.queues.creatorsBelowStandard.length}</div>
          <div className="text-sm text-slate-400">Creator lanes that still need more imported depth or better linking</div>
        </Card>
        <Card className="space-y-2 p-4">
          <div className="eyebrow">Missing PubMed</div>
          <div className="text-2xl font-semibold text-white">{report.queues.compoundsMissingPubmed.length}</div>
          <div className="text-sm text-slate-400">Compounds still missing enough direct PubMed backbone coverage</div>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <QueueSection
          description="Highest-priority compounds that still need direct PubMed-backed reading to clear the current evidence standard."
          hrefPrefix="/peptides"
          items={report.queues.compoundsMissingPubmed}
          renderMeta={(item) => `PubMed ${item.pubmedCount} | Articles ${item.articleCount} | Total readings ${item.totalReadingCount}`}
          title="PubMed gap queue"
        />
        <QueueSection
          description="Compounds with no meaningful creator-backed breadth yet, even if other reading exists."
          hrefPrefix="/peptides"
          items={report.queues.compoundsMissingCreatorCoverage}
          renderMeta={(item) => `Creator sources ${item.creatorSourceCount} | Transcripts ${item.transcriptCount} | Articles ${item.articleCount}`}
          title="Creator gap queue"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <QueueSection
          description="Compounds still missing enough practical article/review support to feel complete."
          hrefPrefix="/peptides"
          items={report.queues.compoundsMissingArticles}
          renderMeta={(item) => `Articles ${item.articleCount} | Documents ${item.documentCount} | Total readings ${item.totalReadingCount}`}
          title="Article gap queue"
        />
        <QueueSection
          description="Compounds still missing transcript-backed explanation or creator discussion."
          hrefPrefix="/peptides"
          items={report.queues.compoundsMissingTranscripts}
          renderMeta={(item) => `Transcripts ${item.transcriptCount} | Creator sources ${item.creatorSourceCount} | Total readings ${item.totalReadingCount}`}
          title="Transcript gap queue"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <QueueSection
          description="Compounds still missing PK, use-case, risk, storage/reconstitution, confidence-framing, or other structural depth needed for a truly complete record."
          hrefPrefix="/peptides"
          items={report.queues.compoundsMissingStructuralDepth}
          renderMeta={(item) => `PK ${item.hasPharmacokinetics ? "yes" : "no"} | Risk ${item.hasRiskCoverage ? "yes" : "no"} | Storage ${item.hasStorageReconstitution ? "yes" : "no"}`}
          title="Structural depth queue"
        />
        <QueueSection
          description="Compounds that still are not mapped cleanly into bloodwork, endocrine, fertility, training, recovery, or cognition relevance lanes."
          hrefPrefix="/peptides"
          items={report.queues.compoundsMissingSystemRelevance}
          renderMeta={(item) => `Bloodwork ${item.hasBloodworkRelevance ? "yes" : "no"} | Endocrine ${item.hasEndocrineRelevance ? "yes" : "no"} | Training ${item.hasTrainingRelevance ? "yes" : "no"}`}
          title="System relevance queue"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <CompoundTable items={report.queues.compoundsBelowStandard} />
        <TopicTable items={report.queues.topicsBelowStandard} />
        <CreatorTable items={report.queues.creatorsBelowStandard} />
      </section>
    </div>
  );
}
