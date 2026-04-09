import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { CompareTable } from "@/components/compare-table";
import { useVaultData } from "@/hooks/use-vault-data";

export function ComparePage() {
  const data = useVaultData();
  const [params] = useSearchParams();
  const initialSelectedIds = useMemo(
    () =>
      (params.get("selected") ?? "")
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item && data.peptides.some((peptide) => peptide.id === item))
        .slice(0, 4),
    [data.peptides, params],
  );
  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">Side-by-side review</div>
        <h1 className="text-4xl font-semibold text-white">Compare</h1>
      </div>
      <CompareTable initialSelectedIds={initialSelectedIds} peptides={data.peptides} />
    </div>
  );
}
