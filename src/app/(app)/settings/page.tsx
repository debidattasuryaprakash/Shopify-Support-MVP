import { SettingsForm } from "@/components/app/settings-form";
import { getOrganizationSettings } from "@/lib/services/settings";

export default async function SettingsPage() {
  const settings = await getOrganizationSettings();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-4xl font-semibold text-slate-950">Settings</h1>
        <p className="mt-2 text-slate-600">Tune the widget, AI escalation threshold, and handoff defaults.</p>
      </div>
      <SettingsForm
        initial={{
          supportEmail: settings.supportEmail,
          supportBrandName: settings.supportBrandName,
          defaultHandoffMessage: settings.defaultHandoffMessage,
          widgetPrimaryColor: settings.widgetPrimaryColor,
          widgetWelcomeText: settings.widgetWelcomeText,
          aiEscalationThreshold: settings.aiEscalationThreshold
        }}
      />
    </div>
  );
}
