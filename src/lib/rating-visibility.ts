import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";

const VISIBILITY_ID = 1;

export async function getAnonymousRatingVisibility() {
  try {
    const settings = await prisma.ratingVisibility.findUnique({ where: { id: VISIBILITY_ID } });
    return { hideAnonymous: settings?.hideAnonymous ?? true, canChange: true };
  } catch (error) {
    // Keep public reads working before the settings migration reaches the database.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2021") {
      return { hideAnonymous: true, canChange: false };
    }
    throw error;
  }
}

export async function setAnonymousRatingVisibility(hideAnonymous: boolean) {
  await prisma.ratingVisibility.upsert({
    where: { id: VISIBILITY_ID },
    create: { id: VISIBILITY_ID, hideAnonymous },
    update: { hideAnonymous },
  });
}

export async function getPublicRatingFilter(): Promise<Prisma.RatingWhereInput> {
  const { hideAnonymous } = await getAnonymousRatingVisibility();
  if (!hideAnonymous) return {};

  return {
    user: {
      NOT: [
        { name: "" },
        { name: { equals: "Anonymous", mode: "insensitive" } },
        { email: "import@ratewings.local", name: "Unknown User" },
      ],
    },
  };
}
