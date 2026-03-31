import { branding } from "@/data/branding";

export function BrandLockup() {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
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
      <div className="min-w-0">
        <div className="truncate text-[1.02rem] font-black leading-none tracking-[-0.04em] text-white sm:text-[1.14rem]">
          <span className="bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
            Pepti
          </span>
          <span className="bg-gradient-to-r from-cyan-300 via-cyan-200 to-sky-100 bg-clip-text text-transparent">
            pedia
          </span>
        </div>
        <div className="mt-1 hidden items-center gap-2 sm:flex">
          <div className="h-px w-4 bg-cyan-300/40" />
          <div className="truncate text-[9px] uppercase leading-none tracking-[0.24em] text-slate-500 sm:text-[10px]">
            {branding.accentSource}
          </div>
        </div>
      </div>
    </div>
  );
}
