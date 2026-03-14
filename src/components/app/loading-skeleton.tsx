import { Card, CardContent } from "@/components/ui/card";

export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <Card className="animate-pulse">
      <CardContent className="space-y-4 p-6">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="space-y-3">
            <div className="h-4 w-1/3 rounded-full bg-slate-200" />
            <div className="h-4 w-full rounded-full bg-slate-200" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
