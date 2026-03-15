export const siteConfig = {
  name: "Supportbase",
  description:
    "AI support agent for Shopify stores that resolves repetitive tickets, drafts high-confidence responses, and routes edge cases to humans.",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  launchMode: process.env.NEXT_PUBLIC_LAUNCH_MODE ?? "full",
  nav: [
    { href: "/", label: "Product" },
    { href: "/pricing", label: "Pricing" },
    { href: "/early-access", label: "Early Access" },
    { href: "/login", label: "Login" }
  ],
  pricing: [
    {
      name: "Starter",
      price: "$99",
      description: "For emerging Shopify teams replacing repetitive macros with AI-backed support.",
      features: ["1 Shopify store", "2,500 AI responses / month", "Shared inbox foundation", "RAG knowledge ingestion"],
      cta: "Join Early Access"
    },
    {
      name: "Growth",
      price: "$299",
      description: "For support-led brands that want fast handoff and stronger response coverage.",
      features: ["3 Shopify stores", "10,000 AI responses / month", "Priority knowledge syncs", "Advanced handoff rules"],
      cta: "Talk to Sales"
    }
  ]
} as const;
