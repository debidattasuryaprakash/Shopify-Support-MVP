import { OrganizationRole } from "@prisma/client";

const roleRank: Record<OrganizationRole, number> = {
  OWNER: 4,
  ADMIN: 3,
  AGENT: 2,
  VIEWER: 1
};

export function hasRequiredRole(role: OrganizationRole, minimumRole: OrganizationRole) {
  return roleRank[role] >= roleRank[minimumRole];
}
