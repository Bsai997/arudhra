import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }

          response = NextResponse.next({ request });

          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  try {
    await supabase.auth.getClaims();
  } catch (error) {
    if (
      typeof error !== "object" ||
      error === null ||
      !("name" in error) ||
      error.name !== "AuthApiError" ||
      !("code" in error) ||
      error.code !== "refresh_token_not_found"
    ) {
      throw error;
    }

    const response = NextResponse.next({ request });
    for (const { name } of request.cookies.getAll()) {
      if (/^sb-.+-auth-token(?:\.\d+)?$/.test(name)) {
        request.cookies.delete(name);
        response.cookies.set(name, "", { path: "/", maxAge: 0 });
      }
    }
    return response;
  }

  return response;
}
