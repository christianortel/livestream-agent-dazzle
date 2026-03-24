import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface ResearchWorkbenchHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}

export function ResearchWorkbenchHeader({
  eyebrow,
  title,
  description,
  children,
}: ResearchWorkbenchHeaderProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-slate-500">
          <Link
            className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
            to="/research"
          >
            Back to research
          </Link>
          <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-cyan-200">
            Advanced view
          </span>
        </div>
        {children ? <div className="flex flex-wrap gap-3">{children}</div> : null}
      </div>

      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1 className="text-4xl font-semibold text-white">{title}</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">{description}</p>
      </div>
    </div>
  );
}
