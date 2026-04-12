import { Suspense, lazy, type ReactElement } from "react";
import { Navigate, useLocation, useRoutes } from "react-router-dom";
import { AppShell } from "@/components/app-shell";

const LandingPage = lazy(() =>
  import("@/features/landing/landing-page").then((module) => ({ default: module.LandingPage })),
);
const HomePage = lazy(() =>
  import("@/features/home/home-page").then((module) => ({ default: module.HomePage })),
);
const ResearchPage = lazy(() =>
  import("@/features/research/research-page").then((module) => ({ default: module.ResearchPage })),
);
const PeptidesPage = lazy(() =>
  import("@/features/peptides/peptides-pages").then((module) => ({ default: module.PeptidesPage })),
);
const PeptideDetailPage = lazy(() =>
  import("@/features/peptides/peptides-pages").then((module) => ({ default: module.PeptideDetailPage })),
);
const VendorsPage = lazy(() =>
  import("@/features/vendors/vendors-pages").then((module) => ({ default: module.VendorsPage })),
);
const VendorDetailPage = lazy(() =>
  import("@/features/vendors/vendors-pages").then((module) => ({ default: module.VendorDetailPage })),
);
const CategoriesPage = lazy(() =>
  import("@/features/categories/categories-pages").then((module) => ({ default: module.CategoriesPage })),
);
const CategoryDetailPage = lazy(() =>
  import("@/features/categories/categories-pages").then((module) => ({ default: module.CategoryDetailPage })),
);
const TopicsPage = lazy(() =>
  import("@/features/topics/topics-pages").then((module) => ({ default: module.TopicsPage })),
);
const TopicDetailPage = lazy(() =>
  import("@/features/topics/topics-pages").then((module) => ({ default: module.TopicDetailPage })),
);
const SourcesPage = lazy(() =>
  import("@/features/sources/sources-pages").then((module) => ({ default: module.SourcesPage })),
);
const SourceDetailPage = lazy(() =>
  import("@/features/sources/sources-pages").then((module) => ({ default: module.SourceDetailPage })),
);
const ArticlesPage = lazy(() =>
  import("@/features/articles/articles-pages").then((module) => ({ default: module.ArticlesPage })),
);
const ArticleDetailPage = lazy(() =>
  import("@/features/articles/articles-pages").then((module) => ({ default: module.ArticleDetailPage })),
);
const DocumentsPage = lazy(() =>
  import("@/features/documents/documents-pages").then((module) => ({ default: module.DocumentsPage })),
);
const DocumentDetailPage = lazy(() =>
  import("@/features/documents/documents-pages").then((module) => ({ default: module.DocumentDetailPage })),
);
const PacksPage = lazy(() =>
  import("@/features/packs/packs-page").then((module) => ({ default: module.PacksPage })),
);
const PackDetailPage = lazy(() =>
  import("@/features/packs/packs-page").then((module) => ({ default: module.PackDetailPage })),
);
const TranscriptsPage = lazy(() =>
  import("@/features/transcripts/transcripts-pages").then((module) => ({ default: module.TranscriptsPage })),
);
const TranscriptDetailPage = lazy(() =>
  import("@/features/transcripts/transcripts-pages").then((module) => ({ default: module.TranscriptDetailPage })),
);
const CalculatorPage = lazy(() =>
  import("@/features/calculator/calculator-page").then((module) => ({ default: module.CalculatorPage })),
);
const BloodworkPage = lazy(() =>
  import("@/features/bloodwork/bloodwork-page").then((module) => ({ default: module.BloodworkPage })),
);
const MetabolicPage = lazy(() =>
  import("@/features/metabolic/metabolic-page").then((module) => ({ default: module.MetabolicPage })),
);
const InsulinPage = lazy(() =>
  import("@/features/insulin/insulin-page").then((module) => ({ default: module.InsulinPage })),
);
const EndocrinePage = lazy(() =>
  import("@/features/endocrine/endocrine-page").then((module) => ({ default: module.EndocrinePage })),
);
const EstrogenPage = lazy(() =>
  import("@/features/estrogen/estrogen-page").then((module) => ({ default: module.EstrogenPage })),
);
const RecoveryPage = lazy(() =>
  import("@/features/recovery/recovery-page").then((module) => ({ default: module.RecoveryPage })),
);
const LongevityPage = lazy(() =>
  import("@/features/longevity/longevity-page").then((module) => ({ default: module.LongevityPage })),
);
const CognitionPage = lazy(() =>
  import("@/features/cognition/cognition-page").then((module) => ({ default: module.CognitionPage })),
);
const NootropicsPage = lazy(() =>
  import("@/features/nootropics/nootropics-page").then((module) => ({
    default: module.NootropicsPage,
  })),
);
const GhAxisPage = lazy(() =>
  import("@/features/gh-axis/gh-axis-page").then((module) => ({ default: module.GhAxisPage })),
);
const AppearancePage = lazy(() =>
  import("@/features/appearance/appearance-page").then((module) => ({ default: module.AppearancePage })),
);
const SexualHealthPage = lazy(() =>
  import("@/features/sexual-health/sexual-health-page").then((module) => ({ default: module.SexualHealthPage })),
);
const PedEducationPage = lazy(() =>
  import("@/features/ped-education/ped-education-page").then((module) => ({ default: module.PedEducationPage })),
);
const TrainingPage = lazy(() =>
  import("@/features/training/training-page").then((module) => ({ default: module.TrainingPage })),
);
const AnabolicPage = lazy(() =>
  import("@/features/anabolic/anabolic-page").then((module) => ({ default: module.AnabolicPage })),
);
const ImmunePage = lazy(() =>
  import("@/features/immune/immune-page").then((module) => ({ default: module.ImmunePage })),
);
const SleepStressPage = lazy(() =>
  import("@/features/sleep-stress/sleep-stress-page").then((module) => ({
    default: module.SleepStressPage,
  })),
);
const ThyroidPage = lazy(() =>
  import("@/features/thyroid/thyroid-page").then((module) => ({ default: module.ThyroidPage })),
);
const GutInflammationPage = lazy(() =>
  import("@/features/gut-inflammation/gut-inflammation-page").then((module) => ({
    default: module.GutInflammationPage,
  })),
);
const FertilityPage = lazy(() =>
  import("@/features/fertility/fertility-page").then((module) => ({
    default: module.FertilityPage,
  })),
);
const DietPhasePage = lazy(() =>
  import("@/features/diet-phase/diet-phase-page").then((module) => ({
    default: module.DietPhasePage,
  })),
);
const PharmacologyPage = lazy(() =>
  import("@/features/pharmacology/pharmacology-page").then((module) => ({
    default: module.PharmacologyPage,
  })),
);
const AssistantPage = lazy(() =>
  import("@/features/assistant/assistant-page").then((module) => ({ default: module.AssistantPage })),
);
const InternalPage = lazy(() =>
  import("@/features/internal/internal-page").then((module) => ({ default: module.InternalPage })),
);
const InternalIngestionPage = lazy(() =>
  import("@/features/internal/internal-ingestion-page").then((module) => ({
    default: module.InternalIngestionPage,
  })),
);
const InternalFreshnessPage = lazy(() =>
  import("@/features/internal/internal-freshness-page").then((module) => ({
    default: module.InternalFreshnessPage,
  })),
);
const InternalEvidencePage = lazy(() =>
  import("@/features/internal/internal-evidence-page").then((module) => ({
    default: module.InternalEvidencePage,
  })),
);
const InternalActivityPage = lazy(() =>
  import("@/features/internal/internal-activity-page").then((module) => ({
    default: module.InternalActivityPage,
  })),
);
const StreamBotPage = lazy(() =>
  import("@/features/internal/stream-bot-page").then((module) => ({
    default: module.StreamBotPage,
  })),
);
const FavoritesPage = lazy(() =>
  import("@/features/favorites/favorites-page").then((module) => ({ default: module.FavoritesPage })),
);
const NotesPage = lazy(() =>
  import("@/features/notes/notes-page").then((module) => ({ default: module.NotesPage })),
);
const SavedPage = lazy(() =>
  import("@/features/saved/saved-page").then((module) => ({ default: module.SavedPage })),
);
const ComparePage = lazy(() =>
  import("@/features/compare/compare-page").then((module) => ({ default: module.ComparePage })),
);
const QualityPage = lazy(() =>
  import("@/features/quality/quality-page").then((module) => ({ default: module.QualityPage })),
);

