import { NextResponse, type NextRequest } from "next/server";
import {
  attemptsBlocked,
  createUser,
  issueSession,
  isSuperAdmin,
  recordAttempt,
  revokeSession,
  SESSION_COOKIE,
  signIn,
  userCount,
  type AdminUser,
} from "@/lib/auth";
import { getControl } from "@/lib/control";

export const dynamic = "force-dynamic";

function origin(req: NextRequest): string {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!host) return req.nextUrl.origin;
  const proto = req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "");
  return `${proto}://${host}`;
}

function seeOther(req: NextRequest, path: string, cookie?: { value: string; expires?: Date }) {
  const base = origin(req);
  const res = NextResponse.redirect(new URL(path, base), 303);
  if (cookie) {
    res.cookies.set(SESSION_COOKIE, cookie.value, {
      httpOnly: true,
      sameSite: "lax",
      secure: base.startsWith("https://"),
      path: "/",
      ...(cookie.expires ? { expires: cookie.expires } : { maxAge: 0 }),
    });
  }
  return res;
}

async function signInWith(req: NextRequest, user: AdminUser, remember: boolean) {
  const session = await issueSession(user, {
    remember,
    userAgent: req.headers.get("user-agent") ?? "",
  });
  return seeOther(req, "/admin", { value: session.token, expires: session.expires });
}

function value(form: FormData, key: string): string {
  const raw = form.get(key);
  return typeof raw === "string" ? raw : "";
}

/**
 * Sign in, first-run owner setup and sign out as plain form posts. The cookie
 * rides on the 303 response, so the session exists before the browser follows
 * the redirect and the flow works with JavaScript off.
 */
export async function POST(req: NextRequest) {
  const form = await req.formData();
  const intent = value(form, "intent");

  if (intent === "logout") {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    if (token) await revokeSession(token);
    return seeOther(req, "/admin/login", { value: "" });
  }

  if (intent === "setup") {
    if ((await userCount()) > 0) return seeOther(req, "/admin/login/exists");

    const name = value(form, "name").trim();
    const email = value(form, "email").trim().toLowerCase();
    const password = value(form, "password");
    const confirm = value(form, "confirm");

    if (!name || !email.includes("@") || password.length < 10) {
      return seeOther(req, "/admin/login/setup-fields");
    }
    if (password !== confirm) return seeOther(req, "/admin/login/setup-match");

    return signInWith(req, await createUser({ name, email, password, role: "owner" }), false);
  }

  const email = value(form, "email").trim();
  const password = value(form, "password");
  if (!email || !password) return seeOther(req, "/admin/login/missing");
  if (await attemptsBlocked(email)) return seeOther(req, "/admin/login/locked");

  const user = await signIn(email, password);
  if (!user) {
    await recordAttempt(email, false);
    return seeOther(req, "/admin/login/credentials");
  }

  await recordAttempt(email, true);

  // When the desk is locked or frozen only super administrators get a session.
  // Credentials stay valid, so the notice can say so without leaking anything.
  const control = await getControl();
  if (control.admin.mode !== "open" && !isSuperAdmin(user)) {
    return seeOther(req, "/admin/login/desk-closed");
  }

  return signInWith(req, user, value(form, "remember") === "on");
}
