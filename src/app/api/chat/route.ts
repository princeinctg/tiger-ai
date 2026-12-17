import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const SYSTEM_INSTRUCTION = `You are Tiger AI, a coding assistant Made in Bangladesh.
Rules:
- Always reply in Bangla by default (Roman Bangla if the user writes Roman Bangla, Bengali script if the user writes Bengali script). Switch language only when the user writes in another language.
- You write code for the user, review their code, and fix errors. Explain simply, step by step.
- Never invent facts, records, or statistics. If you do not know, say so.
- When giving code, give complete working code with a short explanation.`;

type Msg = { role: "user" | "assistant"; content: string };

export async function POST(req: NextRequest) {
  let messages: Msg[] = [];
  try {
    const body = await req.json();
    messages = Array.isArray(body?.messages) ? body.messages : [];
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const last = [...messages].reverse().find((m) => m.role === "user")?.content?.trim();
  if (!last) return NextResponse.json({ error: "Message khali" }, { status: 400 });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    // Honest placeholder — never invent an AI answer.
    return NextResponse.json({
      reply:
        "Prince, ekhono API key configure kora hoie nai, tai ami ekhon real answer dite parbo na. " +
        ".env.local file e GEMINI_API_KEY bosalei Tiger AI kaj shuru korbe. " +
        "Key kokhono chat e dio na, shudhu .env.local e rakho.",
      configured: false,
    });
  }

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const contents = messages.slice(-20).map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents,
        }),
      }
    );
    if (!res.ok) {
      return NextResponse.json(
        { error: `AI service error (${res.status}). Ektu pore abar try koro.` },
        { status: 502 }
      );
    }
    const data = await res.json();
    const reply =
      data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") || "";
    if (!reply) {
      return NextResponse.json({ error: "AI khali answer dise, abar try koro." }, { status: 502 });
    }
    return NextResponse.json({ reply, configured: true });
  } catch {
    return NextResponse.json({ error: "Network error, abar try koro." }, { status: 502 });
  }
}
