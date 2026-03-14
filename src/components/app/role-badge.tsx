import { OrganizationRole } from "@prisma/client";

import { cn } from "@/lib/utils";

const toneMap: Record<OrganizationRole, string> = {
  OWNER: "bg-slate-950 text-white",
  ADMIN: "bg-sky-100 text-sky-700",
  AGENT: "bg-emerald-100 text-emerald-700",
  VIEWER: "bg-slate-100 text-slate-700"
};

export function RoleBadge({ role }: { role: OrganizationRole }) {
  return <span className={cn("inline-flex rounded-full px-3 py-1 text-xs font-semibold", toneMap[role])}>{role.toLowerCase()}</span>;
}
