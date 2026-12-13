import { createSupabaseServerClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";

function getSafeDestination(request: NextRequest): URL {
  const destination = request.nextUrl.searchParams.get("next");
  if (!destination || !destination.startsWith("/") || destination.startsWith("//")) {
    return new URL("/dashboard", request.url);
  }

  try {
    const url = new URL(destination, request.url);
    if (url.origin !== request.nextUrl.origin || destination.includes("\\")) {
      return new URL("/dashboard", request.url);
    }
    return url;
  } catch {
    return new URL("/dashboard", request.url);
  }
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (!code) {
    return NextResponse.redirect(new URL("/login?error=auth_callback", request.url));
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(new URL("/login?error=auth_callback", request.url));
  }

  return NextResponse.redirect(getSafeDestination(request));
}
