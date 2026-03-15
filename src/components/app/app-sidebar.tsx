"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { BarChart3, BookOpen, CreditCard, LayoutDashboard, MessageSquareMore, Puzzle, Settings2, Store, Users } from "lucide-react";

import { cn } from "@/lib/utils";

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/inbox", label: "Inbox", icon: MessageSquareMore },
  { href: "/knowledge-base", label: "Knowledge Base", icon: BookOpen },
  { href: "/shopify", label: "Shopify", icon: Store },
  { href: "/widget", label: "Widget", icon: Puzzle },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/billing", label: "Billing", icon: CreditCard },
  { href: "/team", label: "Team", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings2 }
] as const;

export function AppSidebar() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <aside className="hidden w-72 shrink-0 border-r border-white/60 bg-slate-950 px-5 py-6 text-slate-200 lg:block">
      <Link className="flex items-center gap-3 px-3" href={"/dashboard" as Route}>
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-sm font-semibold text-slate-950">SB</div>
        <div>
          <p className="font-semibold">Supportbase</p>
          <p className="text-sm text-slate-400">AI support ops</p>
        </div>
      </Link>
      <nav className="mt-10 space-y-1">
        {navigation.map((item) => {
          const active = mounted && (pathname === item.href || pathname.startsWith(`${item.href}/`));
          return (
            <Link
              key={item.href}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-colors",
                active ? "bg-white text-slate-950" : "text-slate-300 hover:bg-white/10 hover:text-white"
              )}
              href={item.href}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
