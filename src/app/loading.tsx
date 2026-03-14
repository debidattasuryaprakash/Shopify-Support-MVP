import { Card, CardContent } from "@/components/ui/card";

export default function Loading() {
  return (
    <section className="px-6 py-20 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index} className="animate-pulse">
            <CardContent className="space-y-4 p-6">
              <div className="h-12 w-12 rounded-2xl bg-slate-200" />
              <div className="h-6 w-2/3 rounded-full bg-slate-200" />
              <div className="h-4 w-full rounded-full bg-slate-200" />
              <div className="h-4 w-4/5 rounded-full bg-slate-200" />
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
