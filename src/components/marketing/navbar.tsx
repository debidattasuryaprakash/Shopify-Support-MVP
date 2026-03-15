import Link from "next/link";
import type { Route } from "next";

import { siteConfig } from "@/config/site";
import { Button } from "@/components/ui/button";

export function Navbar() {
  const isWaitlistMode = siteConfig.launchMode === "waitlist";
  const navItems = isWaitlistMode ? [{ href: "/early-access", label: "Early Access" }] : siteConfig.nav;

  return (
    <header className="sticky top-0 z-40 border-b border-white/60 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
        <Link className="flex items-center gap-3" href={isWaitlistMode ? "/early-access" : "/"}>
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-950 text-sm font-semibold text-white shadow-lg shadow-slate-950/20">
            SB
          </div>
          <div>
            <div className="text-sm font-semibold tracking-wide text-slate-950">{siteConfig.name}</div>
            <div className="text-xs text-slate-500">Shopify AI support copilot</div>
          </div>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {navItems.map((item) => (
            <Link key={item.href} className="text-sm font-medium text-slate-600 transition-colors hover:text-slate-950" href={item.href as Route}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {!isWaitlistMode ? (
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Log in</Link>
            </Button>
          ) : null}
          <Button asChild size="sm">
            <Link href="/early-access">Join early access</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
