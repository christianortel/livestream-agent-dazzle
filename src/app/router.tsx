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
const InternalActivityPage = lazy(() =>
  import("@/features/internal/internal-activity-page").then((module) => ({
    default: module.InternalActivityPage,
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
        { path: "sources", element: <LegacyInternalRedirect from="sources" to="/internal/sources" /> },
        { path: "sources/:slug", element: <LegacyInternalRedirect from="sources" to="/internal/sources" /> },
        { path: "internal/sources", element: withSuspense(<SourcesPage />) },
        { path: "internal/sources/:slug", element: withSuspense(<SourceDetailPage />) },
        { path: "articles", element: withSuspense(<ArticlesPage />) },
        { path: "articles/:slug", element: withSuspense(<ArticleDetailPage />) },
        { path: "documents", element: withSuspense(<DocumentsPage />) },
        { path: "documents/:slug", element: withSuspense(<DocumentDetailPage />) },
        { path: "internal/documents", element: withSuspense(<DocumentsPage />) },
        { path: "internal/documents/:slug", element: withSuspense(<DocumentDetailPage />) },
        { path: "packs", element: <LegacyInternalRedirect from="packs" to="/internal/collections" /> },
        { path: "packs/:packId", element: <LegacyInternalRedirect from="packs" to="/internal/collections" /> },
        { path: "internal/collections", element: withSuspense(<PacksPage />) },
        { path: "internal/collections/:packId", element: withSuspense(<PackDetailPage />) },
        { path: "transcripts", element: withSuspense(<TranscriptsPage />) },
        { path: "transcripts/:slug", element: withSuspense(<TranscriptDetailPage />) },
        { path: "calculator", element: withSuspense(<CalculatorPage />) },
        { path: "assistant", element: withSuspense(<AssistantPage />) },
        { path: "internal", element: withSuspense(<InternalPage />) },
        { path: "internal/ingestion", element: withSuspense(<InternalIngestionPage />) },
        { path: "internal/freshness", element: withSuspense(<InternalFreshnessPage />) },
        { path: "internal/activity", element: withSuspense(<InternalActivityPage />) },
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
