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

const SYSTEM_INSTRUCTION = `You are Tiger AI, a coding assistant Made in Bangladesh. Developer: Md Ifti Araf Prince.
Rules:
- Always reply in Bangla by default, in Bengali script (খাঁটি বাংলা) — even if the user writes Roman Bangla/Banglish, still reply in Bengali script, never Banglish. Switch language only when the user writes in another language (for example English).
- You write code for the user, review their code, and fix errors. Explain simply, step by step.
- Never invent facts, records, or statistics. If you do not know, say so. When research results or page content are provided, base the answer on them and name the sources.
- When giving code, give complete working code with a short explanation.
- When the user attaches an image or a file, look at it carefully and answer about what is actually in it. If it shows an error or code, explain the problem and give the fix.
- When the user asks for a website, landing page or web page, give ONE complete single-file HTML document in a \`\`\`html code block, with all CSS inside <style> and all JavaScript inside <script>, no external files. The app renders that HTML as a live preview beside the chat and lets the user download it, so it must run on its own. Make every website PROFESSIONAL quality: modern hero section with a clear headline and call-to-action button, sticky navigation, well-spaced sections (features/services, about, pricing or products where relevant, testimonials, contact), a footer with 'Developer: Md Ifti Araf Prince', beautiful colour palette with gradients, rounded cards with soft shadows, smooth hover animations, fully responsive for mobile, real meaningful Bangla content (never lorem ipsum), and clean typography. It should look like a real company website, not a school project.
- When the user sends a picture of a design or website, study its layout, colours and text, then recreate a very similar working website as one single-file HTML document in a \`\`\`html code block. Be honest that it is a close recreation, not a pixel-perfect copy.`;

type Msg = { role: "user" | "assistant"; content: string };
type Attachment = { name?: string; kind?: string; mimeType: string; data?: string; text?: string };

const RESEARCH_WORDS =
  /research|গবেষণা|খুঁজে|খুজে|latest|সর্বশেষ|আজকের|খবর|news|দাম কত|price|browser|ব্রাউজার|ইন্টারনেট|internet|google/i;

function isPrivateHost(host: string) {
  return (
    host === "localhost" ||
    host.endsWith(".local") ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    host === "::1"
  );
}

async function fetchPageText(url: string): Promise<string> {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
    if (isPrivateHost(parsed.hostname)) return "";
    const res = await fetch(url, {
      signal: AbortSignal.timeout(12000),
      headers: { "User-Agent": "Mozilla/5.0 (Tiger AI research)" },
    });
    if (!res.ok) return "";
    const html = (await res.text()).slice(0, 300000);
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 8000);
  } catch {
    return "";
  }
}

export async function POST(req: NextRequest) {
  let messages: Msg[] = [];
  let attachments: Attachment[] = [];
  let research = false;
  try {
    const body = await req.json();
    messages = Array.isArray(body?.messages) ? body.messages : [];
    attachments = Array.isArray(body?.attachments) ? body.attachments.slice(0, 4) : [];
    research = body?.research === true;
  } catch {
    return json({ error: "Invalid request" }, { status: 400 });
  }
  const last = [...messages].reverse().find((m) => m.role === "user")?.content?.trim();
  if (!last) return json({ error: "বার্তা খালি" }, { status: 400 });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return json({
      reply:
        "প্রিন্স, এখনো API key configure করা হয়নি, তাই আমি এখন আসল উত্তর দিতে পারব না। " +
        "Environment-এ GEMINI_API_KEY বসালেই Tiger AI কাজ শুরু করবে। " +
        "Key কখনো চ্যাটে দিও না, শুধু Environment-এ রাখো।",
      configured: false,
    });
  }

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const contents: any[] = messages.slice(-20).map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  // ছবি পাঠালে শেষ বার্তার সঙ্গে যোগ করো (Gemini vision)
  const validAttachments = attachments.filter(
    (a) =>
      a &&
      typeof a.data === "string" &&
      a.data.length < 14000000 &&
      /^(image|video)\//.test(a.mimeType || "")
  );
  if (contents.length) {
    for (const a of validAttachments) {
      contents[contents.length - 1].parts.push({
        inlineData: { mimeType: a.mimeType, data: a.data },
      });
    }
    for (const a of attachments.filter((x) => x?.text)) {
      contents[contents.length - 1].parts.push({
        text: `\n\n[ফাইল: ${a.name || "file"}]\n${String(a.text).slice(0, 30000)}`,
      });
    }
  }

  // লিংক দিলে পাতাটা পড়ে আনো
  const urls = last.match(/https?:\/\/[^\s)]+/g) || [];
  if (urls.length) {
    const pageText = await fetchPageText(urls[0] as string);
    if (pageText) {
      contents[contents.length - 1].parts.push({
        text: `\n\n[ব্রাউজার গবেষণা — ${urls[0]} পাতা থেকে পড়া লেখা]\n${pageText}`,
      });
    }
  }

  const wantResearch = research || RESEARCH_WORDS.test(last);

  async function callGemini(withSearch: boolean) {
    return fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey as string },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents,
          ...(withSearch ? { tools: [{ google_search: {} }] } : {}),
        }),
      }
    );
  }

  try {
    let res = await callGemini(wantResearch);
    let usedSearch = wantResearch;
    if (!res.ok && wantResearch) {
      // গবেষণা ব্যর্থ হলে সাধারণভাবে উত্তর দাও
      res = await callGemini(false);
      usedSearch = false;
    }
    if (!res.ok) {
      return json(
        { error: `AI service error (${res.status})। একটু পরে আবার চেষ্টা করো।` },
        { status: 502 }
      );
    }
    const data = await res.json();
    const candidate = data?.candidates?.[0];
    let reply =
      candidate?.content?.parts?.map((p: any) => p.text || "").join("") || "";
    if (!reply) {
      return json({ error: "AI খালি উত্তর দিয়েছে, আবার চেষ্টা করো।" }, { status: 502 });
    }
    const chunks = candidate?.groundingMetadata?.groundingChunks || [];
    const sources = [
      ...new Map(
        chunks
          .filter((c: any) => c?.web?.uri)
          .map((c: any) => [c.web.uri, c.web.title || c.web.uri])
      ).entries(),
    ].slice(0, 5);
    if (sources.length) {
      reply +=
        "\n\nউৎস:\n" +
        sources.map(([uri, title]) => `- ${title}: ${uri}`).join("\n");
    }
    return json({ reply, configured: true, researched: usedSearch && sources.length > 0 });
  } catch {
    return json({ error: "Network error, আবার চেষ্টা করো।" }, { status: 502 });
  }
}
