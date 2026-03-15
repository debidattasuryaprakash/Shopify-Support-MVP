"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import { Footer } from "@/components/marketing/footer";
import { Navbar } from "@/components/marketing/navbar";

const appPrefixes = ["/dashboard", "/inbox", "/knowledge-base", "/shopify", "/widget", "/analytics", "/billing", "/settings", "/team"];

export function RootShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAppRoute = mounted && appPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  if (isAppRoute) {
    return <>{children}</>;
  }

  return (
    <div className="relative flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
