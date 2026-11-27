import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-session";
import { prisma } from "@/lib/db";

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { primaryId, secondaryIds } = await req.json();
  if (!primaryId || !Array.isArray(secondaryIds) || secondaryIds.length === 0) {
    return NextResponse.json({ error: "Invalid spot IDs" }, { status: 400 });
  }
  if (secondaryIds.includes(primaryId)) {
    return NextResponse.json({ error: "Primary cannot be in secondaries" }, { status: 400 });
  }

  await prisma.rating.updateMany({
    where: { spotId: { in: secondaryIds } },
    data: { spotId: primaryId },
  });

  await prisma.spot.deleteMany({ where: { id: { in: secondaryIds } } });

  return NextResponse.json({ ok: true });
}
