"use server";

import { cookies } from "next/headers";
import { HIDE_WINGSTOP_COOKIE } from "@/lib/public-visibility";

export async function setWingstopHidden(formData: FormData) {
  const cookieStore = await cookies();

  if (formData.get("hideWingstop") === "1") {
    cookieStore.set(HIDE_WINGSTOP_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  } else {
    cookieStore.delete(HIDE_WINGSTOP_COOKIE);
  }
}
