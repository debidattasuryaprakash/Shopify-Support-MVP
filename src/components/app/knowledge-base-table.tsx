import Link from "next/link";

import { StatusBadge } from "@/components/app/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function KnowledgeBaseTable({
  sources
}: {
  sources: Array<{
    id: string;
    title: string;
    type: string;
    processingStatus: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
    updatedAt: string;
    chunkCount: number;
  }>;
}) {
  return (
    <Card>
      <CardContent className="overflow-x-auto p-0">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-slate-500">
            <tr>
              <th className="px-6 py-4 font-medium">Source</th>
              <th className="px-6 py-4 font-medium">Type</th>
              <th className="px-6 py-4 font-medium">Status</th>
              <th className="px-6 py-4 font-medium">Chunks</th>
              <th className="px-6 py-4 font-medium">Updated</th>
              <th className="px-6 py-4" />
            </tr>
          </thead>
          <tbody>
            {sources.map((source) => (
              <tr key={source.id} className="border-b border-slate-100 last:border-0">
                <td className="px-6 py-4 font-medium text-slate-950">{source.title}</td>
                <td className="px-6 py-4 uppercase text-slate-500">{source.type}</td>
                <td className="px-6 py-4">
                  <StatusBadge status={source.processingStatus} />
                </td>
                <td className="px-6 py-4 text-slate-600">{source.chunkCount}</td>
                <td className="px-6 py-4 text-slate-600">{new Date(source.updatedAt).toLocaleDateString()}</td>
                <td className="px-6 py-4">
                  <Button asChild size="sm" variant="secondary">
                    <Link href={`/knowledge-base/${source.id}`}>View</Link>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
