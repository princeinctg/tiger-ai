import { NextRequest, NextResponse } from "next/server";
import { auth, db } from "@/lib/auth";

export const runtime = "nodejs";

// হিসাবের সঙ্গে জমা থাকা আগের কথা — যেকোনো ফোন/ব্রাউজার থেকে পাওয়া যাবে
export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user) return NextResponse.json({ chats: [] });
  const doc = await db.collection("chatHistory").findOne({ userId: session.user.id });
  return NextResponse.json({ chats: doc?.chats || [] });
}

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user)
    return NextResponse.json({ error: "আগে ঢোকো" }, { status: 401 });
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "ভুল অনুরোধ" }, { status: 400 });
  }
  const chats = Array.isArray(body?.chats) ? body.chats.slice(0, 50) : [];
  const clean = chats.map((c: any) => ({
    id: String(c.id || Date.now()),
    title: String(c.title || "নতুন কথা").slice(0, 80),
    updated: Number(c.updated || Date.now()),
    messages: (Array.isArray(c.messages) ? c.messages : []).slice(-100).map((m: any) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content || "").slice(0, 30000),
    })),
  }));
  await db.collection("chatHistory").updateOne(
    { userId: session.user.id },
    { $set: { userId: session.user.id, email: session.user.email, chats: clean, updatedAt: new Date() } },
    { upsert: true }
  );
  return NextResponse.json({ ok: true });
}
