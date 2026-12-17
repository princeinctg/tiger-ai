import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { ObjectId } from "mongodb";
import { auth, db } from "@/lib/auth";

export const runtime = "nodejs";

async function sessionUser(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers });
  return session?.user || null;
}

export async function GET(req: NextRequest) {
  const user = await sessionUser(req);
  if (!user) return NextResponse.json({ error: "আগে ঢোকো" }, { status: 401 });
  const keys = await db
    .collection("apiKeys")
    .find({ userId: user.id })
    .sort({ createdAt: -1 })
    .toArray();
  return NextResponse.json({
    keys: keys.map((k) => ({
      id: String(k._id),
      name: k.name,
      prefix: k.prefix,
      createdAt: k.createdAt,
      lastUsedAt: k.lastUsedAt || null,
    })),
  });
}

export async function POST(req: NextRequest) {
  const user = await sessionUser(req);
  if (!user) return NextResponse.json({ error: "আগে ঢোকো" }, { status: 401 });
  const count = await db.collection("apiKeys").countDocuments({ userId: user.id });
  if (count >= 5)
    return NextResponse.json({ error: "সর্বোচ্চ ৫টা চাবি বানানো যাবে" }, { status: 400 });
  let name = "আমার অ্যাপ";
  try {
    const body = await req.json();
    if (body?.name) name = String(body.name).slice(0, 50);
  } catch {}
  const key = `tiger_${randomBytes(24).toString("hex")}`;
  const hash = createHash("sha256").update(key).digest("hex");
  await db.collection("apiKeys").insertOne({
    userId: user.id,
    email: user.email,
    name,
    hash,
    prefix: key.slice(0, 12),
    createdAt: new Date(),
    lastUsedAt: null,
  });
  // আসল চাবি একবারই দেখানো হয়
  return NextResponse.json({ ok: true, key, name });
}

export async function DELETE(req: NextRequest) {
  const user = await sessionUser(req);
  if (!user) return NextResponse.json({ error: "আগে ঢোকো" }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!ObjectId.isValid(id))
    return NextResponse.json({ error: "ভুল চাবি" }, { status: 400 });
  await db.collection("apiKeys").deleteOne({ _id: new ObjectId(id), userId: user.id });
  return NextResponse.json({ ok: true });
}
