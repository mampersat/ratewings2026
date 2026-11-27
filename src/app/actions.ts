"use server";

import { cookies } from "next/headers";
import { HIDE_WINGSTOP_COOKIE } from "@/lib/public-visibility";

export async function setWingstopHidden(formData: FormData) {
  const value = formData.get("hideWingstop");
  if (value !== "0" && value !== "1") return;

  (await cookies()).set(HIDE_WINGSTOP_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}
