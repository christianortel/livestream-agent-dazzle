import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";

const internalSections = [
  {
    title: "Stream bot",
    href: "/internal/stream-bot",
    eyebrow: "Live ops",
    description: "Control the Kick migration, operator commands, runtime snapshots, command queue, and completion status for the live AI host.",
  },
  {
    title: "Ingestion plans",
    href: "/internal/ingestion",
    eyebrow: "Roadmap",
    description: "Track concrete operator plans for login-gated and public vendor ingestion targets such as OmegAmino and Alpha Bio Med Labs.",
  },
  {
    title: "Freshness review",
    href: "/internal/freshness",
    eyebrow: "Content ops",
    description: "Review which creator lanes are freshest, which are stale, and where the next source-refresh pass should land.",
  },
  {
    title: "Evidence audit",
    href: "/internal/evidence",
    eyebrow: "Knowledge ops",
    description: "Track PubMed, article, transcript, creator, and reading-depth gaps by compound, topic, and creator lane.",
  },
  {
    title: "Activity review",
    href: "/internal/activity",
    eyebrow: "Trend signals",
    description: "Inspect the merged recent-view mix and the exact compounds the shared trend helper is currently elevating on public pages.",
  },
  {
    title: "Sources",
    href: "/internal/sources",
    eyebrow: "Provenance",
    description: "Inspect where imported research came from, how much content is linked, and which source lines feed the corpus.",
  },
  {
    title: "Collections",
    href: "/internal/collections",
    eyebrow: "Collections",
    description: "Review curated research bundles, load state, source mix, and collection-scoped reading paths.",
  },
  {
    title: "Quality",
    href: "/internal/quality",
    eyebrow: "Vendor ops",
    description: "Track vendor/product quality coverage, fallbacks, and audit-oriented completeness work away from the public flow.",
  },
  {
    title: "Saved",
    href: "/internal/saved",
    eyebrow: "Personal workflow",
    description: "Open the local coordination layer for recent items, favorites, and pack-mapped personal workflow.",
  },
  {
    title: "Favorites",
    href: "/internal/favorites",
    eyebrow: "Shortlist",
    description: "Review the saved shortlist for compounds, vendors, and reading without surfacing that workflow in the public navigation.",
  },
  {
    title: "Notes",
    href: "/internal/notes",
    eyebrow: "Private notes",
    description: "Review private notes and local annotations without surfacing them in the public product experience.",
  },
  {
    title: "Documents",
    href: "/internal/documents",
    eyebrow: "File intake",
    description: "Use the document library when you need deeper import tools, uploads, and file-backed guide intake.",
  },
];

export function InternalPage() {
  return (
    <div className="space-y-8">
      <section className="panel space-y-5 p-6">
        <div className="eyebrow">Internal tools</div>
        <div className="max-w-4xl space-y-3">
          <h1 className="text-4xl font-semibold text-white">Operator surfaces</h1>
          <p className="text-sm leading-7 text-slate-300">
            This area keeps provenance, collections, quality tracking, saved workflow, and deeper
            import-oriented surfaces available without making them part of the main public peptide
            site navigation.
          </p>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {internalSections.map((section) => (
          <Card className="space-y-4 p-5" key={section.href}>
            <div>
              <div className="eyebrow">{section.eyebrow}</div>
              <h2 className="text-2xl font-semibold text-white">{section.title}</h2>
            </div>
            <p className="text-sm leading-7 text-slate-300">{section.description}</p>
            <Link className="inline-flex items-center text-sm font-medium text-cyan-300" to={section.href}>
              Open {section.title.toLowerCase()}
            </Link>
          </Card>
        ))}
      </section>
    </div>
  );
}
