import { CalculatorPanel } from "@/components/calculator-panel";
import { useVaultData } from "@/hooks/use-vault-data";

export function CalculatorPage() {
  const data = useVaultData();
  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">Dose math</div>
        <h1 className="text-4xl font-semibold text-white">Calculator</h1>
        <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-300">
          Use the calculator for peptide reconstitution math, insulin-unit conversions, and IM draw
          guidance. It is designed for practical public use: how many units to draw, how many mL to
          pull, and what that actually looks like on an insulin syringe or a 3 mL IM syringe.
        </p>
        <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-400">
          It is a planning tool for common vial math and syringe reference, not medical advice.
        </p>
      </div>
      <CalculatorPanel history={data.calculatorHistory} savedVials={data.savedVials} />
    </div>
  );
}
