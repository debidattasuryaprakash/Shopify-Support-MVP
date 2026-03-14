import { z } from "zod";

export const earlyAccessLeadSchema = z.object({
  name: z.string().min(2, "Please enter your name."),
  email: z.string().email("Please use a valid work email."),
  storeUrl: z
    .string()
    .url("Store URL must be a valid URL.")
    .refine((value) => value.startsWith("http://") || value.startsWith("https://"), {
      message: "Store URL must include http:// or https://."
    }),
  estimatedMonthlyVolume: z.coerce
    .number()
    .int()
    .min(1, "Monthly support volume must be at least 1.")
    .max(1000000, "Monthly support volume looks too high."),
  biggestSupportIssue: z
    .string()
    .min(12, "Tell us a bit more about the biggest support issue.")
    .max(500, "Please keep this under 500 characters.")
});

export type EarlyAccessLeadInput = z.infer<typeof earlyAccessLeadSchema>;
