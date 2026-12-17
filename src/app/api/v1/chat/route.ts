import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { db } from "@/lib/auth";

export const runtime = "nodejs";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

// Tiger AI API — নিজের অ্যাপ/ওয়েবসাইট/VS Code-এ লাগানোর জন্য।
// Header: Authorization: Bearer tiger_xxxx
// Body: { "message": "..." } অথবা { "messages": [{role, content}] }
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization") || "";
  const key = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!key.startsWith("tiger_")) {
    return NextResponse.json(
      { error: "API চাবি দাও: Authorization: Bearer tiger_..." },
      { status: 401, headers: CORS }
    );
  }
  const hash = createHash("sha256").update(key).digest("hex");
  const record = await db.collection("apiKeys").findOne({ hash });
  if (!record) {
    return NextResponse.json({ error: "API চাবিটা ঠিক হয়নি" }, { status: 401, headers: CORS });
  }
  await db
    .collection("apiKeys")
    .updateOne({ _id: record._id }, { $set: { lastUsedAt: new Date() } });

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "ভুল অনুরোধ" }, { status: 400, headers: CORS });
  }
  const messages = Array.isArray(body?.messages)
    ? body.messages
    : body?.message
      ? [{ role: "user", content: String(body.message) }]
      : [];
  if (!messages.length) {
    return NextResponse.json(
      { error: 'message দাও, যেমন {"message":"হ্যালো"}' },
      { status: 400, headers: CORS }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "AI এখনো তৈরি না" }, { status: 503, headers: CORS });
  }
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: "You are Tiger AI, a coding assistant Made in Bangladesh. Developer: Md Ifti Araf Prince. Always reply in Bangla (Bengali script) by default, switch only if the user writes another language. You write code, review code, fix errors, and build websites, apps and games as complete single-file HTML when asked.",
            },
          ],
        },
        contents: messages.slice(-20).map((m: any) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: String(m.content || "") }],
        })),
      }),
    }
  );
  if (!res.ok) {
    return NextResponse.json(
      { error: `AI service error (${res.status})` },
      { status: 502, headers: CORS }
    );
  }
  const data = await res.json();
  const reply =
    data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") || "";
  return NextResponse.json({ reply, model: "tiger-ai" }, { headers: CORS });
}
