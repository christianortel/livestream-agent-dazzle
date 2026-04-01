export function BrandLockup({ variant = "default" }: { variant?: "default" | "landing" }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <svg
        aria-hidden="true"
        className="h-8 w-8 shrink-0 text-white sm:h-8.5 sm:w-8.5"
        fill="currentColor"
        viewBox="0 0 24 24"
      >
        <rect height="2" rx="0.35" width="9" x="7.5" y="3" />
        <rect height="2.35" rx="0.55" width="6.6" x="8.7" y="6" />
        <rect height="10.7" rx="2.2" width="10.2" x="6.9" y="9.1" />
      </svg>
      <div className="min-w-0">
        <div className="truncate text-[1.08rem] font-bold leading-none tracking-[-0.04em] sm:text-[1.16rem]">
          <span className="text-white">Pepti</span>
          <span className="text-cyan-300">pedia</span>
        </div>
        <div className="mt-1 hidden items-center gap-2 sm:flex">
          <div className="truncate text-[9px] uppercase leading-none tracking-[0.28em] text-slate-400">
            Peptide Performance Wiki
          </div>
        </div>
      </div>
    </div>
  );
}
