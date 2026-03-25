import { Menu, MoonStar, Search, SunMedium, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { branding } from "@/data/branding";
import { setTheme } from "@/lib/seed";
import { useUiStore } from "@/store/use-ui-store";

const navItems = [
  { label: "Home", href: "/home" },
  { label: "Compounds", href: "/peptides" },
  { label: "Research", href: "/research" },
  { label: "Vendors", href: "/vendors" },
  { label: "Calculator", href: "/calculator" },
  { label: "Assistant", href: "/assistant" },
];

function BrandMark() {
  return (
    <svg
      aria-hidden="true"
      className="h-8 w-8 shrink-0 text-white sm:h-9 sm:w-9"
      fill="currentColor"
      viewBox="0 0 24 24"
    >
      <rect height="2" rx="0.35" width="9" x="7.5" y="3" />
      <rect height="2.35" rx="0.55" width="6.6" x="8.7" y="6" />
      <rect height="10.7" rx="2.2" width="10.2" x="6.9" y="9.1" />
    </svg>
  );
}

export function TopNav({ theme }: { theme: "dark" | "light" }) {
  const location = useLocation();
  const { setCommandPaletteOpen } = useUiStore();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const activeHref =
    navItems.find(
      (item) =>
        location.pathname === item.href ||
        (item.href !== "/home" && location.pathname.startsWith(`${item.href}/`)),
    )?.href ?? "/home";

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    }

    if (isMenuOpen) {
      document.addEventListener("mousedown", handlePointerDown);
    }

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [isMenuOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[linear-gradient(180deg,rgba(3,8,15,0.92),rgba(6,11,19,0.82))] shadow-[0_18px_60px_rgba(0,0,0,0.35)] backdrop-blur-2xl">
      <div className="container flex items-center gap-3 py-3">
        <NavLink className="flex min-w-0 shrink-0 items-center gap-2.5" to="/">
          <BrandMark />
          <div className="min-w-0">
            <div className="truncate text-[1.02rem] font-black leading-none tracking-[-0.04em] text-white sm:text-[1.14rem]">
              <span className="bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
                Pepti
              </span>
              <span className="bg-gradient-to-r from-cyan-300 via-cyan-200 to-sky-100 bg-clip-text text-transparent">
                pedia
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-px w-4 bg-cyan-300/40" />
              <div className="truncate text-[9px] uppercase leading-none tracking-[0.24em] text-slate-500 sm:text-[10px]">
                {branding.accentSource}
              </div>
            </div>
          </div>
        </NavLink>

        <div className="min-w-0 flex-1" />

        <div className="ml-auto flex shrink-0 items-center gap-1.5 lg:gap-2" ref={menuRef}>
          <Button
            onClick={() => setCommandPaletteOpen(true)}
            size="sm"
            variant="secondary"
            className="rounded-2xl border border-cyan-300/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.03))] px-3 text-slate-100 hover:bg-white/[0.08] sm:px-4"
          >
            <Search className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Quick Search</span>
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
          <div className="relative">
            <Button
              aria-expanded={isMenuOpen}
              aria-haspopup="menu"
              onClick={() => setIsMenuOpen((value) => !value)}
              size="icon"
              variant="ghost"
              className="rounded-2xl text-slate-300 hover:bg-white/5 hover:text-white"
            >
              {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>

            {isMenuOpen ? (
              <div className="absolute right-0 top-[calc(100%+0.75rem)] w-64 rounded-[1.75rem] border border-white/10 bg-[linear-gradient(180deg,rgba(9,18,31,0.98),rgba(7,15,25,0.94))] p-3 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
                <div className="flex flex-col gap-2">
                  {navItems.map((item) => {
                    const isActive = activeHref === item.href;

                    return (
                      <NavLink
                        className={`rounded-full px-4 py-3 text-sm font-semibold uppercase tracking-[0.12em] transition ${
                          isActive
                            ? "bg-[rgba(235,249,255,0.94)] text-slate-950"
                            : "bg-white/[0.03] text-slate-100 hover:bg-white/[0.08]"
                        }`}
                        key={item.href}
                        to={item.href}
                      >
                        {item.label}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
