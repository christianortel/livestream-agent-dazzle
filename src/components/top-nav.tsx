import { Bot, Calculator, Menu, MoonStar, Search, SunMedium, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { BrandLockup } from "@/components/brand-lockup";
import { Button } from "@/components/ui/button";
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

export function TopNav({ theme }: { theme: "dark" | "light" }) {
  const location = useLocation();
  const { setCommandPaletteOpen } = useUiStore();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const isLandingRoute = location.pathname === "/";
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
    document.body.style.overflow = isMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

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
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[linear-gradient(180deg,rgba(3,8,15,0.97),rgba(6,11,19,0.92))] shadow-[0_18px_60px_rgba(0,0,0,0.3)] backdrop-blur-2xl">
      <div className="container relative flex max-w-full items-center gap-3 !px-4 py-3 sm:!px-6">
        <NavLink className="min-w-0 shrink-0" to="/home">
          <BrandLockup />
        </NavLink>

        <nav className="ml-4 hidden min-w-0 flex-1 items-center gap-2 xl:flex">
          {navItems.map((item) => {
            const isActive = !isLandingRoute && activeHref === item.href;

            return (
              <NavLink
                className={`rounded-full px-4 py-2 text-sm font-semibold uppercase tracking-[0.12em] transition ${
                  isActive
                    ? "bg-[rgba(235,249,255,0.94)] text-slate-950"
                    : "text-slate-200 hover:bg-white/[0.08] hover:text-white"
                }`}
                key={item.href}
                to={item.href}
              >
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="min-w-0 flex-1 xl:hidden" />

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5 lg:gap-2" ref={menuRef}>
          <Button
            onClick={() => setCommandPaletteOpen(true)}
            size="sm"
            variant="secondary"
            className="rounded-2xl border border-cyan-300/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.03))] px-2.5 text-slate-100 hover:bg-white/[0.08] sm:px-4"
          >
            <Search className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Quick Search</span>
          </Button>
          <Button
            onClick={() => void setTheme(theme === "dark" ? "light" : "dark")}
            size="icon"
            variant="ghost"
            className="hidden rounded-2xl text-slate-300 hover:bg-white/5 hover:text-white sm:inline-flex"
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
              className="rounded-2xl text-slate-300 hover:bg-white/5 hover:text-white xl:hidden"
            >
              {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>

            {isMenuOpen ? (
              <>
                <div className="fixed inset-0 z-40 bg-[rgba(2,8,16,0.55)] backdrop-blur-sm xl:hidden" />
                <div className="fixed inset-x-4 top-[4.8rem] z-50 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-[1.75rem] border border-white/10 bg-[linear-gradient(180deg,rgba(9,18,31,0.99),rgba(7,15,25,0.97))] p-3 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-2xl sm:right-6 sm:left-auto sm:top-[5.1rem] sm:w-[23rem]">
                  <div className="mb-3 rounded-[1.3rem] border border-white/10 bg-white/[0.03] p-3">
                    <div className="text-[10px] uppercase tracking-[0.22em] text-cyan-100/75">Public navigation</div>
                    <div className="mt-2 text-sm leading-6 text-slate-300">
                      Browse the core public routes without the clipped mobile dropdown behavior.
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <NavLink
                      className="flex items-center justify-between rounded-full border border-white/10 bg-white/[0.03] px-4 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-slate-100 transition hover:bg-white/[0.08]"
                      to="/assistant"
                    >
                      <span>Assistant</span>
                      <Bot className="h-4 w-4 text-cyan-200" />
                    </NavLink>
                    <NavLink
                      className="flex items-center justify-between rounded-full border border-white/10 bg-white/[0.03] px-4 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-slate-100 transition hover:bg-white/[0.08]"
                      to="/calculator"
                    >
                      <span>Calculator</span>
                      <Calculator className="h-4 w-4 text-cyan-200" />
                    </NavLink>
                  {navItems.map((item) => {
                    const isActive = !isLandingRoute && activeHref === item.href;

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
              </>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
