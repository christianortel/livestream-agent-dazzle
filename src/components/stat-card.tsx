import { Card } from "@/components/ui/card";

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: number | string;
  hint: string;
}) {
  return (
    <Card className="group relative min-h-[148px] overflow-hidden border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.045),rgba(255,255,255,0.02))] p-5 shadow-[0_18px_45px_rgba(2,8,20,0.24)] transition duration-300 hover:-translate-y-1 hover:border-cyan-400/20 hover:bg-white/[0.07]">
      <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
      <div className="absolute right-[-18%] top-[-20%] h-28 w-28 rounded-full bg-cyan-400/10 blur-3xl transition duration-300 group-hover:bg-cyan-400/15" />
      <div className="absolute inset-x-5 bottom-0 h-px bg-gradient-to-r from-cyan-300/0 via-cyan-300/25 to-cyan-300/0" />
      <div className="relative space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="eyebrow">{label}</div>
          <div className="rounded-full border border-cyan-300/15 bg-cyan-400/10 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.2em] text-cyan-100">
            Site signal
          </div>
        </div>
        <div className="text-3xl font-semibold tracking-tight text-white">{value}</div>
        <p className="max-w-[20ch] text-sm leading-6 text-slate-300">{hint}</p>
      </div>
    </Card>
  );
}
