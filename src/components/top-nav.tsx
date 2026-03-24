import { MoonStar, Search, SunMedium } from "lucide-react";
import { NavLink } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { branding } from "@/data/branding";
import { setTheme } from "@/lib/seed";
import { useUiStore } from "@/store/use-ui-store";

const navItems = [
  { label: "Home", href: "/" },
  { label: "Compounds", href: "/peptides" },
  { label: "Research", href: "/research" },
  { label: "Vendors", href: "/vendors" },
  { label: "Calculator", href: "/calculator" },
  { label: "Assistant", href: "/assistant" },
  { label: "Saved", href: "/saved" },
  { label: "Quality", href: "/quality" },
];

export function TopNav({ theme }: { theme: "dark" | "light" }) {
  const { setCommandPaletteOpen } = useUiStore();

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/70 backdrop-blur-2xl">
      <div className="container flex items-center gap-4 py-3">
        <NavLink className="mr-2 flex shrink-0 items-center gap-3" to="/">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-200 shadow-glow">
            <span className="text-lg font-bold">A</span>
          </div>
          <div>
            <div className="text-sm font-semibold text-white">{branding.name}</div>
            <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
              {branding.accentSource}
            </div>
          </div>
        </NavLink>

        <div className="hidden min-w-0 flex-1 xl:block">
          <nav className="scrollbar-none flex min-w-max items-center gap-1 overflow-x-auto whitespace-nowrap pr-2">
            {navItems.map((item) => (
              <NavLink
                className={({ isActive }) =>
                  `rounded-2xl px-3 py-2 text-[13px] font-medium transition ${
                    isActive
                      ? "bg-white/10 text-white"
                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                  }`
                }
                key={item.href}
                to={item.href}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <Button
            onClick={() => setCommandPaletteOpen(true)}
            size="sm"
            variant="secondary"
            className="rounded-2xl border border-white/10 bg-white/[0.04] text-slate-100 hover:bg-white/[0.08]"
          >
            <Search className="mr-2 h-4 w-4" />
            Quick Search
          </Button>
          <Button
            onClick={() => void setTheme(theme === "dark" ? "light" : "dark")}
            size="icon"
            variant="ghost"
            className="rounded-2xl text-slate-300 hover:bg-white/5 hover:text-white"
          >
            {theme === "dark" ? (
              <SunMedium className="h-4 w-4" />
            ) : (
              <MoonStar className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </header>
  );
}
