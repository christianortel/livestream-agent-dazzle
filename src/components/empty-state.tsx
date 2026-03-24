import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="panel flex min-h-60 flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="eyebrow">No results</div>
      <div className="space-y-2">
        <h3 className="text-xl font-semibold text-white">{title}</h3>
        <p className="max-w-md text-sm leading-6 text-slate-300">{description}</p>
      </div>
      {action}
    </div>
  );
}
