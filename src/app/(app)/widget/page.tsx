import { InstallSnippetCard } from "@/components/app/install-snippet-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireCurrentOrganization } from "@/lib/auth/organization";
import { getOrganizationSettings } from "@/lib/services/settings";
import { siteConfig } from "@/config/site";

export default async function WidgetPage() {
  const { organization } = await requireCurrentOrganization();
  const settings = await getOrganizationSettings();
  const snippet = `<script
  src="${siteConfig.url}/supportbase-widget.js"
  data-org="${organization.slug}"
  data-theme-color="${settings.widgetPrimaryColor ?? "#1D4ED8"}"
  data-welcome-text="${settings.widgetWelcomeText ?? "Hi there. How can we help?"}"
></script>`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-semibold text-slate-950">Widget installation</h1>
        <p className="mt-2 text-slate-600">Install the embeddable chat widget, then let AI answer with your support knowledge.</p>
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <InstallSnippetCard snippet={snippet} />
        <Card>
          <CardHeader>
            <CardTitle>Widget behavior</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-7 text-slate-600">
            <p>The launcher persists the visitor token in local storage, opens a collapsible panel, and uses your workspace’s theme color and welcome text.</p>
            <p>Customer messages are routed through the public widget routes, logged as chat widget conversations, then passed into the AI response flow with citation-bound retrieval.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
