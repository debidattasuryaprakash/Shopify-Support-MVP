import { ConversationStatus } from "@prisma/client";

import { jsonOk, withRouteHandler } from "@/lib/errors";
import { parseSearchParams } from "@/lib/http";
import { listConversations } from "@/lib/services/conversations";
import { listConversationsQuerySchema } from "@/lib/validators/conversation";

export async function GET(request: Request) {
  return withRouteHandler(async () => {
    const query = parseSearchParams(request, listConversationsQuerySchema);
    const conversations = await listConversations({
      status: query.status ? (query.status as ConversationStatus) : undefined,
      search: query.search
    });

    return jsonOk(conversations);
  }, { route: "conversations-list" });
}
