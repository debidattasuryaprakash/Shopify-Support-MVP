export type LaunchMode = "full" | "waitlist";

export function getLaunchMode(): LaunchMode {
  const mode = process.env.NEXT_PUBLIC_LAUNCH_MODE;
  return mode === "waitlist" ? "waitlist" : "full";
}

export function isWaitlistOnlyMode() {
  return process.env.NODE_ENV === "production" && getLaunchMode() === "waitlist";
}
