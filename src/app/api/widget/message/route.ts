import { jsonOk, withRouteHandler } from "@/lib/errors";
import { parseJsonBody } from "@/lib/http";
import { sendWidgetMessage } from "@/lib/services/widget";
import { widgetMessageSchema } from "@/lib/validators/widget";

export async function POST(request: Request) {
  return withRouteHandler(async () => {
    const payload = await parseJsonBody(request, widgetMessageSchema);
    const conversation = await sendWidgetMessage(payload);
    return jsonOk(conversation);
  }, { route: "widget-message" });
}
