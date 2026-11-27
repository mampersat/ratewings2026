import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-session";
import { prisma } from "@/lib/db";

export async function GET(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const q = new URL(req.url).searchParams.get("q") ?? "";
  const spots = await prisma.spot.findMany({
    where: { name: { contains: q, mode: "insensitive" } },
    orderBy: { name: "asc" },
    take: 20,
    include: { _count: { select: { ratings: true } } },
  });

  return NextResponse.json(spots);
}