function RouteFallback() {
  return (
    <div className="panel flex min-h-[40vh] items-center justify-center p-6">
      <div className="space-y-3 text-center">
        <div className="eyebrow">Loading</div>
        <div className="text-sm text-slate-400">Preparing this page.</div>
      </div>
    </div>
  );
}

function withSuspense(element: ReactElement) {
  return <Suspense fallback={<RouteFallback />}>{element}</Suspense>;
}

function LegacyInternalRedirect({
  from,
  to,
}: {
  from: string;
  to: string;
}) {
  const location = useLocation();
  const nextPath = location.pathname.replace(new RegExp(`^/${from}(?=/|$)`), to);
  return <Navigate replace to={`${nextPath}${location.search}${location.hash}`} />;
}

function LegacyResearchRedirect() {
  const location = useLocation();
  return <Navigate replace to={`/research${location.search}${location.hash}`} />;
}

export function RouterProvider() {
  return useRoutes([
    {
      path: "/",
      element: <AppShell />,
      children: [
        { index: true, element: withSuspense(<LandingPage />) },
        { path: "home", element: withSuspense(<HomePage />) },
        { path: "research", element: withSuspense(<ResearchPage />) },
        { path: "peptides", element: withSuspense(<PeptidesPage />) },
        { path: "peptides/:slug", element: withSuspense(<PeptideDetailPage />) },
        { path: "vendors", element: withSuspense(<VendorsPage />) },
        { path: "vendors/:slug", element: withSuspense(<VendorDetailPage />) },
        { path: "categories", element: withSuspense(<CategoriesPage />) },
        { path: "categories/:slug", element: withSuspense(<CategoryDetailPage />) },
        { path: "topics", element: withSuspense(<TopicsPage />) },
        { path: "topics/:slug", element: withSuspense(<TopicDetailPage />) },
        { path: "sources", element: <LegacyResearchRedirect /> },
        { path: "sources/:slug", element: <LegacyResearchRedirect /> },
        { path: "internal/sources", element: withSuspense(<SourcesPage />) },
        { path: "internal/sources/:slug", element: withSuspense(<SourceDetailPage />) },
        { path: "articles", element: withSuspense(<ArticlesPage />) },
        { path: "articles/:slug", element: withSuspense(<ArticleDetailPage />) },
        { path: "documents", element: withSuspense(<DocumentsPage />) },
        { path: "documents/:slug", element: withSuspense(<DocumentDetailPage />) },
        { path: "internal/documents", element: withSuspense(<DocumentsPage />) },
        { path: "internal/documents/:slug", element: withSuspense(<DocumentDetailPage />) },
        { path: "packs", element: <LegacyResearchRedirect /> },
        { path: "packs/:packId", element: <LegacyResearchRedirect /> },
        { path: "internal/collections", element: withSuspense(<PacksPage />) },
        { path: "internal/collections/:packId", element: withSuspense(<PackDetailPage />) },
        { path: "transcripts", element: withSuspense(<TranscriptsPage />) },
        { path: "transcripts/:slug", element: withSuspense(<TranscriptDetailPage />) },
        { path: "calculator", element: withSuspense(<CalculatorPage />) },
        { path: "bloodwork", element: withSuspense(<BloodworkPage />) },
        { path: "metabolic", element: withSuspense(<MetabolicPage />) },
        { path: "insulin", element: withSuspense(<InsulinPage />) },
        { path: "endocrine", element: withSuspense(<EndocrinePage />) },
        { path: "estrogen", element: withSuspense(<EstrogenPage />) },
        { path: "recovery", element: withSuspense(<RecoveryPage />) },
        { path: "longevity", element: withSuspense(<LongevityPage />) },
        { path: "cognition", element: withSuspense(<CognitionPage />) },
        { path: "nootropics", element: withSuspense(<NootropicsPage />) },
        { path: "gh-axis", element: withSuspense(<GhAxisPage />) },
        { path: "appearance", element: withSuspense(<AppearancePage />) },
        { path: "sexual-health", element: withSuspense(<SexualHealthPage />) },
        { path: "ped-education", element: withSuspense(<PedEducationPage />) },
        { path: "training", element: withSuspense(<TrainingPage />) },
        { path: "anabolic", element: withSuspense(<AnabolicPage />) },
        { path: "immune", element: withSuspense(<ImmunePage />) },
        { path: "sleep-stress", element: withSuspense(<SleepStressPage />) },
        { path: "thyroid", element: withSuspense(<ThyroidPage />) },
        { path: "gut-inflammation", element: withSuspense(<GutInflammationPage />) },
        { path: "fertility", element: withSuspense(<FertilityPage />) },
        { path: "diet-phase", element: withSuspense(<DietPhasePage />) },
        { path: "pharmacology", element: withSuspense(<PharmacologyPage />) },
        { path: "assistant", element: withSuspense(<AssistantPage />) },
        { path: "internal", element: withSuspense(<InternalPage />) },
        { path: "internal/ingestion", element: withSuspense(<InternalIngestionPage />) },
        { path: "internal/freshness", element: withSuspense(<InternalFreshnessPage />) },
        { path: "internal/evidence", element: withSuspense(<InternalEvidencePage />) },
        { path: "internal/activity", element: withSuspense(<InternalActivityPage />) },
        { path: "internal/stream-bot", element: withSuspense(<StreamBotPage />) },
        { path: "saved", element: <LegacyInternalRedirect from="saved" to="/internal/saved" /> },
        { path: "internal/saved", element: withSuspense(<SavedPage />) },
        { path: "favorites", element: <LegacyInternalRedirect from="favorites" to="/internal/favorites" /> },
        { path: "internal/favorites", element: withSuspense(<FavoritesPage />) },
        { path: "notes", element: <LegacyInternalRedirect from="notes" to="/internal/notes" /> },
        { path: "internal/notes", element: withSuspense(<NotesPage />) },
        { path: "quality", element: <LegacyInternalRedirect from="quality" to="/internal/quality" /> },
        { path: "internal/quality", element: withSuspense(<QualityPage />) },
        { path: "compare", element: withSuspense(<ComparePage />) },
      ],
    },
  ]);
}
