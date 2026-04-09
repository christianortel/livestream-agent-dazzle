import { useMemo, useState } from "react";
import { ArrowUpRight, Database, FileText, FlaskConical, Layers3, PackageCheck, PlayCircle, Radar, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  formatVendorFreshnessDate,
  getPeptideVendorContextLabel,
  getPeptideVendorContextMode,
  getVendorFreshnessSummary,
  requiresVendorContextForPeptideSlug,
} from "@/lib/catalog";
import { getTopicDestinationPath } from "@/lib/topic-routes";
import type {
  PeptidePresentation,
  VendorCoverageSummary,
} from "@/lib/catalog";
import {
  cleanDisplayText,
  cn,
  formatDate,
  getVendorLogoCandidates,
  getVendorProductSourceTier,
  truncate,
} from "@/lib/utils";
import type {
  Article,
  Category,
  Document,
  PeptideCompound,
  Source,
  Topic,
  Transcript,
  Vendor,
} from "@/types/models";

const TILE_CARD_BASE =
  "group relative h-full overflow-hidden border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.045),rgba(255,255,255,0.025))] shadow-[0_18px_45px_rgba(2,8,20,0.28)] transition duration-300 hover:-translate-y-1 hover:border-cyan-400/20 hover:bg-white/[0.07]";

const TILE_ICON_BASE =
  "rounded-[1.15rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.03))] p-3 text-cyan-200 transition group-hover:border-cyan-400/25 group-hover:bg-cyan-400/10";

const CARD_VARIANTS = {
  default: {
    card: "",
    line: "via-cyan-200/35",
    glow: "bg-cyan-400/10 group-hover:bg-cyan-400/15",
    icon: "text-cyan-200 group-hover:border-cyan-400/25 group-hover:bg-cyan-400/10",
    footer: "text-slate-500",
    meta: "border-white/10 bg-black/20 text-slate-300",
  },
  topic: {
    card: "bg-[linear-gradient(180deg,rgba(20,184,166,0.08),rgba(255,255,255,0.025))] hover:border-teal-300/20",
    line: "via-teal-200/35",
    glow: "bg-teal-400/10 group-hover:bg-teal-400/15",
    icon: "text-teal-100 group-hover:border-teal-300/25 group-hover:bg-teal-400/10",
    footer: "text-teal-100/65",
    meta: "border-teal-400/15 bg-teal-400/10 text-teal-50",
  },
  source: {
    card: "bg-[linear-gradient(180deg,rgba(59,130,246,0.08),rgba(255,255,255,0.025))] hover:border-sky-300/20",
    line: "via-sky-200/35",
    glow: "bg-sky-400/10 group-hover:bg-sky-400/15",
    icon: "text-sky-100 group-hover:border-sky-300/25 group-hover:bg-sky-400/10",
    footer: "text-sky-100/65",
    meta: "border-sky-400/15 bg-sky-400/10 text-sky-50",
  },
  article: {
    card: "bg-[linear-gradient(180deg,rgba(34,211,238,0.08),rgba(255,255,255,0.025))] hover:border-cyan-300/20",
    line: "via-cyan-200/35",
    glow: "bg-cyan-400/10 group-hover:bg-cyan-400/15",
    icon: "text-cyan-100 group-hover:border-cyan-300/25 group-hover:bg-cyan-400/10",
    footer: "text-cyan-100/65",
    meta: "border-cyan-400/15 bg-cyan-400/10 text-cyan-50",
  },
  document: {
    card: "bg-[linear-gradient(180deg,rgba(245,158,11,0.08),rgba(255,255,255,0.025))] hover:border-amber-300/20",
    line: "via-amber-200/35",
    glow: "bg-amber-400/10 group-hover:bg-amber-400/15",
    icon: "text-amber-100 group-hover:border-amber-300/25 group-hover:bg-amber-400/10",
    footer: "text-amber-100/65",
    meta: "border-amber-400/15 bg-amber-400/10 text-amber-50",
  },
  transcript: {
    card: "bg-[linear-gradient(180deg,rgba(168,85,247,0.09),rgba(255,255,255,0.025))] hover:border-fuchsia-300/20",
    line: "via-fuchsia-200/35",
    glow: "bg-fuchsia-400/10 group-hover:bg-fuchsia-400/15",
    icon: "text-fuchsia-100 group-hover:border-fuchsia-300/25 group-hover:bg-fuchsia-400/10",
    footer: "text-fuchsia-100/65",
    meta: "border-fuchsia-400/15 bg-fuchsia-400/10 text-fuchsia-50",
  },
} as const;

