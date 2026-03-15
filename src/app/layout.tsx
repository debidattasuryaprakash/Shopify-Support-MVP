import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

import { siteConfig } from "@/config/site";
import { ToastProvider } from "@/components/providers/toast-provider";
import { RootShell } from "@/components/layout/root-shell";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} | AI Support Agent for Shopify Stores`,
    template: `%s | ${siteConfig.name}`
  },
  description: siteConfig.description
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <ToastProvider>
          <RootShell>{children}</RootShell>
        </ToastProvider>
      </body>
    </html>
  );
}
