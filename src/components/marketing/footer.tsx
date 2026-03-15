import Link from "next/link";

import { siteConfig } from "@/config/site";

export function Footer() {
  const isWaitlistMode = siteConfig.launchMode === "waitlist";

  return (
    <footer className="border-t border-slate-200/80">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-10 text-sm text-slate-500 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div>
          <p className="font-medium text-slate-700">{siteConfig.name}</p>
          <p>{siteConfig.description}</p>
        </div>
        <div className="flex gap-5">
          {!isWaitlistMode ? <Link href="/pricing">Pricing</Link> : null}
          {!isWaitlistMode ? <Link href="/signup">Sign up</Link> : null}
          <Link href="/early-access">Early access</Link>
        </div>
      </div>
    </footer>
  );
}
