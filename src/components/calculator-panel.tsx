import { Activity, Copy, Eraser, FlaskConical, Save, Syringe } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { db } from "@/lib/db";
import { copyToClipboard, uid } from "@/lib/utils";
import type { CalculatorHistoryEntry, SavedVial } from "@/types/models";

const BLOODWORK_CHECKPOINTS = [
  {
    label: "Hematocrit / hemoglobin",
    why: "Useful when you are tracking how hard a protocol is pushing red blood cell markers and blood thickness concerns.",
  },
  {
    label: "AST / ALT",
    why: "Helpful for liver-stress context, especially when oral compounds, alcohol, or heavy training recovery are part of the picture.",
  },
  {
    label: "Estradiol / prolactin",
    why: "Common checkpoints when side effects, libido shifts, gyno concerns, or fertility questions come up.",
  },
  {
    label: "Lipids",
    why: "HDL, LDL, and triglycerides matter when you want a quick read on cardiovascular downside, especially around PED-heavy use.",
  },
  {
    label: "Fasting glucose / insulin",
    why: "Useful for appetite, body-composition, insulin-sensitivity, and metabolic-regulation questions.",
  },
  {
    label: "TSH / free T3 / free T4",
    why: "Good to review when fat-loss, thyroid, lethargy, or broader metabolic slowdown questions are in play.",
  },
];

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

function formatAmount(value: number, decimals = 2) {
  if (!Number.isFinite(value)) return "0";
  return value.toFixed(decimals);
}

function formatDoseUnit(unit: "mcg" | "mg" | "iu") {
  if (unit === "iu") return "IU";
  return unit;
}

function roundToStep(value: number, step: number) {
  if (!Number.isFinite(value) || step <= 0) return 0;
  return Math.round(value / step) * step;
}

