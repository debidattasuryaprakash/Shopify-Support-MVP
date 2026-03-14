import { jsonOk, withRouteHandler } from "@/lib/errors";
import { resolveConversation } from "@/lib/services/conversations";
import { conversationIdSchema } from "@/lib/validators/conversation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_: Request, context: RouteContext) {
  return withRouteHandler(async () => {
    const params = conversationIdSchema.parse(await context.params);
    const result = await resolveConversation(params.id);
    return jsonOk(result);
  }, { route: "conversations-resolve" });
}
