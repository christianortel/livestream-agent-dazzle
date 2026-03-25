import { lazy, Suspense, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { TopNav } from "@/components/top-nav";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useSeedData } from "@/hooks/use-seed-data";
import { useUiStore } from "@/store/use-ui-store";

const CommandPalette = lazy(() =>
  import("@/components/command-palette").then((module) => ({ default: module.CommandPalette })),
);

export function AppShell() {
  const location = useLocation();
  const theme = useAppTheme();
  const { isReady: isSeedReady } = useSeedData();
  const isCommandPaletteOpen = useUiStore((state) => state.isCommandPaletteOpen);
  const setCommandPaletteOpen = useUiStore((state) => state.setCommandPaletteOpen);
  const isLandingRoute = location.pathname === "/";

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

  return (
    <div className="min-h-screen">
      {isLandingRoute ? null : <TopNav theme={theme} />}
      <main className={isLandingRoute ? "" : "container py-8"}>
        {isSeedReady ? (
          <Outlet />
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
      {isLandingRoute ? null : (
        <footer className="container border-t border-white/10 py-5">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <div>Public peptide and performance knowledge site.</div>
            <div className="flex flex-wrap items-center gap-4">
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
