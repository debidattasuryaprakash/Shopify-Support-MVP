import { OrganizationRole } from "@prisma/client";

import { requireCurrentOrganization } from "@/lib/auth/organization";
import { demoState } from "@/lib/demo";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { getActiveSubscriptionForOrganization } from "@/lib/services/billing";
import { getTeamSeatSnapshot } from "@/lib/services/usage";

export async function getTeamMembers() {
  if (env.DEMO_MODE) {
    return demoState.users.map((user) => ({
      id: `membership-${user.id}`,
      organizationId: demoState.organization.id,
      userId: user.id,
      role: user.role,
      user
    }));
  }

  const { organization } = await requireCurrentOrganization();

  return prisma.organizationMembership.findMany({
    where: {
      organizationId: organization.id
    },
    include: {
      user: true
    },
    orderBy: {
      createdAt: "asc"
    }
  });
}

export async function inviteTeamMember(input: { email: string; name: string; role: OrganizationRole }) {
  if (env.DEMO_MODE) {
    const seatSnapshot = await getTeamSeatSnapshot(demoState.organization.id, demoState.subscription.planKey);
    if (seatSnapshot.overLimit || seatSnapshot.used >= seatSnapshot.limit) {
      throw new AppError("Your current plan has reached the team-member limit.", 403, "TEAM_LIMIT_REACHED");
    }

    return {
      id: `membership-${Date.now()}`,
      organizationId: demoState.organization.id,
      userId: `user-${Date.now()}`,
      role: input.role,
      user: {
        id: `user-${Date.now()}`,
        email: input.email,
        name: input.name
      }
    };
  }

  const { organization } = await requireCurrentOrganization(OrganizationRole.ADMIN);
  const subscription = await getActiveSubscriptionForOrganization(organization.id);
  const seatSnapshot = await getTeamSeatSnapshot(organization.id, subscription?.planKey);

  if (seatSnapshot.overLimit || seatSnapshot.used >= seatSnapshot.limit) {
    throw new AppError("Your current plan has reached the team-member limit.", 403, "TEAM_LIMIT_REACHED");
  }

  const user = await prisma.user.upsert({
    where: {
      email: input.email.toLowerCase()
    },
    update: {
      name: input.name
    },
    create: {
      email: input.email.toLowerCase(),
      name: input.name
    }
  });

  const existingMembership = await prisma.organizationMembership.findUnique({
    where: {
      organizationId_userId: {
        organizationId: organization.id,
        userId: user.id
      }
    }
  });

  if (existingMembership) {
    throw new AppError("That teammate already belongs to this workspace.", 409, "TEAM_MEMBER_EXISTS");
  }

  return prisma.organizationMembership.create({
    data: {
      organizationId: organization.id,
      userId: user.id,
      role: input.role
    },
    include: {
      user: true
    }
  });
}
