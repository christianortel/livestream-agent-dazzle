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
    <Card className="min-h-[128px] space-y-2 p-5">
      <div className="eyebrow">{label}</div>
      <div className="text-3xl font-semibold tracking-tight text-white">{value}</div>
      <p className="max-w-[18ch] text-sm text-slate-300">{hint}</p>
    </Card>
  );
}
