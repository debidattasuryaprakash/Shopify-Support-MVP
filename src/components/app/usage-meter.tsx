import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function UsageMeter({
  used,
  limit,
  label,
  warning,
  overLimit
}: {
  used: number;
  limit: number;
  label: string;
  warning?: boolean;
  overLimit?: boolean;
}) {
  const percent = limit > 0 ? (used / limit) * 100 : 0;

  return (
    <Card className={cn(overLimit ? "border-rose-200" : warning ? "border-amber-200" : "")}>
      <CardContent className="space-y-4 p-6">
        <div className="flex items-center justify-between">
          <p className="font-medium text-slate-950">{label}</p>
          <p className={cn("text-sm", overLimit ? "text-rose-600" : warning ? "text-amber-600" : "text-slate-500")}>
            {used} / {limit}
          </p>
        </div>
        <Progress value={percent} />
        <p className={cn("text-sm", overLimit ? "text-rose-600" : warning ? "text-amber-600" : "text-slate-600")}>
          {overLimit
            ? "AI auto-replies are paused until usage resets or the plan is upgraded."
            : warning
              ? `${Math.round(percent)}% of this month’s included usage has been consumed.`
              : `${Math.round(percent)}% of this month’s included usage has been consumed.`}
        </p>
      </CardContent>
    </Card>
  );
}
