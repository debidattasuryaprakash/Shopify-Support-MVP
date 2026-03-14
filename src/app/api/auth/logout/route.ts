import { clearUserSession } from "@/lib/auth/session";
import { jsonOk, withRouteHandler } from "@/lib/errors";

export async function POST() {
  return withRouteHandler(async () => {
    await clearUserSession();
    return jsonOk({ loggedOut: true });
  }, { route: "auth-logout" });
}
