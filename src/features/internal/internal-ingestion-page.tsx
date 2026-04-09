import { Link } from "react-router-dom";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import vendorImportData from "@/data/generated/vendor-imports.json";
import { useVaultData } from "@/hooks/use-vault-data";
import {
  formatVendorFreshnessDate,
  getVendorCoverageSummary,
  getVendorFreshnessSummary,
} from "@/lib/catalog";
import type { VendorImportBundle, VendorImportUnresolvedProduct } from "@/types/models";

const workstreams = [
  {
    name: "Alpha Bio Med Labs",
    status: "Live imported shelf in place",
    type: "Public catalog",
    metrics: [
      "87 mapped products in the current emitted bundle",
      "0 unresolved products in the current emitted bundle",
    ],
    nextMove: "Follow the live shelf over time and rerun capture when the public catalog changes materially.",
    why: "Faster public win for vendor breadth, product shelves, and compound mapping.",
    constraints: [
      "Shopify listing capture now rate-limits mid-run",
      "Manifest recovery fallback is required when capture ends early",
      "Still worth broader follow-up if the live shelf changes materially",
    ],
    outputs: [
      "raw/alpha-biomed-labs capture",
      "normalized vendor/product payload",
      "generated vendor-import bundle with mapped and unresolved products",
    ],
    acceptance: [
      "Vendor appears with a real imported product shelf",
      "Exact product URLs are preserved from the live catalog",
      "Mapped products and unresolved products are both retained honestly",
    ],
  },
  {
    name: "OmegAmino",
    status: "Live authenticated shelf in place",
    type: "Authenticated catalog",
    nextMove: "Preserve the local-only authenticated workflow and rerun when the logged-in shelf changes materially.",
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
  {
    name: "ActivePharm",
    status: "Exact URL shelf recovered / metadata still auth-gated",
    type: "Public catalog",
    metrics: [
      "33 mapped products in the current emitted bundle",
      "26 unresolved provider-only private-label store entries remain",
      "Exact product URLs were recovered from the Zoho sitemap",
    ],
    nextMove: "Do not guess at the remaining hash-like/private-label entries until stronger source access or clearer metadata exists.",
    why: "Useful shelf expansion for peptide coverage and adjacent support products once the shared pipeline is stable.",
    constraints: [
      "Real product metadata is still gated behind the Zoho store sign-in wall",
      "The recoverable public layer is the store sitemap, so many entries stay partial",
      "Blend-heavy and opaque private-label SKUs still need stronger normalization before they can map safely",
    ],
    outputs: [
      "raw/activepharm capture with the Zoho store sitemap preserved",
      "normalized vendor/product payload with mapped and unresolved exact-url items",
      "final imported vendor records emitted into the generated bundle",
    ],
    acceptance: [
      "Vendor appears with a real imported exact-url shelf",
      "Single-product URLs map safely where the sitemap names them clearly",
      "Blend/support/opaque entries remain unresolved honestly instead of being forced into bad peptide matches",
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
  const data = useVaultData();
  const activePharm = data.vendors.find((vendor) => vendor.slug === "activepharm");
  const activePharmAttributes = activePharm?.importMeta?.attributes ?? {};
  const activePharmBreakdown = [
    {
      label: "Blend-heavy unresolved",
      value: Number(activePharmAttributes.importedBlendProducts ?? 0),
    },
    {
      label: "Exosome-focused unresolved",
      value: Number(activePharmAttributes.importedExosomeProducts ?? 0),
    },
    {
      label: "Support / adjacent unresolved",
      value: Number(activePharmAttributes.importedSupportProducts ?? 0),
    },
    {
      label: "Private-label auth-gated entries",
      value: Number(activePharmAttributes.importedPrivateLabelProducts ?? 0),
    },
    {
      label: "Opaque unresolved entries",
      value: Number(activePharmAttributes.importedOpaqueProducts ?? 0),
    },
    {
      label: "Readable unresolved names",
      value: Number(activePharmAttributes.importedReadableUnresolvedProducts ?? 0),
    },
  ].filter((item) => item.value > 0);
  const activePharmSamples = String(activePharmAttributes.importedUnresolvedSamples ?? "")
    .split("|")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 8);
  const activePharmBundle = (vendorImportData.bundles as VendorImportBundle[]).find(
    (bundle) => bundle.vendor === "activepharm",
  );
  const activePharmOpaqueUrlSamples = ((activePharmBundle?.unresolvedProducts ?? []) as VendorImportUnresolvedProduct[])
    .filter((product) => {
      if (product.classification === "provider-only-private-label") return true;
      const combined = `${product.name} ${product.slug}`;
      return /^[a-z]?[a-f0-9]{9,}$/i.test(product.slug) || /^activepharm product\b/i.test(combined);
    })
    .slice(0, 6)
    .map((product) => ({
      name: product.name,
      productUrl: product.productUrl,
    }));
  const activePharmActionMatrix = [
    Number(activePharmAttributes.importedReadableUnresolvedProducts ?? 0) > 0
      ? {
          title: "Readable unresolved names",
          status: "Manual alias pass still worth doing",
          detail:
            "These are the best remaining candidates for safe follow-up because the product names are at least human-readable. Only map them when the naming clearly resolves to a real compound or exact blend entity.",
        }
      : null,
    Number(activePharmAttributes.importedBlendProducts ?? 0) > 0
      ? {
          title: "Blend-heavy unresolved",
          status: "Hold until an exact blend entity exists",
          detail:
            "Do not flatten these into single-compound rows. They only move forward when the exact multi-active blend can be represented honestly in the catalog.",
        }
      : null,
    Number(activePharmAttributes.importedExosomeProducts ?? 0) > 0
      ? {
          title: "Exosome-focused unresolved",
          status: "Keep adjacent unless identity is crystal clear",
          detail:
            "These belong in the support/adjacent lane unless the source naming exposes a stable canonical product identity. Do not force them into peptide mappings just to reduce the unresolved count.",
        }
      : null,
    Number(activePharmAttributes.importedSupportProducts ?? 0) > 0
      ? {
          title: "Support / adjacent unresolved",
          status: "Lower peptide-priority cleanup",
          detail:
            "These can stay secondary while peptide normalization moves first. Clean them up when the naming or product detail is good enough to improve adjacent-shelf browse quality.",
        }
      : null,
    Number(activePharmAttributes.importedPrivateLabelProducts ?? 0) > 0
      ? {
          title: "Private-label auth-gated entries",
          status: "Blocked pending stronger access",
          detail:
            "These are provider-only ActivePharm shells with opaque identifiers rather than honest public product names. They should stay outside named compound normalization until stronger public metadata exists.",
        }
      : null,
    Number(activePharmAttributes.importedOpaqueProducts ?? 0) > 0
      ? {
          title: "Opaque unresolved entries",
          status: "Blocked pending stronger access",
          detail:
            "These remain opaque even after the private-label shell pass. The right move is still to stop guessing and wait for better store access or clearer upstream metadata.",
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => Boolean(item));
  const trackedVendorOps = ["alpha-biomed-labs", "omegamino", "activepharm"]
    .map((slug) => data.vendors.find((vendor) => vendor.slug === slug))
    .filter((vendor): vendor is NonNullable<typeof vendor> => Boolean(vendor))
    .map((vendor) => {
      const coverage = getVendorCoverageSummary(data, vendor);
      const freshness = getVendorFreshnessSummary(vendor);
      const unresolved = Number(vendor.importMeta?.attributes?.importedUnresolvedProducts ?? 0);
      return {
        vendor,
        coverage,
        freshness,
        unresolved,
      };
    })
    .sort((left, right) => {
      if (right.unresolved !== left.unresolved) return right.unresolved - left.unresolved;
      return right.freshness.daysOld - left.freshness.daysOld;
    });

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

      <section className="grid gap-6 xl:grid-cols-3">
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

            {stream.metrics?.length ? (
              <div className="space-y-3">
                <div className="text-sm font-semibold text-white">Current emitted state</div>
                <div className="space-y-2">
                  {stream.metrics.map((item) => (
                    <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 px-4 py-3 text-sm text-cyan-50" key={item}>
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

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

            {stream.nextMove ? (
              <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
                <div className="text-sm font-semibold text-white">Next operator move</div>
                <p className="mt-2 text-sm leading-7 text-slate-300">{stream.nextMove}</p>
              </div>
            ) : null}

            {stream.name === "ActivePharm" && activePharmBreakdown.length ? (
              <div className="space-y-3">
                <div className="text-sm font-semibold text-white">Current unresolved shape</div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {activePharmBreakdown.map((item) => (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3" key={item.label}>
                      <div className="eyebrow">{item.label}</div>
                      <div className="mt-2 text-xl font-semibold text-white">{item.value}</div>
                    </div>
                  ))}
                </div>
                {activePharmSamples.length ? (
                  <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-sm font-semibold text-white">Readable unresolved samples</div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {activePharmSamples.map((sample) => (
                        <div
                          className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.14em] text-slate-300"
                          key={sample}
                        >
                          {sample}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
                {activePharmOpaqueUrlSamples.length ? (
                  <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-sm font-semibold text-white">Private-label auth-gated URL samples</div>
                    <div className="mt-3 space-y-3">
                      {activePharmOpaqueUrlSamples.map((sample) => (
                        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3" key={sample.productUrl}>
                          <div className="text-sm font-medium text-white">{sample.name}</div>
                          <a
                            className="mt-2 block text-xs leading-6 text-cyan-300 break-all"
                            href={sample.productUrl}
                            rel="noreferrer"
                            target="_blank"
                          >
                            {sample.productUrl}
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
                {activePharmActionMatrix.length ? (
                  <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-sm font-semibold text-white">Best safe next passes</div>
                    <div className="mt-3 grid gap-3">
                      {activePharmActionMatrix.map((item) => (
                        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4" key={item.title}>
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="text-sm font-semibold text-white">{item.title}</div>
                            <div className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-cyan-100">
                              {item.status}
                            </div>
                          </div>
                          <div className="mt-3 text-sm leading-7 text-slate-300">{item.detail}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </Card>
        ))}
      </section>

      {trackedVendorOps.length ? (
        <section className="panel space-y-4 p-6">
          <div>
            <div className="eyebrow">Vendor refresh priority</div>
            <h2 className="text-2xl font-semibold text-white">Which vendor lanes need the next pass</h2>
          </div>
          <div className="grid gap-4 xl:grid-cols-3">
            {trackedVendorOps.map(({ vendor, coverage, freshness, unresolved }) => (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={`ops-${vendor.id}`}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="eyebrow">{freshness.label}</div>
                    <h3 className="text-xl font-semibold text-white">{vendor.name}</h3>
                  </div>
                  <div className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-slate-300">
                    {vendor.slug}
                  </div>
                </div>
                <div className="mt-4 grid gap-3 text-sm text-slate-400 sm:grid-cols-2">
                  <div>Mapped products: <span className="text-white">{coverage.totalProducts}</span></div>
                  <div>Exact products: <span className="text-white">{coverage.exactProducts}</span></div>
                  <div>Unresolved: <span className="text-white">{unresolved}</span></div>
                  <div>Last capture: <span className="text-white">{formatVendorFreshnessDate(freshness.anchor)}</span></div>
                </div>
                <div className="mt-4 text-sm leading-7 text-slate-300">
                  {unresolved > 0
                    ? "Unresolved pressure is still present here, so this lane should stay in the operator queue until the remaining entries can be identified more safely."
                    : "This lane is structurally healthy right now and mainly needs recapture only when the live shelf changes materially."}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="panel space-y-4 p-6">
        <div>
          <div className="eyebrow">Execution order</div>
          <h2 className="text-2xl font-semibold text-white">What happens next</h2>
        </div>
        <div className="space-y-3 text-sm leading-7 text-slate-300">
          <p>Alpha Bio Med Labs now has a real imported shelf in place, using a manifest-recovery fallback so partial rate-limited captures can still normalize cleanly.</p>
          <p>OmegAmino remains the strongest authenticated vendor lane and is already live in the generated vendor-import flow.</p>
          <p>ActivePharm now has a recovered exact-url shelf from its gated Zoho store sitemap, and the real remaining blocker is the provider-only private-label metadata layer rather than basic discovery.</p>
        </div>
      </section>
    </div>
  );
}
