import { parseJsonBody, parseSearchParams } from "@/lib/http";
import { jsonOk, withRouteHandler } from "@/lib/errors";
import { createSourceSchema, listSourcesQuerySchema } from "@/lib/validators/kb";
import { createKnowledgeSource, listKnowledgeSources } from "@/lib/services/knowledge";

export async function GET(request: Request) {
  return withRouteHandler(async () => {
    const query = parseSearchParams(request, listSourcesQuerySchema);
    const sources = await listKnowledgeSources(query.status);
    return jsonOk(sources);
  }, { route: "kb-sources-list" });
}

export async function POST(request: Request) {
  return withRouteHandler(async () => {
    const payload = await parseJsonBody(request, createSourceSchema);
    const source = await createKnowledgeSource(payload);
    return jsonOk(source, { status: 201 });
  }, { route: "kb-sources-create" });
}
