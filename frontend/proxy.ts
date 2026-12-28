import { NextResponse, type NextRequest } from "next/server";
import { decideToolRoute } from "@/features/tools/routing";

export function proxy(request: NextRequest) {
  const decision = decideToolRoute(request.nextUrl.pathname);

  if (decision.kind === "redirect") {
    const url = request.nextUrl.clone();
    url.pathname = decision.location;
    return NextResponse.redirect(url, 301);
  }

  if (decision.kind === "not-found") {
    // Rewrite to a path with no route so Next.js serves the not-found page with a 404 status.
    const url = request.nextUrl.clone();
    url.pathname = "/_unknown-tool";
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/tools/:slug",
};
