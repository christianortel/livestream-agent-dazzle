import { CalculatorPanel } from "@/components/calculator-panel";
import { useVaultData } from "@/hooks/use-vault-data";

export function CalculatorPage() {
  const data = useVaultData();
  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">Vial math</div>
        <h1 className="text-4xl font-semibold text-white">Calculator</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
          Local-first vial, reconstitution, and draw-volume math with saved vials, recent history,
          and quick unit conversion support. Validate every assumption before relying on a result.
        </p>
      </div>
      <CalculatorPanel history={data.calculatorHistory} savedVials={data.savedVials} />
    </div>
  );
}