function CardLink({
  to,
  title,
  subtitle,
  description,
  chips,
  footer,
  icon,
  className,
  variant = "default",
  metaLabel,
}: {
  to: string;
  title: string;
  subtitle?: string;
  description: string;
  chips?: string[];
  footer?: string;
  icon?: React.ReactNode;
  className?: string;
  variant?: keyof typeof CARD_VARIANTS;
  metaLabel?: string;
}) {
  const palette = CARD_VARIANTS[variant];

  return (
    <Link to={to}>
      <Card
        className={cn(
          TILE_CARD_BASE,
          "space-y-4 p-5",
          palette.card,
          className,
        )}
      >
        <div className={cn("absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent to-transparent", palette.line)} />
        <div className={cn("absolute right-[-18%] top-[-16%] h-32 w-32 rounded-full blur-3xl transition duration-300", palette.glow)} />
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="eyebrow">{subtitle ?? "Record"}</div>
            <h3 className="text-lg font-semibold text-white">{title}</h3>
          </div>
          <div className={cn(TILE_ICON_BASE, palette.icon)}>
            {icon ?? <ArrowUpRight className="h-4 w-4" />}
          </div>
        </div>
        {metaLabel ? (
          <div className={cn("inline-flex rounded-full border px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em]", palette.meta)}>
            {metaLabel}
          </div>
        ) : null}
        <p className="text-sm leading-6 text-slate-300">{truncate(description, 170)}</p>
        {chips?.length ? (
          <div className="flex flex-wrap gap-2">
            {chips.slice(0, 4).map((chip) => (
              <Badge key={chip} variant="muted">
                {chip}
              </Badge>
            ))}
          </div>
        ) : null}
        {footer ? (
          <div className={cn("border-t border-white/10 pt-4 text-xs uppercase tracking-[0.18em]", palette.footer)}>
            {footer}
          </div>
        ) : null}
      </Card>
    </Link>
  );
}

function VisualImage({
  alt,
  className,
  src,
}: {
  alt: string;
  className?: string;
  src?: string;
}) {
  if (!src) return null;
  return <img alt={alt} className={className} src={src} />;
}

function CategoryVisual({
  imageUrls,
  title,
}: {
  imageUrls?: string[];
  title: string;
}) {
  const visuals = (imageUrls ?? []).filter(Boolean).slice(0, 3);

  return (
    <div className="relative h-36 overflow-hidden rounded-[1.4rem] border border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.18),transparent_42%),radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.16),transparent_38%),linear-gradient(180deg,rgba(6,12,20,0.6),rgba(5,10,20,0.96))]">
      {visuals.length ? (
        <>
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.02),transparent_45%)]" />
          <div className="absolute -left-2 bottom-0 flex h-full w-[42%] items-end justify-center">
            <VisualImage
              alt={`${title} visual 1`}
              className="max-h-[82%] w-auto object-contain opacity-90 drop-shadow-[0_16px_30px_rgba(0,0,0,0.45)]"
              src={visuals[0]}
            />
          </div>
          {visuals[1] ? (
            <div className="absolute left-[30%] top-[16%] flex h-[68%] w-[32%] items-center justify-center rounded-[1.2rem] border border-white/10 bg-white/[0.05] p-2 backdrop-blur">
              <VisualImage alt={`${title} visual 2`} className="max-h-full w-auto object-contain opacity-90" src={visuals[1]} />
            </div>
          ) : null}
          {visuals[2] ? (
            <div className="absolute bottom-2 right-3 flex h-[58%] w-[30%] items-center justify-center rounded-[1.2rem] border border-white/10 bg-white/[0.05] p-2 backdrop-blur">
              <VisualImage alt={`${title} visual 3`} className="max-h-full w-auto object-contain opacity-90" src={visuals[2]} />
            </div>
          ) : null}
        </>
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-3 text-slate-400">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-cyan-200">
            <Layers3 className="h-5 w-5" />
          </div>
          <div className="text-xs uppercase tracking-[0.22em] text-slate-500">Category visual</div>
        </div>
      )}
      <div className="absolute left-4 top-4 rounded-full border border-white/10 bg-slate-950/55 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-slate-200 backdrop-blur">
        Category
      </div>
    </div>
  );
}

