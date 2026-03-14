import { z } from "zod";

export const inviteTeamMemberSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2),
  role: z.enum(["OWNER", "ADMIN", "AGENT", "VIEWER"])
});
