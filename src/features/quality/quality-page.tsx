import { Download, ExternalLink, Link2, RotateCcw, Search } from "lucide-react";
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useVaultData } from "@/hooks/use-vault-data";
import {
  getBaselineExecutionSummary,
  getCatalogQualityStats,
  getQualityReport,
} from "@/lib/catalog";
import {
  copyToClipboard,
  downloadJson,
  downloadText,
  getVendorProductSourceTier,
} from "@/lib/utils";

type ReasonTag = "blocked" | "unverified" | "other";
type ScopeFilter = "all" | "peptides" | "vendors";
type ReasonFilter = "all" | ReasonTag;

type QueueItem = {
  id: string;
  name: string;
  productUrl: string;
  sourceSite?: string;
  notes?: string;
  reason: ReasonTag;
  tier: "exact" | "legacy-exact" | "fallback";
  peptide?: {
    name: string;
    slug: string;
  };
  vendor?: {
    name: string;
    slug: string;
  };
};

function getReasonTag(notes?: string): ReasonTag {
  const text = notes?.toLowerCase() ?? "";
  if (text.includes("cloudflare")) return "blocked";
  if (text.includes("could not be cleanly verified")) return "unverified";
  return "other";
}

function buildMarkdownSummary(items: QueueItem[]) {
  if (!items.length) return "No unresolved products matched the current filters.";

  return [
    "# Research Vault Quality Summary",
    "",
    ...items.map((item) =>
      [
        `- ${item.name}`,
        `  - Reason: ${item.reason}`,
        `  - Source tier: ${item.tier}`,
        item.vendor ? `  - Vendor: ${item.vendor.name}` : "",
        item.peptide ? `  - Peptide: ${item.peptide.name}` : "",
        item.sourceSite ? `  - Source site: ${item.sourceSite}` : "",
        `  - URL: ${item.productUrl}`,
        item.notes ? `  - Notes: ${item.notes}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
    ),
  ].join("\n");
}

function buildCsvSummary(items: QueueItem[]) {
  const rows = [
    ["name", "reason", "sourceTier", "vendor", "peptide", "sourceSite", "productUrl", "notes"],
    ...items.map((item) => [
      item.name,
      item.reason,
      item.tier,
      item.vendor?.name ?? "",
      item.peptide?.name ?? "",
      item.sourceSite ?? "",
      item.productUrl,
      item.notes ?? "",
    ]),
  ];

  return rows
    .map((row) =>
      row
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(","),
    )
    .join("\n");
}

function buildSearch(params: { q?: string; reason?: ReasonFilter; scope?: ScopeFilter }) {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.reason && params.reason !== "all") search.set("reason", params.reason);
  if (params.scope && params.scope !== "all") search.set("scope", params.scope);
  const value = search.toString();
  return value ? `?${value}` : "";
}

function formatCompletion(value: number, total: number) {
  if (!total) return "0%";
  return `${Math.round((value / total) * 100)}%`;
}

function ExecutionCard({
  label,
  value,
  total,
  href,
}: {
  label: string;
  value: number;
  total: number;
  href: string;
}) {
  return (
    <Link
      className="rounded-2xl border border-white/10 bg-black/20 p-4 transition hover:bg-white/[0.06]"
      to={href}
    >
      <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">{label}</div>
      <div className="mt-2 text-2xl font-semibold text-white">
        {value}/{total}
      </div>
      <div className="mt-1 text-sm text-slate-400">{formatCompletion(value, total)}</div>
    </Link>
  );
}

function ReasonBadge({ reason }: { reason: ReasonTag }) {
  const className =
    reason === "blocked"
      ? "border-amber-500/20 bg-amber-500/10 text-amber-100"
      : reason === "unverified"
        ? "border-white/10 bg-white/[0.03] text-slate-200"
        : "border-white/10 bg-slate-950/50 text-slate-300";

  return <span className={`rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${className}`}>{reason}</span>;
}

export function QualityPage() {
  const data = useVaultData();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const reasonFilter = (params.get("reason") as ReasonFilter | null) ?? "all";
  const scope = (params.get("scope") as ScopeFilter | null) ?? "all";
  const qualityStats = getCatalogQualityStats(data);
  const baselineExecution = getBaselineExecutionSummary(data);
  const report = getQualityReport(data);
  const hasActiveFilters = Boolean(query || reasonFilter !== "all" || scope !== "all");

  const filteredPeptides = useMemo(
    () =>
      report.peptides.filter((entry) => {
        const matchesQuery =
          !query ||
          `${entry.name} ${entry.products?.map((product) => product.name).join(" ") ?? ""}`
            .toLowerCase()
            .includes(query.toLowerCase());
        const matchesReason =
          reasonFilter === "all" ||
          entry.products?.some((product) => getReasonTag(product.notes) === reasonFilter);
        return matchesQuery && matchesReason;
      }),
    [query, reasonFilter, report.peptides],
  );

  const filteredVendors = useMemo(
    () =>
      report.vendors.filter((entry) => {
        const matchesQuery =
          !query ||
          `${entry.name} ${entry.products?.map((product) => product.name).join(" ") ?? ""}`
            .toLowerCase()
            .includes(query.toLowerCase());
        const matchesReason =
          reasonFilter === "all" ||
          entry.products?.some((product) => getReasonTag(product.notes) === reasonFilter);
        return matchesQuery && matchesReason;
      }),
    [query, reasonFilter, report.vendors],
  );

  const filteredFallbackProducts = useMemo(
    () =>
      [...filteredVendors.flatMap((entry) => entry.products ?? [])].filter(
        (product, index, array) => array.findIndex((entry) => entry.id === product.id) === index,
      ),
    [filteredVendors],
  );

  const reasonCounts = useMemo(
    () =>
      filteredFallbackProducts.reduce(
        (counts, product) => {
          counts[getReasonTag(product.notes)] += 1;
          return counts;
        },
        { blocked: 0, unverified: 0, other: 0 },
      ),
    [filteredFallbackProducts],
  );

  const filteredReport = useMemo(
    () => ({
      ...report,
      counts: {
        totalProducts: data.vendorProducts.length,
        legacyProducts: report.counts.legacyProducts,
        fallbackProducts: filteredFallbackProducts.length,
        exactProducts: report.counts.exactProducts,
        peptidesWithFallbackProducts: filteredPeptides.length,
        vendorsWithFallbackProducts: filteredVendors.length,
      },
      peptides: filteredPeptides,
      vendors: filteredVendors,
    }),
    [data.vendorProducts.length, filteredFallbackProducts.length, filteredPeptides, filteredVendors, report],
  );

  const queueItems = useMemo<QueueItem[]>(
    () =>
      filteredFallbackProducts
        .map((product) => {
          const sourceProduct = data.vendorProducts.find((entry) => entry.id === product.id);
          const peptide = sourceProduct
            ? data.peptides.find((entry) => entry.id === sourceProduct.peptideId)
            : undefined;
          const vendor = sourceProduct
            ? data.vendors.find((entry) => entry.id === sourceProduct.vendorId)
            : undefined;

          return {
            ...product,
            peptide: peptide ? { name: peptide.name, slug: peptide.slug } : undefined,
            vendor: vendor ? { name: vendor.name, slug: vendor.slug } : undefined,
            reason: getReasonTag(product.notes),
            tier: getVendorProductSourceTier(product.sourceSite, product.productUrl),
          };
        })
        .sort((left, right) => {
          const reasonOrder: Record<ReasonTag, number> = {
            blocked: 0,
            unverified: 1,
            other: 2,
          };
          if (reasonOrder[left.reason] !== reasonOrder[right.reason]) {
            return reasonOrder[left.reason] - reasonOrder[right.reason];
          }
          return left.name.localeCompare(right.name);
        }),
    [data.peptides, data.vendorProducts, data.vendors, filteredFallbackProducts],
  );

  const blockedQueueItems = useMemo(
    () => queueItems.filter((item) => item.reason === "blocked"),
    [queueItems],
  );
  const unverifiedQueueItems = useMemo(
    () => queueItems.filter((item) => item.reason === "unverified"),
    [queueItems],
  );
  const otherQueueItems = useMemo(
    () => queueItems.filter((item) => item.reason === "other"),
    [queueItems],
  );
  const markdownSummary = useMemo(() => buildMarkdownSummary(queueItems), [queueItems]);
  const csvSummary = useMemo(() => buildCsvSummary(queueItems), [queueItems]);
  const viewUrl = typeof window === "undefined" ? "" : window.location.href;

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Quality" }]} />

      <section className="panel space-y-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <div className="eyebrow">Catalog quality</div>
            <h1 className="text-4xl font-semibold text-white">Source quality report</h1>
            <p className="max-w-4xl text-sm leading-7 text-slate-300">
              Review exact-source versus legacy or fallback-linked vendor products, inspect the
              remaining unresolved records, and export the current verification state in multiple
              formats.
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge variant="muted">{report.counts.exactProducts} exact products</Badge>
              <Badge variant="muted">{report.counts.legacyProducts} legacy products</Badge>
              <Badge variant="muted">{report.counts.fallbackProducts} fallback products</Badge>
              <Badge variant="muted">{report.counts.peptidesWithFallbackProducts} peptides affected</Badge>
              <Badge variant="muted">{report.counts.vendorsWithFallbackProducts} vendors affected</Badge>
              {hasActiveFilters ? <Badge variant="default">Filtered view</Badge> : null}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => downloadJson("research-vault-quality-report.json", report)}
              variant="secondary"
            >
              <Download className="mr-2 h-4 w-4" />
              Export JSON
            </Button>
            <Link to="/vendors?audit=fallback-product-links">
              <Button variant="ghost">Open vendor audit</Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex items-center gap-3 rounded-[1.5rem] border border-white/10 bg-white/[0.03] px-4 py-3">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
            onChange={(event) =>
              setParams((current) => {
                if (event.target.value) current.set("q", event.target.value);
                else current.delete("q");
                return current;
              })
            }
            placeholder="Search unresolved products, peptides, or vendors"
            value={query}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            ["all", `All (${filteredFallbackProducts.length})`],
            ["blocked", `Blocked (${reasonCounts.blocked})`],
            ["unverified", `Unverified (${reasonCounts.unverified})`],
            ["other", `Other (${reasonCounts.other})`],
          ].map(([value, label]) => (
            <Button
              className="h-11"
              key={value}
              onClick={() =>
                setParams((current) => {
                  if (value === "all") current.delete("reason");
                  else current.set("reason", value);
                  return current;
                })
              }
              variant={reasonFilter === value ? "default" : "subtle"}
            >
              {label}
            </Button>
          ))}
        </div>
      </section>

      <section className="flex flex-wrap gap-2">
        {[
          ["all", `All scopes (${filteredFallbackProducts.length})`],
          ["peptides", `Peptides (${filteredPeptides.length})`],
          ["vendors", `Vendors (${filteredVendors.length})`],
        ].map(([value, label]) => (
          <Button
            key={value}
            onClick={() =>
              setParams((current) => {
                if (value === "all") current.delete("scope");
                else current.set("scope", value);
                return current;
              })
            }
            variant={scope === value ? "default" : "subtle"}
          >
            {label}
          </Button>
        ))}
        {hasActiveFilters ? (
          <Button
            onClick={() => setParams(new URLSearchParams())}
            variant="ghost"
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Clear filters
          </Button>
        ) : null}
        <Button
          onClick={() => downloadJson("research-vault-quality-report.filtered.json", filteredReport)}
          variant="secondary"
        >
          <Download className="mr-2 h-4 w-4" />
          Export filtered JSON
        </Button>
        <Button
          onClick={() => downloadText("research-vault-quality-report.filtered.csv", csvSummary, "text/csv;charset=utf-8")}
          variant="secondary"
        >
          <Download className="mr-2 h-4 w-4" />
          Export filtered CSV
        </Button>
        <Button onClick={() => void copyToClipboard(viewUrl)} variant="secondary">
          <Link2 className="mr-2 h-4 w-4" />
          Copy view link
        </Button>
        <Button onClick={() => void copyToClipboard(markdownSummary)} variant="secondary">
          <Link2 className="mr-2 h-4 w-4" />
          Copy markdown summary
        </Button>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {qualityStats.map((stat) => (
          <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5" key={stat.label}>
            <div className="eyebrow">{stat.label}</div>
            <div className="mt-3 text-3xl font-semibold text-white">{stat.value}</div>
            <div className="mt-2 text-sm text-slate-300">{stat.hint}</div>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="section-title">Baseline execution</h2>
          <Badge variant="muted">Current completion state</Badge>
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5">
            <div className="eyebrow">Peptide baseline</div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <ExecutionCard
                href="/peptides?audit=missing-chemistry"
                label="Chemistry ready"
                total={baselineExecution.peptide.total}
                value={baselineExecution.peptide.chemistryReady}
              />
              <ExecutionCard
                href="/peptides?audit=missing-protocol"
                label="Protocol ready"
                total={baselineExecution.peptide.total}
                value={baselineExecution.peptide.protocolReady}
              />
              <ExecutionCard
                href="/peptides?audit=missing-vendor-coverage"
                label="Vendor ready / N.A."
                total={baselineExecution.peptide.total}
                value={baselineExecution.peptide.vendorReady}
              />
              <ExecutionCard
                href="/peptides?audit=missing-direct-exact-vendor"
                label="Direct exact vendor"
                total={baselineExecution.peptide.total}
                value={baselineExecution.peptide.vendorDirectReady}
              />
              <ExecutionCard
                href="/peptides?audit=missing-disclaimer"
                label="Disclaimer ready"
                total={baselineExecution.peptide.total}
                value={baselineExecution.peptide.disclaimerReady}
              />
              <ExecutionCard
                href="/peptides?audit=baseline-complete"
                label="Fully ready"
                total={baselineExecution.peptide.total}
                value={baselineExecution.peptide.fullyReady}
              />
            </div>
          </div>

          <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5">
            <div className="eyebrow">Vendor baseline</div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <ExecutionCard
                href="/vendors?audit=missing-contact"
                label="Contact ready"
                total={baselineExecution.vendor.total}
                value={baselineExecution.vendor.contactReady}
              />
              <ExecutionCard
                href="/vendors"
                label="Products ready"
                total={baselineExecution.vendor.total}
                value={baselineExecution.vendor.productReady}
              />
              <ExecutionCard
                href="/vendors?audit=missing-product-images"
                label="Image ready"
                total={baselineExecution.vendor.total}
                value={baselineExecution.vendor.imageReady}
              />
              <ExecutionCard
                href="/vendors?audit=missing-coa"
                label="COA ready"
                total={baselineExecution.vendor.total}
                value={baselineExecution.vendor.coaReady}
              />
              <ExecutionCard
                href="/vendors?audit=fully-populated"
                label="Fully ready"
                total={baselineExecution.vendor.total}
                value={baselineExecution.vendor.fullyReady}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          {
            label: "Blocked queue",
            count: blockedQueueItems.length,
            hint: "Records currently blocked by verification barriers like Cloudflare.",
            reason: "blocked" as const,
            tone: "border-amber-500/20 bg-amber-500/10 text-amber-100",
            hintTone: "text-amber-100",
          },
          {
            label: "Unverified queue",
            count: unverifiedQueueItems.length,
            hint: "Records where a stronger exact replacement page likely exists but is not confirmed.",
            reason: "unverified" as const,
            tone: "border-white/10 bg-white/[0.03] text-white",
            hintTone: "text-slate-300",
          },
          {
            label: "Other queue",
            count: otherQueueItems.length,
            hint: "Residual unresolved records outside the main blocked/unverified buckets.",
            reason: "other" as const,
            tone: "border-white/10 bg-white/[0.03] text-white",
            hintTone: "text-slate-300",
          },
        ].map((entry) => (
          <button
            className={`rounded-[1.5rem] border p-5 text-left transition hover:bg-white/[0.06] ${entry.tone}`}
            key={entry.label}
            onClick={() =>
              setParams((current) => {
                current.set("reason", entry.reason);
                return current;
              })
            }
            type="button"
          >
            <div className="eyebrow">{entry.label}</div>
            <div className="mt-3 text-3xl font-semibold">{entry.count}</div>
            <div className={`mt-2 text-sm ${entry.hintTone}`}>{entry.hint}</div>
          </button>
        ))}
      </section>

      <section className="grid gap-4 md:grid-cols-[1fr_auto_auto]">
        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5">
          <div className="eyebrow">Active view</div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge variant="muted">Scope: {scope}</Badge>
            <Badge variant="muted">Reason: {reasonFilter}</Badge>
            <Badge variant="muted">Query: {query || "none"}</Badge>
          </div>
        </div>
        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5">
          <div className="eyebrow">Copy unresolved URLs</div>
          <Button
            className="mt-3"
            onClick={() =>
              void copyToClipboard(filteredFallbackProducts.map((product) => product.productUrl).join("\n"))
            }
            variant="secondary"
          >
            <Link2 className="mr-2 h-4 w-4" />
            Copy URLs
          </Button>
        </div>
        <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5">
          <div className="eyebrow">Jump out</div>
          <Link to="/peptides?audit=fallback-vendor-coverage">
            <Button className="mt-3 w-full" variant="secondary">
              Open peptide audit
            </Button>
          </Link>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="section-title">Unresolved product queue</h2>
          <Badge variant="muted">{queueItems.length} records</Badge>
        </div>
        <div className="space-y-3">
          {queueItems.map((item) => (
            <div
              className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5"
              key={`queue-${item.id}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="text-lg font-semibold text-white">{item.name}</div>
                  <div className="flex flex-wrap gap-2">
                    <ReasonBadge reason={item.reason} />
                    <Badge variant="muted">
                      {item.tier === "legacy-exact" ? "legacy exact" : item.tier}
                    </Badge>
                    {item.vendor ? <Badge variant="muted">{item.vendor.name}</Badge> : null}
                    {item.peptide ? <Badge variant="muted">{item.peptide.name}</Badge> : null}
                    {item.sourceSite ? <Badge variant="muted">{item.sourceSite}</Badge> : null}
                  </div>
                  {item.notes ? (
                    <div className="text-sm leading-6 text-slate-300">{item.notes}</div>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  {item.peptide ? (
                    <Link to={`/peptides/${item.peptide.slug}`}>
                      <Button size="sm" variant="ghost">Peptide</Button>
                    </Link>
                  ) : null}
                  {item.vendor ? (
                    <Link to={`/vendors/${item.vendor.slug}`}>
                      <Button size="sm" variant="ghost">Vendor</Button>
                    </Link>
                  ) : null}
                  <a href={item.productUrl} rel="noreferrer" target="_blank">
                    <Button size="sm" variant="secondary">
                      Product
                      <ExternalLink className="ml-2 h-4 w-4" />
                    </Button>
                  </a>
                </div>
              </div>
            </div>
          ))}
          {!queueItems.length ? (
            <div className="rounded-[1.5rem] border border-emerald-400/20 bg-emerald-400/10 p-5 text-sm text-emerald-100">
              No unresolved products matched the current filters.
            </div>
          ) : null}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        {scope !== "vendors" ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="section-title">Peptide fallback ledger</h2>
              <div className="flex flex-wrap gap-2">
                <Link className="text-sm text-cyan-300" to="/peptides?audit=fallback-vendor-coverage">
                  Open peptide audit
                </Link>
                <Link className="text-sm text-cyan-300" to={`/internal/quality${buildSearch({ scope: "peptides" })}`}>
                  Scope only
                </Link>
              </div>
            </div>
            <div className="space-y-3">
              {filteredPeptides.map((entry) => (
                <div
                  className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5"
                  key={entry.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-lg font-semibold text-white">{entry.name}</div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Badge variant="muted">{entry.exactProducts} exact</Badge>
                        <Badge variant="muted">{entry.legacyProducts} legacy</Badge>
                        <Badge variant="muted">{entry.fallbackProducts} fallback</Badge>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link to={`/peptides/${entry.slug}`}>
                        <Button size="sm" variant="ghost">View</Button>
                      </Link>
                      <Link to={`/internal/quality${buildSearch({ q: entry.name, scope: "peptides", reason: reasonFilter })}`}>
                        <Button size="sm" variant="secondary">Focus</Button>
                      </Link>
                    </div>
                  </div>
                  <div className="mt-4 space-y-2">
                    {entry.products?.map((product) => (
                      <div
                        className="rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-100"
                        key={product.id}
                      >
                        <div className="font-medium text-white">{product.name}</div>
                        <div className="mt-1 text-xs uppercase tracking-[0.18em] text-amber-200">
                          {(product.sourceSite ?? "Unknown source")} / {getReasonTag(product.notes)}
                        </div>
                        {product.notes ? (
                          <div className="mt-2 text-xs leading-5 text-amber-100">{product.notes}</div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {!filteredPeptides.length ? (
                <div className="rounded-[1.5rem] border border-emerald-400/20 bg-emerald-400/10 p-5 text-sm text-emerald-100">
                  No peptide records matched the current fallback filters.
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {scope !== "peptides" ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="section-title">Vendor fallback ledger</h2>
              <div className="flex flex-wrap gap-2">
                <Link className="text-sm text-cyan-300" to="/vendors?audit=fallback-product-links">
                  Open vendor audit
                </Link>
                <Link className="text-sm text-cyan-300" to={`/internal/quality${buildSearch({ scope: "vendors" })}`}>
                  Scope only
                </Link>
              </div>
            </div>
            <div className="space-y-3">
              {filteredVendors.map((entry) => (
                <div
                  className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5"
                  key={entry.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-lg font-semibold text-white">{entry.name}</div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Badge variant="muted">{entry.exactProducts} exact</Badge>
                        <Badge variant="muted">{entry.legacyProducts} legacy</Badge>
                        <Badge variant="muted">{entry.fallbackProducts} fallback</Badge>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link to={`/vendors/${entry.slug}`}>
                        <Button size="sm" variant="ghost">View</Button>
                      </Link>
                      <Link to={`/internal/quality${buildSearch({ q: entry.name, scope: "vendors", reason: reasonFilter })}`}>
                        <Button size="sm" variant="secondary">Focus</Button>
                      </Link>
                    </div>
                  </div>
                  <div className="mt-4 space-y-2">
                    {entry.products?.map((product) => (
                      <div
                        className="rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-100"
                        key={product.id}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="font-medium text-white">{product.name}</div>
                            <div className="mt-1 text-xs uppercase tracking-[0.18em] text-amber-200">
                              {(product.sourceSite ?? "Unknown source")} / {getReasonTag(product.notes)}
                            </div>
                          </div>
                          <a href={product.productUrl} rel="noreferrer" target="_blank">
                            <Button size="sm" variant="ghost">
                              Open
                              <ExternalLink className="ml-2 h-4 w-4" />
                            </Button>
                          </a>
                        </div>
                        {product.notes ? (
                          <div className="mt-2 text-xs leading-5 text-amber-100">{product.notes}</div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {!filteredVendors.length ? (
                <div className="rounded-[1.5rem] border border-emerald-400/20 bg-emerald-400/10 p-5 text-sm text-emerald-100">
                  No vendor records matched the current fallback filters.
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