function getTickValues(total: number, mode: "insulin" | "im") {
  if (mode === "insulin") {
    if (total <= 30) return [0, 5, 10, 15, 20, 25, 30];
    if (total <= 50) return [0, 10, 20, 30, 40, 50];
    return [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  }

  if (total <= 1) return [0, 0.2, 0.4, 0.6, 0.8, 1];
  return [0, 0.5, 1, 1.5, 2, 2.5, 3];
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

function SyringeGuide({
  title,
  subtitle,
  amount,
  amountLabel,
  total,
  totalLabel,
  mode,
  overCapacity,
}: {
  title: string;
  subtitle: string;
  amount: number;
  amountLabel: string;
  total: number;
  totalLabel: string;
  mode: "insulin" | "im";
  overCapacity: boolean;
}) {
  const tickValues = getTickValues(total, mode);
  const fillPercent = Math.min(100, Math.max(0, (amount / Math.max(total, 0.0001)) * 100));

  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="eyebrow">{title}</div>
          <h3 className="text-lg font-semibold text-white">{subtitle}</h3>
        </div>
        <div
          className={`rounded-2xl border px-3 py-1 text-[11px] uppercase tracking-[0.18em] ${
            overCapacity
              ? "border-amber-400/20 bg-amber-400/10 text-amber-100"
              : "border-cyan-400/20 bg-cyan-400/10 text-cyan-100"
          }`}
        >
          {overCapacity ? "Over capacity" : "Within range"}
        </div>
      </div>

      <div className="rounded-[1.5rem] border border-white/10 bg-slate-950/40 p-4">
        <div className="flex items-center justify-between gap-4 text-sm text-slate-300">
          <span>Draw target</span>
          <span className="text-white">
            {formatAmount(amount, mode === "insulin" ? 1 : 2)} {amountLabel}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between gap-4 text-sm text-slate-300">
          <span>Syringe capacity</span>
          <span className="text-white">
            {formatAmount(total, mode === "insulin" ? 0 : 1)} {totalLabel}
          </span>
        </div>

        <div className="mt-5">
          <div className="relative h-14 overflow-hidden rounded-full border border-white/10 bg-slate-950/80">
            <div
              className={`absolute left-0 top-0 h-full rounded-full transition-all ${
                overCapacity ? "bg-amber-400/50" : "bg-cyan-400/70"
              }`}
              style={{ width: `${fillPercent}%` }}
            />
            <div className="absolute inset-0 flex items-center">
              {tickValues.map((tick) => {
                const percent = (tick / Math.max(total, 0.0001)) * 100;
                return (
                  <div
                    className="absolute top-0 h-full"
                    key={tick}
                    style={{ left: `${Math.min(100, Math.max(0, percent))}%` }}
                  >
                    <div className="h-4 w-px bg-white/30" />
                    <div className="mt-3 h-6 w-px bg-white/15" />
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-2 flex justify-between gap-2 text-[11px] uppercase tracking-[0.16em] text-slate-500">
            {tickValues.map((tick) => (
              <span key={`label-${tick}`}>{tick}</span>
            ))}
          </div>
        </div>

        <div className="mt-4 text-sm text-slate-300">
          {overCapacity
            ? "This draw is larger than the selected syringe. Use a larger syringe or split the draw."
            : "This visual shows approximately where the plunger should sit for the selected draw."}
        </div>
      </div>
    </Card>
  );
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
  const [imSyringeSize, setImSyringeSize] = useState(3);

  const syringeSizeOptions = syringeType === "units" ? [30, 50, 100] : [1, 3];

  const calculation = useMemo(() => {
    const peptideValue = Number(peptideAmount || 0);
    const bacWaterMl = Number(bacWater || 0);
    const desiredValue = Number(desiredAmount || 0);

    if (!peptideValue || !bacWaterMl || !desiredValue || !canConvert(peptideUnit, desiredUnit)) {
      return {
        valid: false,
        drawMl: 0,
        insulinUnits: 0,
        roundedInsulinUnits: 0,
        roundedMlDraw: 0,
        roundedImDraw: 0,
        selectedDrawAmount: 0,
        selectedDrawLabel: syringeType === "units" ? "units" : "mL",
        dosagePerInsulinUnit: 0,
        dosagePerMl: 0,
        vialUses: 0,
        concentrationPerMl: 0,
        selectedCapacity: syringeType === "units" ? syringeSize : syringeSize,
        selectedCapacityLabel: syringeType === "units" ? "units" : "mL",
        selectedOverCapacity: false,
        imOverCapacity: false,
        verySmallInsulinDraw: false,
        verySmallImDraw: false,
        note:
          peptideUnit === "iu" || desiredUnit === "iu"
            ? "IU math is only valid when both vial amount and desired amount use IU."
            : "Enter vial amount, BAC water, and desired amount to calculate the draw.",
      };
    }

    const peptideMicrograms = convertToMicrograms(peptideValue, peptideUnit);
    const desiredMicrograms = convertToMicrograms(desiredValue, desiredUnit);
    const concentrationPerMlMicrograms = peptideMicrograms / bacWaterMl;
    const drawMl = desiredMicrograms / concentrationPerMlMicrograms;
    const insulinUnits = drawMl * 100;
    const dosagePerInsulinUnitMicrograms = concentrationPerMlMicrograms / 100;
    const dosagePerMlMicrograms = concentrationPerMlMicrograms;
    const vialUses = desiredMicrograms ? peptideMicrograms / desiredMicrograms : 0;
    const roundedInsulinUnits = roundToStep(insulinUnits, 1);
    const roundedMlDraw = roundToStep(drawMl, 0.01);
    const roundedImDraw = roundToStep(drawMl, 0.05);

    const selectedCapacityMl = syringeType === "units" ? syringeSize / 100 : syringeSize;
    const selectedDrawAmount = syringeType === "units" ? insulinUnits : drawMl;
    const selectedCapacity = syringeType === "units" ? syringeSize : syringeSize;

    return {
      valid: true,
      drawMl,
      insulinUnits,
      roundedInsulinUnits,
      roundedMlDraw,
      roundedImDraw,
      selectedDrawAmount,
      selectedDrawLabel: syringeType === "units" ? "units" : "mL",
      dosagePerInsulinUnit: convertFromMicrograms(dosagePerInsulinUnitMicrograms, desiredUnit),
      dosagePerMl: convertFromMicrograms(dosagePerMlMicrograms, desiredUnit),
      vialUses,
      concentrationPerMl: convertFromMicrograms(concentrationPerMlMicrograms, desiredUnit),
      selectedCapacity,
      selectedCapacityLabel: syringeType === "units" ? "units" : "mL",
      selectedOverCapacity: drawMl > selectedCapacityMl,
      imOverCapacity: drawMl > imSyringeSize,
      verySmallInsulinDraw: insulinUnits > 0 && insulinUnits < 1,
      verySmallImDraw: drawMl > 0 && drawMl < 0.05,
      note:
        syringeType === "units"
          ? "Primary answer is shown for a U-100 insulin syringe, with the exact mL equivalent beside it."
          : "Primary answer is shown in mL for an IM syringe, with the insulin-unit equivalent beside it.",
    };
  }, [bacWater, desiredAmount, desiredUnit, imSyringeSize, peptideAmount, peptideUnit, syringeSize, syringeType]);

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
      drawAmount: calculation.selectedDrawAmount,
      drawUnitLabel: calculation.selectedDrawLabel,
      dosagePerUnit:
        syringeType === "units" ? calculation.dosagePerInsulinUnit : calculation.dosagePerMl,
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
      `${formatAmount(calculation.drawMl)} mL / ${formatAmount(calculation.insulinUnits, 1)} units`,
    );
    setLabel("");
  }

  function reset() {
    setSyringeType("units");
    setSyringeSize(100);
    setImSyringeSize(3);
    setPeptideAmount("10");
    setPeptideUnit("mg");
    setBacWater("2");
    setDesiredAmount("500");
    setDesiredUnit("mcg");
    setLabel("");
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.35fr_0.85fr]">
      <div className="space-y-6">
        <div className="panel space-y-5 p-6" id="dose-math">
          <div className="flex items-center gap-3">
            <FlaskConical className="h-5 w-5 text-cyan-300" />
            <div>
              <div className="eyebrow">Dose and draw calculator</div>
              <h3 className="text-xl font-semibold text-white">Reconstitution, mL math, and syringe guidance</h3>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
            <div className="space-y-5">
              <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/40 p-5">
                <div className="text-sm font-semibold text-white">Choose your primary syringe</div>
                <div className="mt-4 grid gap-4">
                  <div>
                    <div className="mb-2 text-xs uppercase tracking-[0.18em] text-slate-500">
                      Draw style
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: "units" as const, label: "Insulin U-100" },
                        { id: "ml" as const, label: "IM syringe" },
                      ].map((option) => (
                        <button
                          className={`rounded-2xl px-4 py-3 text-sm transition ${
                            syringeType === option.id
                              ? "bg-cyan-400 text-slate-950"
                              : "border border-white/10 bg-white/[0.03] text-slate-300"
                          }`}
                          key={option.id}
                          onClick={() => {
                            setSyringeType(option.id);
                            if (option.id === "ml" && syringeSize < 1) setSyringeSize(1);
                          }}
                          type="button"
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 text-xs uppercase tracking-[0.18em] text-slate-500">
                      Primary syringe size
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

                  <div>
                    <div className="mb-2 text-xs uppercase tracking-[0.18em] text-slate-500">
                      IM visual guide size
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {[1, 3].map((option) => (
                        <button
                          className={`rounded-2xl px-4 py-3 text-sm transition ${
                            imSyringeSize === option
                              ? "bg-cyan-400 text-slate-950"
                              : "border border-white/10 bg-white/[0.03] text-slate-300"
                          }`}
                          key={option}
                          onClick={() => setImSyringeSize(option)}
                          type="button"
                        >
                          {option} mL
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/40 p-5">
                  <div className="text-sm font-semibold text-white">Vial amount</div>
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
                  <div className="text-sm font-semibold text-white">Diluent volume</div>
                  <input
                    className="mt-4 h-11 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 text-sm text-white"
                    onChange={(event) => setBacWater(event.target.value)}
                    placeholder="e.g. 2"
                    type="number"
                    value={bacWater}
                  />
                  <div className="mt-3 text-sm text-slate-400">mL of BAC water or diluent added to the vial</div>
                </div>
              </div>

              <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/40 p-5">
                <div className="text-sm font-semibold text-white">Desired dose</div>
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
              <Card className="space-y-4 p-5">
                <div className="flex items-center gap-2 text-white">
                  <Activity className="h-4 w-4 text-cyan-300" />
                  <h3 className="text-lg font-semibold">Current draw result</h3>
                </div>
                <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5">
                  <div className="text-4xl font-semibold text-white">
                    {calculation.valid
                      ? `${formatAmount(calculation.selectedDrawAmount, syringeType === "units" ? 1 : 2)} ${calculation.selectedDrawLabel}`
                      : "0"}
                  </div>
                  <div className="mt-1 text-sm text-slate-300">
                    {syringeType === "units"
                      ? "Primary answer in insulin units on a U-100 syringe"
                      : "Primary answer in mL for an IM syringe"}
                  </div>
                  <div className="mt-4 grid gap-3 text-sm text-slate-300">
                    <div className="flex items-center justify-between gap-4">
                      <span>Exact mL draw</span>
                      <span className="text-white">{formatAmount(calculation.drawMl)} mL</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span>Insulin equivalent</span>
                      <span className="text-white">{formatAmount(calculation.insulinUnits, 1)} units</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span>Concentration</span>
                      <span className="text-white">
                        {formatAmount(calculation.concentrationPerMl)} {formatDoseUnit(desiredUnit)}/mL
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span>Estimated vial uses</span>
                      <span className="text-white">{formatAmount(calculation.vialUses, 1)}</span>
                    </div>
                  </div>
                  {calculation.valid ? (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-4">
                        <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                          Practical insulin mark
                        </div>
                        <div className="mt-2 text-lg font-semibold text-white">
                          {formatAmount(calculation.roundedInsulinUnits, 0)} units
                        </div>
                        <div className="mt-1 text-sm text-slate-400">
                          Nearest whole-unit mark on a U-100 insulin syringe
                        </div>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-4">
                        <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                          Practical IM draw
                        </div>
                        <div className="mt-2 text-lg font-semibold text-white">
                          {formatAmount(calculation.roundedImDraw)} mL
                        </div>
                        <div className="mt-1 text-sm text-slate-400">
                          Rounded to a practical IM draw target
                        </div>
                      </div>
                    </div>
                  ) : null}
                  <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/50 p-4 text-sm text-slate-300">
                    {calculation.note}
                  </div>
                  {calculation.valid && (calculation.verySmallInsulinDraw || calculation.verySmallImDraw) ? (
                    <div className="mt-4 rounded-2xl border border-amber-400/20 bg-amber-400/10 p-4 text-sm text-amber-100">
                      {calculation.verySmallInsulinDraw
                        ? "This is a very small insulin draw. Double-check your math and make sure the barrel markings are readable before drawing."
                        : "This is a very small mL draw. Double-check the syringe markings before drawing."}
                    </div>
                  ) : null}
                </div>
              </Card>

              <Card className="space-y-4 p-5">
                <div className="flex items-center gap-2 text-white">
                  <Syringe className="h-4 w-4 text-cyan-300" />
                  <h3 className="text-lg font-semibold">Practical dosing reference</h3>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                      Per insulin unit
                    </div>
                    <div className="mt-2 text-lg font-semibold text-white">
                      {formatAmount(calculation.dosagePerInsulinUnit, 3)} {formatDoseUnit(desiredUnit)}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                      Per 1 mL
                    </div>
                    <div className="mt-2 text-lg font-semibold text-white">
                      {formatAmount(calculation.dosagePerMl, 2)} {formatDoseUnit(desiredUnit)}
                    </div>
                  </div>
                </div>
                <div className="space-y-2 text-sm leading-7 text-slate-300">
                  <p>U-100 insulin syringes always scale at 100 units per 1 mL, regardless of whether the barrel is 30U, 50U, or 100U.</p>
                  <p>The IM guide shows the same draw in milliliters, which is useful when the dose does not fit comfortably in an insulin syringe.</p>
                </div>
              </Card>

              <Card className="space-y-4 p-5">
                <div className="text-sm font-semibold text-white">Save this setup</div>
                <input
                  className="h-11 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 text-sm text-white"
                  onChange={(event) => setLabel(event.target.value)}
                  placeholder="e.g. BPC-157 5mg / 2mL"
                  value={label}
                />
                <div className="flex flex-wrap gap-2">
                  <Button disabled={!calculation.valid} onClick={() => void onSaveVial()} size="sm" variant="secondary">
                    <Save className="mr-2 h-4 w-4" />
                    Save preset
                  </Button>
                  <Button
                    disabled={!calculation.valid}
                    onClick={() =>
                      void copyToClipboard(
                        `${formatAmount(calculation.drawMl)} mL / ${formatAmount(calculation.insulinUnits, 1)} units`,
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
              </Card>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-6" id="draw-guides">
            <SyringeGuide
              amount={calculation.insulinUnits}
              amountLabel="units"
              mode="insulin"
              overCapacity={calculation.drawMl > syringeSize / 100}
              subtitle={`${syringeSize}U insulin syringe`}
              title="Insulin draw guide"
              total={syringeSize}
              totalLabel="units"
            />

            <SyringeGuide
              amount={calculation.drawMl}
              amountLabel="mL"
              mode="im"
              overCapacity={calculation.imOverCapacity}
              subtitle={`${imSyringeSize} mL IM syringe`}
              title="IM draw guide"
              total={imSyringeSize}
              totalLabel="mL"
            />
          </div>

          <div className="panel space-y-4 p-5">
            <div>
              <div className="eyebrow">Reusable presets</div>
              <h3 className="text-lg font-semibold text-white">Common vial setups</h3>
            </div>
            <div className="space-y-3">
              {savedVials.map((vial) => (
                <button
                  className="w-full rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition hover:bg-white/10"
                  key={vial.id}
                  onClick={() => {
                    setLabel(vial.label);
                    setSyringeType(vial.syringeType);
                    setSyringeSize(
                      vial.syringeType === "ml" && vial.syringeSize < 1 ? 1 : vial.syringeSize,
                    );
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
                    {formatAmount(vial.drawAmount, vial.drawUnitLabel === "units" ? 1 : 2)} {vial.drawUnitLabel} / {formatAmount(vial.vialUses, 1)} uses
                  </div>
                </button>
              ))}
              {!savedVials.length ? (
                <div className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-slate-400">
                  Save your most-used vial setups here so you can reopen practical reconstitution math quickly.
                </div>
              ) : null}
            </div>
          </div>

          <div className="panel space-y-4 p-5" id="bloodwork-checkpoints">
            <div>
              <div className="eyebrow">Bloodwork checkpoints</div>
              <h3 className="text-lg font-semibold text-white">Common markers worth checking</h3>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4 text-sm leading-7 text-slate-300">
              Use this as a quick reference for the markers people commonly bring up around peptides,
              PEDs, recovery, body composition, and endocrine questions. It is not a lab-interpretation
              engine, but it gives you a faster checklist before you dive into deeper reading or ask the assistant.
            </div>
            <div className="space-y-3">
              {BLOODWORK_CHECKPOINTS.map((item) => (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={item.label}>
                  <div className="text-sm font-semibold text-white">{item.label}</div>
                  <div className="mt-2 text-sm leading-7 text-slate-300">{item.why}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel space-y-4 p-5">
            <div>
              <div className="eyebrow">Recent calculations</div>
              <h3 className="text-lg font-semibold text-white">History</h3>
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
                  Calculation history appears here after you save or run dose math.
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
