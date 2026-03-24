import { CompareTable } from "@/components/compare-table";
import { useVaultData } from "@/hooks/use-vault-data";

export function ComparePage() {
  const data = useVaultData();
  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">Side-by-side review</div>
        <h1 className="text-4xl font-semibold text-white">Compare</h1>
      </div>
      <CompareTable peptides={data.peptides} />
    </div>
  );
}
