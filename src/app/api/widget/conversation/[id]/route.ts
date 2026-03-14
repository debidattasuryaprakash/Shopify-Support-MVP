import { jsonOk, withRouteHandler } from "@/lib/errors";
import { parseSearchParams } from "@/lib/http";
import { getWidgetConversation } from "@/lib/services/widget";
import { conversationIdSchema } from "@/lib/validators/conversation";
import { widgetConversationQuerySchema } from "@/lib/validators/widget";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  return withRouteHandler(async () => {
    const params = conversationIdSchema.parse(await context.params);
    const query = parseSearchParams(request, widgetConversationQuerySchema);
    const conversation = await getWidgetConversation(params.id, query.token);
    return jsonOk(conversation);
  }, { route: "widget-conversation" });
}
