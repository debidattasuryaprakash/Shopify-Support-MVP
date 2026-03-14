"use client";

import { motion } from "framer-motion";

import { Card, CardContent } from "@/components/ui/card";

export type MetricCardItem = {
  label: string;
  value: string;
  hint: string;
};

export function MetricsCards({ items }: { items: MetricCardItem[] }) {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
      {items.map((item, index) => (
        <motion.div key={item.label} animate={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 12 }} transition={{ delay: index * 0.06 }}>
          <Card>
            <CardContent className="p-6">
              <p className="text-sm font-medium text-slate-500">{item.label}</p>
              <p className="mt-3 text-4xl font-semibold text-slate-950">{item.value}</p>
              <p className="mt-2 text-sm text-slate-600">{item.hint}</p>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
