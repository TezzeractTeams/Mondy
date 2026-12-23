import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { clerkConfigured } from "@/lib/admin/config";

// CLERK_JWT_KEY is optional: with it, sessions are verified without calling Clerk.
const clerk = clerkMiddleware({ jwtKey: process.env.CLERK_JWT_KEY });

/** Only the admin area uses Clerk; access is decided in `lib/admin/auth`, not here. */
export default function proxy(request: NextRequest, event: NextFetchEvent) {
  // Without keys Clerk throws. The pages themselves stay locked.
  return clerkConfigured() ? clerk(request, event) : NextResponse.next();
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
