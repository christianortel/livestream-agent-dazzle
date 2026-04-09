import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export interface ReadingPriorityItem {
  id: string;
  title: string;
  summary: string;
  href: string;
  kindLabel: string;
  metaLabel: string;
  reason: string;
  chips: string[];
}

export function ReadingPriorityPanel({
  eyebrow,
  title,
  description,
  items,
  browseHref,
  browseLabel,
}: {
  eyebrow: string;
  title: string;
  description: string;
  items: ReadingPriorityItem[];
  browseHref: string;
  browseLabel: string;
}) {
  const startingItem = items[0];
  const nextItems = items.slice(1, 4);

  if (!startingItem) return null;

  return (
    <section className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
      <Card className="space-y-5 p-5">
        <div className="space-y-3">
          <div className="eyebrow">{eyebrow}</div>
          <h2 className="section-title">{title}</h2>
          <p className="max-w-3xl text-sm leading-7 text-slate-300">{description}</p>
        </div>

        <div className="rounded-[1.6rem] border border-cyan-400/20 bg-cyan-400/10 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-cyan-50">
              Start here
            </span>
            <span className="rounded-full border border-white/10 bg-black/20 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-200">
              {startingItem.kindLabel}
            </span>
            <span className="rounded-full border border-white/10 bg-black/20 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300">
              {startingItem.metaLabel}
            </span>
          </div>
          <h3 className="mt-4 text-2xl font-semibold text-white">{startingItem.title}</h3>
          <p className="mt-3 text-sm leading-7 text-slate-200">{startingItem.summary}</p>
          <p className="mt-3 text-sm leading-7 text-cyan-50">
            Why this first: {startingItem.reason}
          </p>
          {startingItem.chips.length ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {startingItem.chips.map((chip) => (
                <span
                  className="rounded-full border border-white/10 bg-black/20 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-200"
                  key={chip}
                >
                  {chip}
                </span>
              ))}
            </div>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            <Link to={startingItem.href}>
              <Button variant="secondary">Open this first</Button>
            </Link>
            <Link to={browseHref}>
              <Button variant="ghost">{browseLabel}</Button>
            </Link>
          </div>
        </div>
      </Card>

      <Card className="space-y-4 p-5">
        <div>
          <div className="eyebrow">Most important next</div>
          <h3 className="mt-2 text-xl font-semibold text-white">Keep the reading sequence tight</h3>
        </div>
        <div className="space-y-3">
          {nextItems.map((item, index) => (
            <Link
              className="block rounded-[1.35rem] border border-white/10 bg-white/[0.03] p-4 transition hover:bg-white/[0.06]"
              key={item.id}
              to={item.href}
            >
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-white/10 bg-black/20 px-2.5 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300">
                  Next {index + 1}
                </span>
                <span className="text-[11px] uppercase tracking-[0.16em] text-slate-500">
                  {item.kindLabel}
                </span>
              </div>
              <div className="mt-3 text-sm font-semibold text-white">{item.title}</div>
              <div className="mt-2 text-sm leading-6 text-slate-300">{item.reason}</div>
            </Link>
          ))}
        </div>
        <Link
          className="inline-flex items-center text-sm text-cyan-300 transition hover:text-cyan-200"
          to={browseHref}
        >
          {browseLabel}
          <ExternalLink className="ml-2 h-4 w-4" />
        </Link>
      </Card>
    </section>
  );
}
