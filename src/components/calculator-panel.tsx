import { Copy, Eraser, FlaskConical, Save } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { copyToClipboard, uid } from "@/lib/utils";
import type { CalculatorHistoryEntry, SavedVial } from "@/types/models";

function convertToMicrograms(amount: number, unit: "mcg" | "mg" | "iu") {
  if (unit === "mg") return amount * 1000;
  return amount;
}

function convertFromMicrograms(amount: number, unit: "mcg" | "mg" | "iu") {
  if (unit === "mg") return amount / 1000;
  return amount;
}

function canConvert(sourceUnit: "mcg" | "mg" | "iu", targetUnit: "mcg" | "mg" | "iu") {
  if (sourceUnit === "iu" || targetUnit === "iu") {
    return sourceUnit === targetUnit;
  }
  return true;
}

async function saveHistory(
  calculatorType: string,
  label: string,
  input: Record<string, string | number>,
  result: string,
) {
  await db.calculatorHistory.put({
    id: uid("calc"),
    calculatorType,
    label,
    input,
    result,
    createdAt: new Date().toISOString(),
  });
}

export function CalculatorPanel({
  history,
  savedVials,
}: {
  history: CalculatorHistoryEntry[];
  savedVials: SavedVial[];
}) {
  const [syringeType, setSyringeType] = useState<"units" | "ml">("units");
  const [syringeSize, setSyringeSize] = useState(100);
  const [peptideAmount, setPeptideAmount] = useState("10");
  const [peptideUnit, setPeptideUnit] = useState<"mcg" | "mg" | "iu">("mg");
  const [bacWater, setBacWater] = useState("2");
  const [desiredAmount, setDesiredAmount] = useState("500");
  const [desiredUnit, setDesiredUnit] = useState<"mcg" | "mg" | "iu">("mcg");
  const [label, setLabel] = useState("");
  const syringeSizeOptions = syringeType === "units" ? [30, 50, 100] : [0.3, 0.5, 1];

  const calculation = useMemo(() => {
    const peptideValue = Number(peptideAmount || 0);
    const bacWaterMl = Number(bacWater || 0);
    const desiredValue = Number(desiredAmount || 0);

    if (!peptideValue || !bacWaterMl || !desiredValue || !canConvert(peptideUnit, desiredUnit)) {
      return {
        valid: false,
        drawAmount: 0,
        dosagePerUnit: 0,
        vialUses: 0,
        concentrationPerMl: 0,
        drawPercent: 0,
        note:
          peptideUnit === "iu" || desiredUnit === "iu"
            ? "IU math is only valid when both vial amount and desired amount use IU."
            : "Enter vial amount, BAC water, and desired amount to calculate.",
      };
    }

    const peptideMcg = convertToMicrograms(peptideValue, peptideUnit);
    const desiredMcg = convertToMicrograms(desiredValue, desiredUnit);
    const concentrationPerMlMcg = peptideMcg / bacWaterMl;
    const drawMl = desiredMcg / concentrationPerMlMcg;
    const unitsPerMl = syringeType === "units" ? syringeSize : 1;
    const drawAmount = drawMl * unitsPerMl;
    const dosagePerUnitMcg = concentrationPerMlMcg / unitsPerMl;
    const vialUses = desiredMcg ? peptideMcg / desiredMcg : 0;

    return {
      valid: true,
      drawAmount,
      dosagePerUnit: convertFromMicrograms(dosagePerUnitMcg, desiredUnit),
      vialUses,
      concentrationPerMl: convertFromMicrograms(concentrationPerMlMcg, desiredUnit),
      drawPercent: Math.min(100, Math.max(0, (drawAmount / Math.max(syringeSize, 0.0001)) * 100)),
      note: "Calculated from your vial amount, dilution, and desired draw target.",
    };
  }, [bacWater, desiredAmount, desiredUnit, peptideAmount, peptideUnit, syringeSize, syringeType]);

  async function onSaveVial() {
    if (!calculation.valid) return;
    const payload: SavedVial = {
      id: uid("vial"),
      label: label.trim() || `Vial ${savedVials.length + 1}`,
      syringeType,
      syringeSize,
      peptideAmount: Number(peptideAmount || 0),
      peptideUnit,
      bacWaterMl: Number(bacWater || 0),
      desiredAmount: Number(desiredAmount || 0),
      desiredUnit,
      drawAmount: calculation.drawAmount,
      drawUnitLabel: syringeType === "units" ? "units" : "mL",
      dosagePerUnit: calculation.dosagePerUnit,
      vialUses: calculation.vialUses,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await db.savedVials.put(payload);
    await saveHistory(
      "vial-calculator",
      payload.label,
      {
        syringeType,
        syringeSize,
        peptideAmount,
        peptideUnit,
        bacWater,
        desiredAmount,
        desiredUnit,
      },
      `${calculation.drawAmount.toFixed(2)} ${payload.drawUnitLabel}`,
    );
    setLabel("");
  }

  function reset() {
    setSyringeType("units");
    setSyringeSize(100);
    setPeptideAmount("10");
    setPeptideUnit("mg");
    setBacWater("2");
    setDesiredAmount("500");
    setDesiredUnit("mcg");
    setLabel("");
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.35fr_0.8fr]">
      <div className="space-y-6">
        <div className="panel space-y-5 p-6">
          <div className="flex items-center gap-3">
            <FlaskConical className="h-5 w-5 text-cyan-300" />
            <div>
              <div className="eyebrow">Vial calculator</div>
              <h3 className="text-xl font-semibold text-white">Saved vials and draw math</h3>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.12fr_0.88fr]">
            <div className="space-y-5">
              <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/40 p-5">
                <div className="text-sm font-semibold text-white">Syringe details</div>
                <div className="mt-4 grid gap-4">
                  <div>
                    <div className="mb-2 text-xs uppercase tracking-[0.18em] text-slate-500">
                      Syringe type
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(["units", "ml"] as const).map((option) => (
                        <button
                          className={`rounded-2xl px-4 py-3 text-sm transition ${
                            syringeType === option
                              ? "bg-cyan-400 text-slate-950"
                              : "border border-white/10 bg-white/[0.03] text-slate-300"
                          }`}
                          key={option}
                          onClick={() => setSyringeType(option)}
                          type="button"
                        >
                          {option.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-2 text-xs uppercase tracking-[0.18em] text-slate-500">
                      Syringe size
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {syringeSizeOptions.map((option) => (
                        <button
                          className={`rounded-2xl px-4 py-3 text-sm transition ${
                            syringeSize === option
                              ? "bg-cyan-400 text-slate-950"
                              : "border border-white/10 bg-white/[0.03] text-slate-300"
                          }`}
                          key={option}
                          onClick={() => setSyringeSize(option)}
                          type="button"
                        >
                          {option} {syringeType === "units" ? "U" : "mL"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/40 p-5">
                  <div className="text-sm font-semibold text-white">Peptide amount</div>
                  <input
                    className="mt-4 h-11 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 text-sm text-white"
                    onChange={(event) => setPeptideAmount(event.target.value)}
                    placeholder="e.g. 10"
                    type="number"
                    value={peptideAmount}
                  />
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {(["mcg", "mg", "iu"] as const).map((unit) => (
                      <button
                        className={`rounded-2xl px-4 py-3 text-sm transition ${
                          peptideUnit === unit
                            ? "bg-cyan-400 text-slate-950"
                            : "border border-white/10 bg-white/[0.03] text-slate-300"
                        }`}
                        key={unit}
                        onClick={() => setPeptideUnit(unit)}
                        type="button"
                      >
                        {unit.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/40 p-5">
                  <div className="text-sm font-semibold text-white">BAC water</div>
                  <input
                    className="mt-4 h-11 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 text-sm text-white"
                    onChange={(event) => setBacWater(event.target.value)}
                    placeholder="e.g. 2"
                    type="number"
                    value={bacWater}
                  />
                  <div className="mt-3 text-sm text-slate-400">mL added to the vial</div>
                </div>
              </div>

              <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/40 p-5">
                <div className="text-sm font-semibold text-white">Desired amount</div>
                <input
                  className="mt-4 h-11 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 text-sm text-white"
                  onChange={(event) => setDesiredAmount(event.target.value)}
                  placeholder="e.g. 500"
                  type="number"
                  value={desiredAmount}
                />
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {(["mcg", "mg", "iu"] as const).map((unit) => (
                    <button
                      className={`rounded-2xl px-4 py-3 text-sm transition ${
                        desiredUnit === unit
                          ? "bg-cyan-400 text-slate-950"
                          : "border border-white/10 bg-white/[0.03] text-slate-300"
                      }`}
                      key={unit}
                      onClick={() => setDesiredUnit(unit)}
                      type="button"
                    >
                      {unit.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/40 p-5">
                <div className="text-sm font-semibold text-white">Current calculation</div>
                <div className="mt-4 rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5">
                  <div className="text-4xl font-semibold text-white">
                    {calculation.drawAmount.toFixed(2)}
                  </div>
                  <div className="mt-1 text-sm text-slate-300">
                    {syringeType === "units" ? "units to draw" : "mL to draw"}
                  </div>
                  <div className="mt-4 space-y-3 text-sm text-slate-300">
                    <div className="flex items-center justify-between gap-4">
                      <span>Concentration</span>
                      <span className="text-white">
                        {calculation.concentrationPerMl.toFixed(2)} {desiredUnit}/mL
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span>Dosage per unit</span>
                      <span className="text-white">
                        {calculation.dosagePerUnit.toFixed(3)} {desiredUnit}/
                        {syringeType === "units" ? "unit" : "mL"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span>Estimated vial uses</span>
                      <span className="text-white">{calculation.vialUses.toFixed(1)}</span>
                    </div>
                  </div>
                  <div className="mt-4 text-sm text-slate-400">{calculation.note}</div>
                  <div className="mt-5 border-t border-white/10 pt-4">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                      Preparation output
                    </div>
                    <div className="mt-3 h-4 overflow-hidden rounded-full bg-slate-950/70">
                      <div
                        className="h-full rounded-full bg-cyan-400 transition-all"
                        style={{ width: `${calculation.drawPercent}%` }}
                      />
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-4 text-sm text-slate-300">
                      <span>
                        Volume to draw: {calculation.drawAmount.toFixed(2)}{" "}
                        {syringeType === "units" ? "units" : "mL"}
                      </span>
                      <span>{calculation.vialUses.toFixed(1)} estimated draws</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/40 p-5">
                <div className="text-sm font-semibold text-white">Save vial</div>
                <input
                  className="mt-4 h-11 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 text-sm text-white"
                  onChange={(event) => setLabel(event.target.value)}
                  placeholder="e.g. Retatrutide 10mg / 2mL"
                  value={label}
                />
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button disabled={!calculation.valid} onClick={() => void onSaveVial()} size="sm" variant="secondary">
                    <Save className="mr-2 h-4 w-4" />
                    Save vial
                  </Button>
                  <Button
                    disabled={!calculation.valid}
                    onClick={() =>
                      void copyToClipboard(
                        `${calculation.drawAmount.toFixed(2)} ${
                          syringeType === "units" ? "units" : "mL"
                        }`,
                      )
                    }
                    size="sm"
                    variant="ghost"
                  >
                    <Copy className="mr-2 h-4 w-4" />
                    Copy result
                  </Button>
                  <Button onClick={reset} size="sm" variant="ghost">
                    <Eraser className="mr-2 h-4 w-4" />
                    Reset
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="panel space-y-4 p-5">
            <div>
              <div className="eyebrow">Saved vials</div>
              <h3 className="text-lg font-semibold text-white">My recent vials</h3>
            </div>
            <div className="space-y-3">
              {savedVials.map((vial) => (
                <button
                  className="w-full rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition hover:bg-white/10"
                  key={vial.id}
                  onClick={() => {
                    setLabel(vial.label);
                    setSyringeType(vial.syringeType);
                    setSyringeSize(vial.syringeSize);
                    setPeptideAmount(String(vial.peptideAmount));
                    setPeptideUnit(vial.peptideUnit);
                    setBacWater(String(vial.bacWaterMl));
                    setDesiredAmount(String(vial.desiredAmount));
                    setDesiredUnit(vial.desiredUnit);
                  }}
                  type="button"
                >
                  <div className="font-semibold text-white">{vial.label}</div>
                  <div className="mt-2 text-sm text-slate-300">
                    {vial.drawAmount.toFixed(2)} {vial.drawUnitLabel} • {vial.vialUses.toFixed(1)} uses
                  </div>
                </button>
              ))}
              {!savedVials.length ? (
                <div className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-slate-400">
                  Saved vial setups appear here for offline recall.
                </div>
              ) : null}
            </div>
          </div>

          <div className="panel space-y-4 p-5">
            <div>
              <div className="eyebrow">Local history</div>
              <h3 className="text-lg font-semibold text-white">Recent calculations</h3>
            </div>
            <div className="space-y-3">
              {history.map((entry) => (
                <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4" key={entry.id}>
                  <div className="text-sm font-semibold text-white">{entry.label}</div>
                  <div className="mt-2 text-sm text-slate-300">{entry.result}</div>
                  <div className="mt-2 text-xs uppercase tracking-[0.18em] text-slate-500">
                    {entry.calculatorType}
                  </div>
                </div>
              ))}
              {!history.length ? (
                <div className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-slate-400">
                  Saved calculations appear here for offline recall.
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
