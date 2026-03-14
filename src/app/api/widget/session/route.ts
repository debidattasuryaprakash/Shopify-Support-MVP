import { jsonOk, withRouteHandler } from "@/lib/errors";
import { parseJsonBody } from "@/lib/http";
import { createWidgetSession } from "@/lib/services/widget";
import { widgetSessionSchema } from "@/lib/validators/widget";

export async function POST(request: Request) {
  return withRouteHandler(async () => {
    const payload = await parseJsonBody(request, widgetSessionSchema);
    const session = await createWidgetSession(payload);
    return jsonOk(session, { status: 201 });
  }, { route: "widget-session" });
}