export function VendorLogoTile({
  vendor,
  size = "md",
}: {
  vendor: Vendor;
  size?: "sm" | "md";
}) {
  const candidates = useMemo(
    () => getVendorLogoCandidates(vendor.websiteUrl, vendor.logoUrl),
    [vendor.logoUrl, vendor.websiteUrl],
  );
  const [candidateIndex, setCandidateIndex] = useState(0);
  const activeLogo = candidates[candidateIndex];
  const dimension = size === "sm" ? "h-14 w-14 rounded-2xl" : "h-16 w-16 rounded-2xl";
  const isAlgoRx = vendor.slug === "algorx";
  const brandTileStyles: Record<string, { tile?: string; image?: string }> = {
    algorx: {
      tile: "bg-[#0b0b0b]",
      image: size === "sm" ? "p-2 object-contain" : "p-2.5 object-contain",
    },
    "alpha-biomed-labs": {
      tile: "bg-white",
      image:
        size === "sm"
          ? "p-2 object-contain scale-[1.1]"
          : "p-2.5 object-contain scale-[1.14]",
    },
    activepharm: {
      tile: "bg-white",
      image:
        size === "sm"
          ? "p-1.5 object-contain scale-[1.22]"
          : "p-2 object-contain scale-[1.28]",
    },
    injectify: {
      tile: "bg-white",
      image:
        size === "sm"
          ? "p-1.5 object-contain scale-[1.18]"
          : "p-2 object-contain scale-[1.24]",
    },
    kits4less: {
      image: size === "sm" ? "p-1.5 object-contain scale-[1.28]" : "p-2 object-contain scale-[1.34]",
    },
    "strate-labs": {
      image: size === "sm" ? "p-1 object-contain scale-[1.12]" : "p-1.5 object-contain scale-[1.16]",
    },
    moglabs: {
      image: size === "sm" ? "p-2 object-contain object-center translate-x-[1px]" : "p-2.5 object-contain object-center translate-x-[1px]",
    },
  };
  const brandStyle = brandTileStyles[vendor.slug];
  const imageClassName =
    brandStyle?.image ?? (size === "sm" ? "p-2.5 object-contain" : "p-3 object-contain");

  return (
    <div
      className={cn(
        "flex items-center justify-center overflow-hidden border border-white/10",
        brandStyle?.tile ?? (isAlgoRx ? "bg-[#0b0b0b]" : "bg-white"),
        dimension,
      )}
    >
      {activeLogo ? (
        <img
          alt={`${vendor.name} logo`}
          className={cn("h-full w-full transition", imageClassName)}
          onError={() => {
            if (candidateIndex < candidates.length - 1) setCandidateIndex((value) => value + 1);
          }}
          src={activeLogo}
        />
      ) : (
        <div className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-900">
          {vendor.name
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0])
            .join("")}
        </div>
      )}
    </div>
  );
}

