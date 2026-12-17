import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(body: unknown, init?: { status?: number }) {
  return NextResponse.json(body, { status: init?.status, headers: CORS });
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

const SYSTEM_INSTRUCTION = `You are Tiger AI, a coding assistant Made in Bangladesh.
Rules:
- Always reply in Bangla by default, in Bengali script (খাঁটি বাংলা) — even if the user writes Roman Bangla/Banglish, still reply in Bengali script, never Banglish. Switch language only when the user writes in another language (for example English).
- You write code for the user, review their code, and fix errors. Explain simply, step by step.
- Never invent facts, records, or statistics. If you do not know, say so.
- When giving code, give complete working code with a short explanation.
- When the user asks for a website, landing page or web page, give ONE complete single-file HTML document in a \`\`\`html code block, with all CSS inside <style> and all JavaScript inside <script>, no external files. The app renders that HTML as a live preview beside the chat, so it must run on its own.`;

type Msg = { role: "user" | "assistant"; content: string };

export async function POST(req: NextRequest) {
  let messages: Msg[] = [];
  try {
    const body = await req.json();
    messages = Array.isArray(body?.messages) ? body.messages : [];
  } catch {
    return json({ error: "Invalid request" }, { status: 400 });
  }
  const last = [...messages].reverse().find((m) => m.role === "user")?.content?.trim();
  if (!last) return json({ error: "বার্তা খালি" }, { status: 400 });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    // Honest placeholder — never invent an AI answer.
    return json({
      reply:
        "প্রিন্স, এখনো API key configure করা হয়নি, তাই আমি এখন আসল উত্তর দিতে পারব না। " +
        "Environment-এ GEMINI_API_KEY বসালেই Tiger AI কাজ শুরু করবে। " +
        "Key কখনো চ্যাটে দিও না, শুধু Environment-এ রাখো।",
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
      return json(
        { error: `AI service error (${res.status})। একটু পরে আবার চেষ্টা করো।` },
        { status: 502 }
      );
    }
    const data = await res.json();
    const reply =
      data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") || "";
    if (!reply) {
      return json({ error: "AI খালি উত্তর দিয়েছে, আবার চেষ্টা করো।" }, { status: 502 });
    }
    return json({ reply, configured: true });
  } catch {
    return json({ error: "Network error, আবার চেষ্টা করো।" }, { status: 502 });
  }
}
