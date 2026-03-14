import { jsonOk, withRouteHandler } from "@/lib/errors";
import { deleteKnowledgeSource, getKnowledgeSource } from "@/lib/services/knowledge";
import { sourceIdSchema } from "@/lib/validators/kb";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(_: Request, context: RouteContext) {
  return withRouteHandler(async () => {
    const params = sourceIdSchema.parse(await context.params);
    const source = await getKnowledgeSource(params.id);
    return jsonOk(source);
  }, { route: "kb-sources-get" });
}

export async function DELETE(_: Request, context: RouteContext) {
  return withRouteHandler(async () => {
    const params = sourceIdSchema.parse(await context.params);
    const result = await deleteKnowledgeSource(params.id);
    return jsonOk(result);
  }, { route: "kb-sources-delete" });
}
