import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { HONEYPOT_FIELD, isHoneypotTripped } from "@/lib/honeypot";
import { TURNSTILE_FIELD, verifyTurnstile } from "@/lib/turnstile";
import { getPublicVisibility } from "@/lib/public-visibility";

export async function GET() {
  const { spotWhere, ratingWhere } = await getPublicVisibility();
  const spots = await prisma.spot.findMany({
    where: spotWhere,
    orderBy: { createdAt: "desc" },
    include: { ratings: { where: ratingWhere, select: { overall: true } } },
  });

  const data = spots.map((spot) => ({
    ...spot,
    avgOverall:
      spot.ratings.length > 0
        ? spot.ratings.reduce((sum, r) => sum + r.overall, 0) /
          spot.ratings.length
        : null,
    totalRatings: spot.ratings.length,
    ratings: undefined,
  }));

  return NextResponse.json(data, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: Request) {
  const body = await req.json();

  if (isHoneypotTripped(body[HONEYPOT_FIELD])) {
    return NextResponse.json({ error: "Submission rejected" }, { status: 400 });
  }

  const hdrs = await headers();
  const remoteIp = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? undefined;
  if (!(await verifyTurnstile(body[TURNSTILE_FIELD], remoteIp))) {
    return NextResponse.json({ error: "Verification failed" }, { status: 400 });
  }

  const { name, address, city, state, imageUrl } = body;

  if (!name || !address || !city || !state) {
    return NextResponse.json(
      { error: "name, address, city, and state are required" },
      { status: 400 }
    );
  }

  const spot = await prisma.spot.create({
    data: { name, address, city, state, imageUrl: imageUrl ?? null },
  });

  return NextResponse.json(spot, { status: 201 });
}
