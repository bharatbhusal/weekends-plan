import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/authz";
import { isModerator, SessionUser } from "@/types/user";

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

type Guard = { user: SessionUser } | { response: NextResponse };

export async function requireModApi(): Promise<Guard> {
  const user = await getSessionUser();
  if (!user) {
    return {
      response: errorResponse("UNAUTHENTICATED", "Sign in first.", 401),
    };
  }
  if (!isModerator(user.role)) {
    return {
      response: errorResponse(
        "FORBIDDEN",
        "Moderator access required.",
        403,
      ),
    };
  }
  return { user };
}

export async function requireAdminApi(): Promise<Guard> {
  const user = await getSessionUser();
  if (!user) {
    return {
      response: errorResponse("UNAUTHENTICATED", "Sign in first.", 401),
    };
  }
  if (user.role !== "admin") {
    return {
      response: errorResponse("FORBIDDEN", "Admin access required.", 403),
    };
  }
  return { user };
}

export { errorResponse };
