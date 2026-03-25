import { Link } from "react-router-dom";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const workstreams = [
  {
    name: "Alpha Bio Med Labs",
    status: "Recommended first target",
    type: "Public catalog",
    why: "Faster public win for vendor breadth, product shelves, and compound mapping.",
    constraints: [
      "Public collection and product capture",
      "Needs stable product normalization",
      "Needs vendor/product import QA",
    ],
    outputs: [
      "raw/alpha-biomed-labs capture",
      "normalized vendor/product payload",
      "final imported vendor records",
    ],
    acceptance: [
      "Vendor appears with real product shelf",
      "Exact product URLs preserved",
      "Compound mapping improves public vendor and compound pages",
    ],
  },
  {
    name: "OmegAmino",
    status: "Second target after public catalog work",
    type: "Authenticated catalog",
    why: "High-value source for aliases, taxonomy, and product breadth, but more complex because the site is login-gated.",
    constraints: [
      "Manual login recon required first",
      "Session/cookie handling must stay local-only",
      "No credentials or cookies committed to git",
    ],
    outputs: [
      "raw/omegamino authenticated capture",
      "normalized vendor/product payload",
      "final imported vendor records",
    ],
    acceptance: [
      "Authenticated capture works from local session state",
      "Vendor shelf grows materially",
      "No secrets leak into repo files or import payloads",
    ],
  },
];

const planPhases = [
  {
    title: "Recon",
    description: "Confirm the easiest stable fetch path before writing importer code.",
  },
  {
    title: "Raw capture",
    description: "Store replayable site output before normalization so mapping bugs can be debugged safely.",
  },
  {
    title: "Normalization",
    description: "Map source fields into stable vendor and product records with exact/fallback linkage.",
  },
  {
    title: "Import QA",
    description: "Verify real vendor shelves, exact source URLs, and no secret/session leakage.",
  },
];

export function InternalIngestionPage() {
  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: "Internal", href: "/internal" }, { label: "Ingestion plans" }]} />

      <section className="panel space-y-5 p-6">
        <div className="eyebrow">Operator ingestion planning</div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-4xl space-y-3">
            <h1 className="text-4xl font-semibold text-white">Vendor ingestion plans</h1>
            <p className="text-sm leading-7 text-slate-300">
              This page tracks concrete internal ingestion work for vendor and catalog targets that
              should strengthen the public site without exposing scraping, login handling, or raw
              operator workflows in the main product experience.
            </p>
            <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
              Detailed written spec lives in the repo docs under `docs/internal-ingestion-plans.md`
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/internal">
              <Button variant="ghost">Back to internal hub</Button>
            </Link>
            <Link to="/vendors">
              <Button variant="secondary">Open vendors</Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {planPhases.map((phase) => (
          <Card className="space-y-3 p-4" key={phase.title}>
            <div className="eyebrow">{phase.title}</div>
            <p className="text-sm leading-7 text-slate-300">{phase.description}</p>
          </Card>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        {workstreams.map((stream) => (
          <Card className="space-y-5 p-5" key={stream.name}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="eyebrow">{stream.type}</div>
                <h2 className="text-2xl font-semibold text-white">{stream.name}</h2>
              </div>
              <div className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-cyan-100">
                {stream.status}
              </div>
            </div>

            <p className="text-sm leading-7 text-slate-300">{stream.why}</p>

            <div className="space-y-3">
              <div className="text-sm font-semibold text-white">Constraints</div>
              <div className="space-y-2">
                {stream.constraints.map((item) => (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-300" key={item}>
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-sm font-semibold text-white">Expected outputs</div>
              <div className="space-y-2">
                {stream.outputs.map((item) => (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-300" key={item}>
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-sm font-semibold text-white">Acceptance criteria</div>
              <div className="space-y-2">
                {stream.acceptance.map((item) => (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-300" key={item}>
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </Card>
        ))}
      </section>

      <section className="panel space-y-4 p-6">
        <div>
          <div className="eyebrow">Execution order</div>
          <h2 className="text-2xl font-semibold text-white">What happens next</h2>
        </div>
        <div className="space-y-3 text-sm leading-7 text-slate-300">
          <p>Start with Alpha Bio Med Labs because it is the cleaner public-catalog target and should deliver the fastest public product improvement.</p>
          <p>Then move to OmegAmino once the vendor-import workflow is stable enough to justify session-aware ingestion.</p>
          <p>After those ingestion paths are real, the next product-facing wins are category image polish and exact site-logo work across vendor tiles.</p>
        </div>
      </section>
    </div>
  );
}
