import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/app/status-badge";
import { getKnowledgeSource } from "@/lib/services/knowledge";

export default async function KnowledgeSourceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const source = await getKnowledgeSource(id);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-3xl">{source.title}</CardTitle>
            <p className="mt-2 text-sm text-slate-500">{source.type}</p>
          </div>
          <StatusBadge status={source.processingStatus} />
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Chunks</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {source.chunks.map((chunk) => (
            <div key={chunk.id} className="rounded-[1.5rem] border border-slate-200 px-4 py-4">
              <p className="text-sm leading-7 text-slate-700">{chunk.content}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
