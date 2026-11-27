import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "rw_admin";
const SESSION_SECONDS = 24 * 60 * 60;

function signature(password: string, expires: string) {
  return createHmac("sha256", password).update(`ratewings:admin:${expires}`).digest();
}

export async function isAdmin() {
  const password = process.env.ADMIN_PASSWORD;
  const token = (await cookies()).get(COOKIE)?.value;
  if (!password || !token) return false;

  const [expires, digest, ...extra] = token.split(".");
  if (!/^\d+$/.test(expires) || Number(expires) <= Date.now() || !digest || extra.length) return false;

  const expected = signature(password, expires);
  const actual = Buffer.from(digest, "base64url");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function startAdminSession(enteredPassword: FormDataEntryValue | null) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || typeof enteredPassword !== "string") return false;

  const hash = (value: string) => createHash("sha256").update(value).digest();
  if (!timingSafeEqual(hash(enteredPassword), hash(password))) return false;

  const expires = String(Date.now() + SESSION_SECONDS * 1000);
  const token = `${expires}.${signature(password, expires).toString("base64url")}`;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_SECONDS,
  });
  return true;
}
