import { cookies } from "next/headers";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { getPublicRatingFilter } from "@/lib/rating-visibility";

export const HIDE_WINGSTOP_COOKIE = "rw_hide_wingstop";

const WINGSTOP_NAME = "(^|[^a-z0-9])(wing[[:space:]_.-]*stop|wingspot)([^a-z0-9]|$)";

async function getWingstopVisibility(): Promise<{
  hideWingstop: boolean;
  spotWhere: Prisma.SpotWhereInput;
}> {
  const hideWingstop = (await cookies()).get(HIDE_WINGSTOP_COOKIE)?.value === "1";
  if (!hideWingstop) return { hideWingstop, spotWhere: {} };

  const matches = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Spot" WHERE lower(name COLLATE "C") ~ ${WINGSTOP_NAME}
  `;

  return { hideWingstop, spotWhere: { id: { notIn: matches.map(({ id }) => id) } } };
}

export async function getPublicVisibility() {
  const [spotVisibility, ratingWhere] = await Promise.all([
    getWingstopVisibility(),
    getPublicRatingFilter(),
  ]);
  return { ...spotVisibility, ratingWhere };
}
