import { cn } from "@/lib/utils";

function classifyBmi(bmi: number) {
  if (bmi < 18.5) return { label: "Underweight", color: "text-blue-700 dark:text-blue-300" };
  if (bmi < 25) return { label: "Healthy weight", color: "text-emerald-700 dark:text-emerald-300" };
  if (bmi < 30) return { label: "Overweight", color: "text-amber-700 dark:text-amber-300" };
  return { label: "Obese", color: "text-red-700 dark:text-red-300" };
}

export function BMIClassificationHelper({ bmi }: { bmi?: number }) {
  if (bmi === undefined || !Number.isFinite(bmi) || bmi <= 0) return null;
  const { label, color } = classifyBmi(bmi);

  return (
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs">
      <span className={cn("font-semibold", color)}>BMI category: {label}</span>
      <span className="text-slate-600 dark:text-slate-400">Healthy range 18.5–24.9</span>
    </p>
  );
}