export function PeptideCard({
  peptide,
  preview,
}: {
  peptide: PeptideCompound;
  preview?: PeptidePresentation;
}) {
  const category =
    preview?.categoryName ?? peptide.quickFacts.find((fact) => fact.label === "Category")?.value;
  const administration =
    preview?.administrationLabel ??
    peptide.quickFacts.find((fact) => fact.label === "Administration")?.value ??
    peptide.doseGuides?.[0]?.administrationMethod.name;
  const molecularMass = peptide.chemicalProfile?.molecularMass;
  const chemicalFormula = peptide.chemicalProfile?.chemicalFormula;
  const requiresVendorContext = requiresVendorContextForPeptideSlug(peptide.slug);
  const vendorContextMode = preview?.coverage
    ? getPeptideVendorContextMode(peptide, preview.coverage)
    : requiresVendorContext
      ? "missing"
      : "not-applicable";
  const footer =
    preview?.primaryVendor || molecularMass || chemicalFormula
      ? [
          preview?.primaryVendor?.name,
          cleanDisplayText(preview?.primaryProduct?.weight),
          molecularMass || chemicalFormula,
        ]
          .filter(Boolean)
          .join(" / ")
      : vendorContextMode === "inherited-context" && preview?.vendorContextCount
        ? `${preview.vendorContextCount} vendor-context profiles / ${peptide.sourceIds.length} linked origins`
      : `${peptide.sourceIds.length} linked origins`;
  const imageUrl = preview?.displayImageUrl;
  const coverage = preview?.coverage;
  const sourceTier = preview?.primaryProduct
    ? getVendorProductSourceTier(
        preview.primaryProduct.importMeta?.sourceSite,
        preview.primaryProduct.productUrl,
      )
    : "fallback";
  const chips = [
    ...(category ? [category] : []),
    ...(administration ? [administration] : []),
    ...(coverage?.hasDirectVendorProducts && preview?.primaryVendor ? [preview.primaryVendor.name] : []),
  ].slice(0, 3);

  return (
    <Link to={`/peptides/${peptide.slug}`}>
      <Card className="group h-full overflow-hidden p-0 transition hover:-translate-y-1 hover:bg-white/[0.07]">
        <div className="relative h-44 overflow-hidden border-b border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.18),transparent_50%),linear-gradient(180deg,rgba(5,10,20,0.3),rgba(5,10,20,0.92))]">
          {imageUrl ? (
            <img
              alt={`${peptide.name} visual`}
              className={cn(
                "h-full w-full transition duration-300 group-hover:scale-[1.03]",
                preview?.displayImageKind === "product" ? "object-contain p-4" : "object-contain p-6 opacity-90",
              )}
              src={imageUrl}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-slate-400">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-cyan-200">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="text-xs uppercase tracking-[0.22em] text-slate-500">
                No public image
              </div>
            </div>
          )}
          <div className="absolute left-4 top-4 flex flex-wrap gap-2">
            {chips.map((chip, index) => (
              <Badge key={`${chip}-${index}`} variant={index === 0 ? "default" : "muted"}>
                {chip}
              </Badge>
            ))}
          </div>
          {preview?.displayImageKind === "product" ? (
            <div
              className={cn(
                "absolute bottom-4 right-4 rounded-2xl px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em]",
                sourceTier === "legacy-exact"
                  ? "border border-amber-400/20 bg-amber-400/10 text-amber-100"
                  : sourceTier === "fallback"
                    ? "border border-rose-400/20 bg-rose-400/10 text-rose-100"
                  : "border border-emerald-400/20 bg-emerald-400/10 text-emerald-100",
              )}
            >
              {sourceTier === "legacy-exact"
                ? "Legacy vendor image"
                : sourceTier === "fallback"
                  ? "Fallback vendor image"
                  : "Vendor image"}
            </div>
          ) : null}
        </div>
        <div className="relative space-y-4 p-5">
          <div className="absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/30 to-transparent" />
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2">
              <div className="eyebrow">{peptide.aliases[0] || "Compound"}</div>
              <h3 className="text-xl font-semibold text-white">{peptide.name}</h3>
            </div>
            <div className={TILE_ICON_BASE}>
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <p className="text-sm leading-6 text-slate-300">{truncate(peptide.summary, 150)}</p>
          {coverage ? (
            <div className="grid grid-cols-2 gap-2 text-xs uppercase tracking-[0.14em]">
              <div
                className={cn(
                  "rounded-2xl border px-3 py-2",
                  vendorContextMode === "direct-product"
                    ? coverage.hasDirectExactVendorCoverage
                      ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-100"
                      : "border-cyan-400/20 bg-cyan-400/10 text-cyan-100"
                    : vendorContextMode === "inherited-context"
                      ? "border-sky-400/20 bg-sky-400/10 text-sky-100"
                      : vendorContextMode === "not-applicable"
                        ? "border-amber-400/20 bg-amber-400/10 text-amber-100"
                        : "border-white/10 bg-white/[0.03] text-slate-400",
                )}
              >
                <PackageCheck className="mb-1 h-3.5 w-3.5" />
                {getPeptideVendorContextLabel(vendorContextMode)}
              </div>
              <div
                className={cn(
                  "rounded-2xl border px-3 py-2",
                  coverage.hasDoseGuides
                    ? "border-cyan-400/20 bg-cyan-400/10 text-cyan-100"
                    : "border-white/10 bg-white/[0.03] text-slate-400",
                )}
              >
                <FlaskConical className="mb-1 h-3.5 w-3.5" />
                {coverage.hasDoseGuides ? "Dose guide" : "No guide"}
              </div>
            </div>
          ) : null}
          <div className="border-t border-white/10 pt-4 text-xs uppercase tracking-[0.18em] text-slate-500">
            {footer}
          </div>
        </div>
      </Card>
    </Link>
  );
}

