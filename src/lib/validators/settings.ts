import { z } from "zod";

export const settingsUpdateSchema = z.object({
  supportEmail: z.string().email().optional().nullable(),
  supportBrandName: z.string().min(2).optional().nullable(),
  defaultHandoffMessage: z.string().min(8).max(400).optional().nullable(),
  widgetPrimaryColor: z.string().regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/).optional().nullable(),
  widgetWelcomeText: z.string().min(4).max(200).optional().nullable(),
  aiEscalationThreshold: z.number().min(0).max(1).optional()
});
