import { OrganizationRole } from "@prisma/client";

import { requireCurrentOrganization } from "@/lib/auth/organization";
import { demoState } from "@/lib/demo";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";

export async function getOrganizationSettings() {
  if (env.DEMO_MODE) {
    return demoState.settings;
  }

  const { organization } = await requireCurrentOrganization();

  return prisma.organizationSettings.upsert({
    where: {
      organizationId: organization.id
    },
    update: {},
    create: {
      organizationId: organization.id,
      supportBrandName: organization.name
    }
  });
}

export async function updateOrganizationSettings(input: {
  supportEmail?: string | null;
  supportBrandName?: string | null;
  defaultHandoffMessage?: string | null;
  widgetPrimaryColor?: string | null;
  widgetWelcomeText?: string | null;
  aiEscalationThreshold?: number;
}) {
  if (env.DEMO_MODE) {
    Object.assign(demoState.settings, input, { updatedAt: new Date() });
    return demoState.settings;
  }

  const { organization } = await requireCurrentOrganization(OrganizationRole.ADMIN);

  return prisma.organizationSettings.upsert({
    where: {
      organizationId: organization.id
    },
    update: input,
    create: {
      organizationId: organization.id,
      supportBrandName: input.supportBrandName ?? organization.name,
      supportEmail: input.supportEmail ?? null,
      defaultHandoffMessage: input.defaultHandoffMessage ?? null,
      widgetPrimaryColor: input.widgetPrimaryColor ?? null,
      widgetWelcomeText: input.widgetWelcomeText ?? null,
      aiEscalationThreshold: input.aiEscalationThreshold ?? 0.72
    }
  });
}
