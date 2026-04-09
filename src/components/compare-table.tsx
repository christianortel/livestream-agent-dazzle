import { useEffect, useMemo, useState } from "react";
import type { PeptideCompound } from "@/types/models";

export function CompareTable({
  initialSelectedIds,
  peptides,
}: {
  initialSelectedIds?: string[];
  peptides: PeptideCompound[];
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>(
    initialSelectedIds?.length
      ? initialSelectedIds
      : peptides.filter((item) => item.featured).slice(0, 3).map((item) => item.id),
  );
  useEffect(() => {
    if (!initialSelectedIds?.length) return;
    setSelectedIds(initialSelectedIds);
  }, [initialSelectedIds]);
  const selectedPeptides = useMemo(
    () => peptides.filter((item) => selectedIds.includes(item.id)).slice(0, 4),
    [peptides, selectedIds],
  );
  const rows: Array<{ label: string; resolve: (item: PeptideCompound) => string }> = [
    { label: "Summary", resolve: (item) => item.summary },
    { label: "Categories", resolve: (item) => item.categoryIds.join(", ") },
    { label: "Topics", resolve: (item) => item.topicIds.join(", ") },
    { label: "Applications", resolve: (item) => item.researchApplications.join(", ") },
    { label: "Source coverage", resolve: (item) => `${item.sourceIds.length} sources` },
    { label: "References", resolve: (item) => `${item.references.length} references` },
  ];

  return (
    <div className="space-y-6">
      <div className="panel p-5">
        <div className="mb-4">
          <div className="eyebrow">Compare view</div>
          <h3 className="text-lg font-semibold text-white">Select 2-4 compounds</h3>
        </div>
        <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
          {peptides.map((peptide) => {
            const checked = selectedIds.includes(peptide.id);
            return (
              <label
                className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${
                  checked
                    ? "border-cyan-300/30 bg-cyan-400/10 text-white"
                    : "border-white/10 bg-white/[0.03] text-slate-300"
                }`}
                key={peptide.id}
              >
                <input
                  checked={checked}
                  onChange={(event) =>
                    setSelectedIds((current) =>
                      event.target.checked
                        ? [...current, peptide.id].slice(0, 4)
                        : current.filter((item) => item !== peptide.id),
                    )
                  }
                  type="checkbox"
                />
                {peptide.name}
              </label>
            );
          })}
        </div>
      </div>

      <div className="overflow-x-auto rounded-[2rem] border border-white/10 bg-slate-950/60">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="bg-white/[0.03]">
            <tr>
              <th className="px-5 py-4 text-slate-400">Field</th>
              {selectedPeptides.map((peptide) => (
                <th className="px-5 py-4 text-white" key={peptide.id}>
                  {peptide.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr className="border-t border-white/10 align-top" key={row.label}>
                <td className="px-5 py-4 font-medium text-slate-400">{row.label}</td>
                {selectedPeptides.map((peptide) => (
                  <td className="px-5 py-4 text-slate-200" key={`${peptide.id}-${row.label}`}>
                    {row.resolve(peptide)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
