import { parseJsonBody } from "@/lib/http";
import { jsonOk, withRouteHandler } from "@/lib/errors";
import { getOrganizationSettings, updateOrganizationSettings } from "@/lib/services/settings";
import { settingsUpdateSchema } from "@/lib/validators/settings";

export async function GET() {
  return withRouteHandler(async () => {
    const settings = await getOrganizationSettings();
    return jsonOk(settings);
  }, { route: "settings-get" });
}

export async function PATCH(request: Request) {
  return withRouteHandler(async () => {
    const payload = await parseJsonBody(request, settingsUpdateSchema);
    const settings = await updateOrganizationSettings(payload);
    return jsonOk(settings);
  }, { route: "settings-patch" });
}
