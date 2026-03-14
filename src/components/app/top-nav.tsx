"use client";

import { useTransition } from "react";
import { LogOut } from "lucide-react";

import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

type OrganizationOption = {
  id: string;
  name: string;
  role: string;
};

export function TopNav({
  organizations,
  activeOrganizationId,
  userName
}: {
  organizations: OrganizationOption[];
  activeOrganizationId: string;
  userName: string;
}) {
  const [isPending, startTransition] = useTransition();
  const { showToast } = useToast();

  return (
    <div className="flex flex-col gap-4 rounded-[2rem] border border-white/70 bg-white/80 px-5 py-4 shadow-sm backdrop-blur lg:flex-row lg:items-center lg:justify-between">
      <div>
        <p className="text-sm text-slate-500">Signed in as</p>
        <p className="font-semibold text-slate-950">{userName}</p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Select
          className="sm:w-64"
          defaultValue={activeOrganizationId}
          onChange={(event) =>
            startTransition(async () => {
              const response = await fetch("/api/organizations/switch", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ organizationId: event.target.value })
              });

              if (!response.ok) {
                showToast({ title: "Switch failed", description: "Unable to change workspace.", variant: "error" });
                return;
              }

              showToast({ title: "Workspace updated", description: "The active organization has been switched.", variant: "success" });
              window.location.reload();
            })
          }
        >
          {organizations.map((organization) => (
            <option key={organization.id} value={organization.id}>
              {organization.name} ({organization.role.toLowerCase()})
            </option>
          ))}
        </Select>
        <Button
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              window.location.href = "/login";
            })
          }
          variant="outline"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Log out
        </Button>
      </div>
    </div>
  );
}