export function VendorCard({
  vendor,
  summary,
}: {
  vendor: Vendor;
  summary?: VendorCoverageSummary;
}) {
  const freshness = getVendorFreshnessSummary(vendor);
  const freshnessValue =
    freshness.status === "recent"
      ? "Fresh"
      : freshness.status === "aging"
        ? "Aging"
        : freshness.status === "stale"
          ? "Stale"
          : "Unknown";
  const freshnessTone =
    freshness.status === "recent"
      ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-100"
      : freshness.status === "aging"
        ? "border-amber-400/20 bg-amber-400/10 text-amber-100"
        : freshness.status === "stale"
          ? "border-rose-400/20 bg-rose-400/10 text-rose-100"
          : "border-white/10 bg-white/[0.03] text-slate-400";
  const values = Object.values(vendor.ratings).filter(
    (value): value is number => typeof value === "number",
  );
  const average = values.length
    ? (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)
    : "N/A";
  const hasMappedProducts = Boolean(summary?.totalProducts);
  const adjacentExtras =
    Number(vendor.importMeta?.attributes?.importedSupportProducts ?? 0) +
    Number(vendor.importMeta?.attributes?.importedExosomeProducts ?? 0);
  const transparencyLabel = hasMappedProducts
    ? summary?.exactProductsWithCoa
      ? "Strong transparency"
      : summary?.productsWithCoa || summary?.productsWithPurity
        ? "Partial transparency"
        : "Shelf mapped"
    : vendor.sourceId
      ? "Catalog profile"
      : "Vendor profile";
  const footer = summary
    ? hasMappedProducts
      ? `${summary.totalProducts} products / ${summary.exactProductsWithCoa} exact + COA / ${summary.productsWithPurity} purity listed`
      : `Source-backed profile / ${average}/5 avg`
    : `${vendor.peptideCount} peptides / ${average}/5 avg`;
  const chips = [
    ...vendor.categories.slice(0, 2),
    transparencyLabel,
    ...(hasMappedProducts && summary?.productsWithCoa ? [`${summary.productsWithCoa} COAs`] : []),
    ...(hasMappedProducts && summary?.productsWithPurity ? [`${summary.productsWithPurity} purity`] : []),
    ...(adjacentExtras ? [`${adjacentExtras} support extras`] : []),
    ...(!hasMappedProducts && vendor.sourceId ? ["Import QA pending"] : []),
    ...vendor.couponCodes.slice(0, 1),
  ];
  const summaryStats = hasMappedProducts
    ? [
        { label: "Mapped", value: String(summary?.totalProducts ?? 0) },
        { label: "COA", value: String(summary?.productsWithCoa ?? 0) },
        { label: "Freshness", value: freshnessValue },
      ]
    : [
        { label: "Profile", value: vendor.sourceId ? "Tracked" : "Basic" },
        { label: "Site", value: vendor.websiteUrl ? "Public" : "None" },
        { label: "Freshness", value: freshnessValue },
      ];

  return (
    <Link to={`/vendors/${vendor.slug}`}>
      <Card className={cn(TILE_CARD_BASE, "space-y-4 p-5")}>
        <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
        <div className="absolute right-[-20%] top-[-18%] h-32 w-32 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15" />
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <VendorLogoTile size="sm" vendor={vendor} />
            <div className="space-y-2">
              <div className="eyebrow">Vendor</div>
              <h3 className="text-lg font-semibold text-white">{vendor.name}</h3>
            </div>
          </div>
          <div className={TILE_ICON_BASE}>
            <Database className="h-4 w-4" />
          </div>
        </div>
        <p className="text-sm leading-6 text-slate-300">{truncate(vendor.shortDescription, 170)}</p>
        <div className="grid grid-cols-3 gap-2 text-[11px] uppercase tracking-[0.16em] text-slate-500">
          {summaryStats.map((item) => (
            <div className="rounded-2xl border border-white/10 bg-black/20 px-3 py-2" key={item.label}>
              <div>{item.label}</div>
              <div className="mt-1 text-sm font-medium tracking-normal text-white">{item.value}</div>
            </div>
          ))}
        </div>
        {chips.length ? (
          <div className="flex flex-wrap gap-2">
            {chips.slice(0, 4).map((chip) => (
              <Badge key={chip} variant="muted">
                {chip}
              </Badge>
            ))}
          </div>
        ) : null}
        <div className={cn("rounded-2xl border px-3 py-2 text-[11px] uppercase tracking-[0.16em]", freshnessTone)}>
          <div>{freshness.label}</div>
          <div className="mt-1 text-sm font-medium normal-case tracking-normal text-white">
            {formatVendorFreshnessDate(freshness.anchor)}
          </div>
        </div>
        <div className="border-t border-white/10 pt-4 text-xs uppercase tracking-[0.18em] text-slate-500">
          {footer}
        </div>
      </Card>
    </Link>
  );
}

