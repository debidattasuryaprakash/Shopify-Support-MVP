import { ConversationStatus, ProcessingStatus, SubscriptionStatus } from "@prisma/client";

import { cn } from "@/lib/utils";

type StatusValue = ConversationStatus | ProcessingStatus | SubscriptionStatus | "invited";

const labelMap: Record<string, string> = {
  OPEN: "Open",
  AI_ANSWERED: "AI answered",
  NEEDS_HUMAN: "Needs human",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
  PENDING: "Pending",
  PROCESSING: "Processing",
  COMPLETED: "Completed",
  FAILED: "Failed",
  TRIALING: "Trialing",
  ACTIVE: "Active",
  PAST_DUE: "Past due",
  CANCELED: "Canceled",
  INCOMPLETE: "Incomplete",
  invited: "Invited"
};

const toneMap: Record<string, string> = {
  OPEN: "border-sky-200 bg-sky-50 text-sky-700",
  AI_ANSWERED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  NEEDS_HUMAN: "border-amber-200 bg-amber-50 text-amber-700",
  RESOLVED: "border-slate-200 bg-slate-100 text-slate-700",
  CLOSED: "border-slate-200 bg-slate-200 text-slate-700",
  PENDING: "border-slate-200 bg-slate-100 text-slate-700",
  PROCESSING: "border-amber-200 bg-amber-50 text-amber-700",
  COMPLETED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  FAILED: "border-rose-200 bg-rose-50 text-rose-700",
  TRIALING: "border-sky-200 bg-sky-50 text-sky-700",
  ACTIVE: "border-emerald-200 bg-emerald-50 text-emerald-700",
  PAST_DUE: "border-amber-200 bg-amber-50 text-amber-700",
  CANCELED: "border-rose-200 bg-rose-50 text-rose-700",
  INCOMPLETE: "border-slate-200 bg-slate-100 text-slate-700",
  invited: "border-violet-200 bg-violet-50 text-violet-700"
};

export function StatusBadge({ status }: { status: StatusValue }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold", toneMap[status])}>
      {labelMap[status]}
    </span>
  );
}
