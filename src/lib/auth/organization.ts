import { OrganizationRole } from "@prisma/client";

import { demoState } from "@/lib/demo";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { hasRequiredRole } from "@/lib/auth/roles";
import { requireSession } from "@/lib/auth/session";

export async function requireCurrentOrganization(minimumRole?: OrganizationRole) {
  const session = await requireSession();
  const memberships = session.user.memberships;
  const fallbackOrganizationId = memberships[0]?.organizationId;
  const activeOrganizationId = session.activeOrganizationId ?? fallbackOrganizationId;

  if (!activeOrganizationId) {
    throw new AppError("No organization is available for this account.", 403, "NO_ORGANIZATION");
  }

  const membership = memberships.find((item: (typeof memberships)[number]) => item.organizationId === activeOrganizationId);

  if (!membership) {
    throw new AppError("You do not have access to this organization.", 403, "ORG_ACCESS_DENIED");
  }

  if (minimumRole && !hasRequiredRole(membership.role, minimumRole)) {
    throw new AppError("You do not have permission for this action.", 403, "INSUFFICIENT_ROLE");
  }

  return {
    session,
    organization: membership.organization,
    membership
  };
}

export async function switchActiveOrganization(userId: string, organizationId: string) {
  if (env.DEMO_MODE) {
    if (userId && organizationId === demoState.organization.id) {
      return demoState.organization;
    }

    throw new AppError("You do not have access to that organization.", 403, "ORG_ACCESS_DENIED");
  }

  const membership = await prisma.organizationMembership.findUnique({
    where: {
      organizationId_userId: {
        organizationId,
        userId
      }
    },
    include: {
      organization: true
    }
  });

  if (!membership) {
    throw new AppError("You do not have access to that organization.", 403, "ORG_ACCESS_DENIED");
  }

  return membership.organization;
}
