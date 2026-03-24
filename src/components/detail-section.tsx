import type { PropsWithChildren } from "react";
import { cn } from "@/lib/utils";

export function DetailSection({
  title,
  eyebrow,
  children,
  className,
}: PropsWithChildren<{ title: string; eyebrow?: string; className?: string }>) {
  return (
    <section className={cn("panel space-y-4 p-6", className)}>
      {eyebrow ? <div className="eyebrow">{eyebrow}</div> : null}
      <h2 className="text-xl font-semibold text-white">{title}</h2>
      <div className="space-y-3 text-sm leading-7 text-slate-300">{children}</div>
    </section>
  );
}
