"use client";

import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function SearchFilterBar({
  search,
  onSearchChange,
  status,
  onStatusChange,
  statuses
}: {
  search: string;
  onSearchChange: (value: string) => void;
  status: string;
  onStatusChange: (value: string) => void;
  statuses: Array<{ label: string; value: string }>;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input className="pl-10" placeholder="Search by customer, subject, or message" value={search} onChange={(event) => onSearchChange(event.target.value)} />
      </div>
      <Select className="sm:w-56" value={status} onChange={(event) => onStatusChange(event.target.value)}>
        {statuses.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </Select>
    </div>
  );
}
