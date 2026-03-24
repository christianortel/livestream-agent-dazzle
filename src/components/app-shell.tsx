import { lazy, Suspense, useEffect } from "react";
import { Outlet } from "react-router-dom";
import { TopNav } from "@/components/top-nav";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useSeedData } from "@/hooks/use-seed-data";
import { useUiStore } from "@/store/use-ui-store";

const CommandPalette = lazy(() =>
  import("@/components/command-palette").then((module) => ({ default: module.CommandPalette })),
);

export function AppShell() {
  const theme = useAppTheme();
  const { isReady: isSeedReady } = useSeedData();
  const isCommandPaletteOpen = useUiStore((state) => state.isCommandPaletteOpen);
  const setCommandPaletteOpen = useUiStore((state) => state.setCommandPaletteOpen);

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
      <TopNav theme={theme} />
      <main className="container py-8">
        {isSeedReady ? (
          <Outlet />
        ) : (
          <div className="panel flex min-h-[40vh] items-center justify-center p-6">
            <div className="space-y-3 text-center">
              <div className="eyebrow">Loading vault</div>
              <div className="text-sm text-slate-400">
                Preparing the local catalog and research workspace.
              </div>
            </div>
          </div>
        )}
      </main>
      {isCommandPaletteOpen ? (
        <Suspense fallback={null}>
          <CommandPalette />
        </Suspense>
      ) : null}
    </div>
  );
}
