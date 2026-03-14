import { jsonOk, withRouteHandler } from "@/lib/errors";
import { triggerKnowledgeSourceProcessing } from "@/lib/services/knowledge";
import { sourceIdSchema } from "@/lib/validators/kb";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(_: Request, context: RouteContext) {
  return withRouteHandler(async () => {
    const params = sourceIdSchema.parse(await context.params);
    const result = await triggerKnowledgeSourceProcessing(params.id);
    return jsonOk(result);
  }, { route: "kb-sources-process" });
}