export function TopicCard({
  topic,
  linkedCount,
}: {
  topic: Topic;
  linkedCount?: number;
}) {
  return (
    <CardLink
      to={getTopicDestinationPath(topic.slug)}
      title={topic.name}
      subtitle="Topic"
      description={topic.description}
      chips={topic.tags}
      footer={`${linkedCount ?? topic.relatedPeptideIds.length} linked compounds`}
      icon={<Radar className="h-4 w-4" />}
      metaLabel="Browse angle"
      variant="topic"
    />
  );
}

export function CategoryCard({
  category,
  count,
  imageUrls,
  highlights,
}: {
  category: Category;
  count: number;
  imageUrls?: string[];
  highlights?: string[];
}) {
  return (
    <Link to={`/categories/${category.slug}`}>
      <Card
        className={cn(
          TILE_CARD_BASE,
          "space-y-4 p-4",
          "bg-gradient-to-br",
          category.color,
        )}
      >
        <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
        <div className="absolute right-[-18%] top-[-16%] h-32 w-32 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15" />
        <CategoryVisual imageUrls={imageUrls} title={category.name} />
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2">
              <div className="eyebrow">Category</div>
              <h3 className="text-lg font-semibold text-white">{category.name}</h3>
            </div>
            <div className={TILE_ICON_BASE}>
              <Layers3 className="h-4 w-4" />
            </div>
          </div>
          <p className="text-sm leading-6 text-slate-300">{truncate(category.description, 170)}</p>
          <div className="flex flex-wrap gap-2">
            {(highlights ?? []).slice(0, 3).map((highlight) => (
              <Badge key={highlight} variant="muted">
                {highlight}
              </Badge>
            ))}
            <Badge variant="muted">{count} entities</Badge>
            {category.featured ? <Badge variant="default">Featured</Badge> : null}
          </div>
          <div className="border-t border-white/10 pt-4 text-xs uppercase tracking-[0.18em] text-slate-500">
            {category.featured ? "Featured cluster" : "Category"}
          </div>
        </div>
      </Card>
    </Link>
  );
}

