import Link from "next/link";

import { EmptyState } from "@/components/app/empty-state";
import { KnowledgeBaseTable } from "@/components/app/knowledge-base-table";
import { Button } from "@/components/ui/button";
import { listKnowledgeSources } from "@/lib/services/knowledge";

export default async function KnowledgeBasePage() {
  const sources = await listKnowledgeSources();

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-4xl font-semibold text-slate-950">Knowledge base</h1>
          <p className="mt-2 text-slate-600">Manage the support content the AI agent can safely cite and rely on.</p>
        </div>
        <Button asChild>
          <Link href="/knowledge-base/upload">Upload source</Link>
        </Button>
      </div>
      {sources.length ? (
        <KnowledgeBaseTable
          sources={sources.map((source) => ({
            id: source.id,
            title: source.title,
            type: source.type,
            processingStatus: source.processingStatus,
            updatedAt: source.updatedAt.toISOString(),
            chunkCount: source._count.chunks
          }))}
        />
      ) : (
        <EmptyState title="No sources yet" description="Add FAQ content, plain text, or a URL to start grounding AI answers." ctaHref="/knowledge-base/upload" ctaLabel="Add first source" />
      )}
    </div>
  );
}
