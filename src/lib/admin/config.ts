/** Plain module: the proxy, the layout and server code all read it. */
export const clerkConfigured = () =>
  Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() && process.env.CLERK_SECRET_KEY?.trim());

/** Clerk user ids allowed into the dashboard. Empty means nobody. */
export const adminUserIds = () =>
  (process.env.ADMIN_CLERK_USER_IDS ?? "").split(",").map((id) => id.trim()).filter(Boolean);