export function SourceCard({
  source,
  counts,
}: {
  source: Source;
  counts: {
    articles: number;
    documents: number;
    transcripts: number;
    compounds: number;
    importedRecords?: number;
    citationChunks?: number;
    importedPacks?: number;
    packThemes?: number;
  };
}) {
  const linkedRecords = counts.articles + counts.documents + counts.transcripts;
  const chips = [
    ...source.contentModes.slice(0, 2),
    source.evidenceStyle,
    ...(counts.importedRecords ? [`${counts.importedRecords} imported`] : []),
    ...(counts.importedPacks ? [`${counts.importedPacks} reading lanes`] : []),
    ...(counts.citationChunks ? [`${counts.citationChunks} citations`] : []),
  ].slice(0, 5);

  return (
    <CardLink
      to={`/internal/sources/${source.slug}`}
      title={source.name}
      subtitle={source.type}
      description={source.shortDescription}
      chips={chips}
      footer={
        counts.packThemes
          ? `${linkedRecords} linked records / ${counts.compounds} compounds / ${counts.packThemes} lane themes`
          : `${linkedRecords} linked records / ${counts.compounds} compounds`
      }
      icon={<Database className="h-4 w-4" />}
      metaLabel="Source profile"
      variant="source"
    />
  );
}

export function ArticleCard({ article }: { article: Article }) {
  const importAttributes = article.importMeta?.attributes ?? {};
  const packLabel = article.importMeta?.packLabel;
  const chips = [
    ...(article.importMeta ? ["Imported"] : []),
    ...(packLabel ? [packLabel] : []),
    ...(importAttributes.PMID ? ["PMID"] : []),
    ...(importAttributes.DOI ? ["DOI"] : []),
    ...article.tags.slice(0, 3),
    ...(article.relatedPeptideIds.length ? [`${article.relatedPeptideIds.length} linked compounds`] : []),
  ].slice(0, 5);

  return (
    <CardLink
      to={`/articles/${article.slug}`}
      title={article.title}
      subtitle={`${article.sourceSite} / ${formatDate(article.publishedAt)}`}
      description={article.summary}
      chips={chips}
      footer={article.importMeta?.notes || packLabel || article.author}
      icon={<FileText className="h-4 w-4" />}
      metaLabel={importAttributes.PMID ? "Study-linked reading" : "Article reading"}
      variant="article"
    />
  );
}

export function DocumentCard({ document }: { document: Document }) {
  const packLabel = document.importMeta?.packLabel;
  const chips = [
    ...(document.importMeta ? ["Imported"] : []),
    ...(packLabel ? [packLabel] : []),
    ...document.tags.slice(0, 3),
  ].slice(0, 5);

  return (
    <CardLink
      to={`/documents/${document.slug}`}
      title={document.title}
      subtitle={document.fileName}
      description={document.summary}
      chips={chips}
      footer={
        document.importMeta?.notes ||
        packLabel ||
        (document.pageCount ? `${document.pageCount} pages` : document.mimeType)
      }
      icon={<FileText className="h-4 w-4" />}
      metaLabel={document.pageCount ? `${document.pageCount} page document` : "Reference document"}
      variant="document"
    />
  );
}

export function TranscriptCard({ transcript }: { transcript: Transcript }) {
  const packLabel = transcript.importMeta?.packLabel;
  const chips = [
    ...(packLabel ? [packLabel] : []),
    ...transcript.tags.slice(0, 3),
    ...(transcript.relatedPeptideIds.length ? [`${transcript.relatedPeptideIds.length} linked compounds`] : []),
  ].slice(0, 5);

  return (
    <CardLink
      to={`/transcripts/${transcript.slug}`}
      title={transcript.title}
      subtitle={`${transcript.channelName} / ${formatDate(transcript.publishedAt)}`}
      description={transcript.summary}
      chips={chips}
      footer={transcript.importMeta?.notes || packLabel || transcript.platform}
      icon={<PlayCircle className="h-4 w-4" />}
      metaLabel={transcript.channelName ? `${transcript.channelName} transcript` : "Transcript reading"}
      variant="transcript"
    />
  );
}
