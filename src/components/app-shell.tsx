import { lazy, Suspense, useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { TopNav } from "@/components/top-nav";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useSeedData } from "@/hooks/use-seed-data";
import { useUiStore } from "@/store/use-ui-store";

const CommandPalette = lazy(() =>
  import("@/components/command-palette").then((module) => ({ default: module.CommandPalette })),
);

function isPrivateHost(hostname: string) {
  if (!hostname) return false;
  if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1") return true;
  if (hostname.endsWith(".local")) return true;
  if (/^10\.\d+\.\d+\.\d+$/.test(hostname)) return true;
  if (/^192\.168\.\d+\.\d+$/.test(hostname)) return true;
  const match = hostname.match(/^172\.(\d+)\.\d+\.\d+$/);
  return match ? Number(match[1]) >= 16 && Number(match[1]) <= 31 : false;
}

export function AppShell() {
  const location = useLocation();
  const theme = useAppTheme();
  const { isReady: isSeedReady } = useSeedData();
  const isCommandPaletteOpen = useUiStore((state) => state.isCommandPaletteOpen);
  const setCommandPaletteOpen = useUiStore((state) => state.setCommandPaletteOpen);
  const isLandingRoute = location.pathname === "/";
  const internalPrefixes = [
    "/internal",
    "/favorites",
    "/notes",
    "/saved",
    "/sources",
    "/packs",
    "/quality",
  ];
  const isInternalLikeRoute = internalPrefixes.some(
    (prefix) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`),
  );
  const hostname = typeof window === "undefined" ? "" : window.location.hostname;
  const shouldBlockInternalRoute = isInternalLikeRoute && !isPrivateHost(hostname);

  useEffect(() => {
    function onKeydown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandPaletteOpen(!isCommandPaletteOpen);
      }
      if (event.key === "Escape") {
        setCommandPaletteOpen(false);
      }
    }

    window.addEventListener("keydown", onKeydown);
    return () => window.removeEventListener("keydown", onKeydown);
  }, [isCommandPaletteOpen, setCommandPaletteOpen]);

  useEffect(() => {
    const robotsValue = isInternalLikeRoute ? "noindex,nofollow" : "index,follow";
    let robotsMeta = document.querySelector('meta[name="robots"]');

    if (!robotsMeta) {
      robotsMeta = document.createElement("meta");
      robotsMeta.setAttribute("name", "robots");
      document.head.appendChild(robotsMeta);
    }

    robotsMeta.setAttribute("content", robotsValue);
  }, [location.pathname]);

  return (
    <div className="min-h-screen overflow-x-hidden">
      {isLandingRoute ? null : isInternalLikeRoute ? (
        <header className="border-b border-white/10 bg-[#07111d]/95 backdrop-blur">
          <div className="container flex flex-wrap items-center justify-between gap-3 !px-4 py-4 sm:!px-6">
            <div className="min-w-0">
              <div className="eyebrow">Internal tools</div>
              <div className="text-sm font-semibold text-white">Operator surface</div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Link
                className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 text-slate-200 transition hover:bg-white/[0.08]"
                to="/internal"
              >
                Internal hub
              </Link>
              <Link
                className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 text-slate-200 transition hover:bg-white/[0.08]"
                to="/home"
              >
                Back to public site
              </Link>
            </div>
          </div>
        </header>
      ) : (
        <TopNav theme={theme} />
      )}
      <main
        className={
          isLandingRoute
            ? "overflow-x-hidden"
            : isInternalLikeRoute
              ? "container !px-4 overflow-x-hidden py-6 sm:!px-6"
              : "container !px-4 overflow-x-hidden py-8 sm:!px-6"
        }
      >
        {isSeedReady ? (
          shouldBlockInternalRoute ? (
            <div className="panel mx-auto flex min-h-[40vh] max-w-3xl flex-col items-center justify-center gap-4 p-8 text-center">
              <div className="eyebrow">Internal only</div>
              <div className="space-y-3">
                <h1 className="text-3xl font-semibold text-white">Operator surface unavailable on the public site</h1>
                <p className="text-sm leading-7 text-slate-300">
                  Internal ingestion, notes, saved workflow, and audit routes stay available on local/operator environments,
                  but they are no longer exposed on the public production host.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/[0.08]"
                  to="/home"
                >
                  Back to public site
                </Link>
              </div>
            </div>
          ) : (
            <Outlet />
          )
        ) : (
          <div className={`${isLandingRoute ? "flex min-h-screen items-center justify-center px-6" : "panel flex min-h-[40vh] items-center justify-center p-6"}`}>
            <div className="space-y-3 text-center">
              <div className="eyebrow">Loading knowledge site</div>
              <div className="text-sm text-slate-400">
                Preparing the catalog and research library.
              </div>
            </div>
          </div>
        )}
      </main>
      {isLandingRoute || isInternalLikeRoute ? null : (
        <footer className="container !px-4 overflow-x-hidden border-t border-white/10 py-5 sm:!px-6">
          <div className="flex flex-col gap-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">Public peptide and performance knowledge site.</div>
            <div className="flex w-full flex-wrap items-center justify-between gap-4 sm:w-auto sm:justify-start">
              <a className="transition hover:text-slate-300" href="/research">
                Research
              </a>
              <a className="transition hover:text-slate-300" href="/assistant">
                Assistant
              </a>
            </div>
          </div>
        </footer>
      )}
      {isCommandPaletteOpen ? (
        <Suspense fallback={null}>
          <CommandPalette />
        </Suspense>
      ) : null}
    </div>
  );
}
