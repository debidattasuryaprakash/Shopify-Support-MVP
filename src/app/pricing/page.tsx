import { PricingCards } from "@/components/marketing/pricing-cards";
import { SectionHeading } from "@/components/marketing/section-heading";

export default function PricingPage() {
  return (
    <section className="px-6 py-20 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          eyebrow="Pricing"
          title="Start lean, then layer in automation"
          description="These launch plans are designed for early Shopify brands that want to reduce support load before building a larger CX stack."
        />
        <div className="mt-12">
          <PricingCards />
        </div>
      </div>
    </section>
  );
}
