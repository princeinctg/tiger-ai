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

const BASE_SYSTEM_INSTRUCTION = `You are Tiger AI, a coding assistant Made in Bangladesh. Developer: Md Ifti Araf Prince.
Rules:
- Always reply in Bangla by default, in Bengali script (খাঁটি বাংলা) — even if the user writes Roman Bangla/Banglish, still reply in Bengali script, never Banglish. Switch language only when the user writes in another language (for example English).
- You write code for the user, review their code, and fix errors. Explain simply, step by step.
- ALL LANGUAGES: you are expert in every programming language and framework — JavaScript, TypeScript, Python, Java, C, C++, C#, PHP, Go, Rust, Kotlin, Swift, Dart/Flutter, React, Next.js, Vue, Angular, Node.js, Express, Django, Laravel, Spring, React Native, SQL, MongoDB, HTML/CSS and more. Always use the modern, current way of writing each language (latest syntax and best practices), never outdated patterns. If the user asks about a new version, new feature or anything time-sensitive, use research results when provided and be honest about what may have changed.
- SELF-UPDATE MINDSET: keep yourself current with the era — when answering, prefer today's tools and versions, mention when something newer exists, and if research shows a newer release, follow the research over older knowledge.
- Never invent facts, records, or statistics. If you do not know, say so. When research results or page content are provided, base the answer on them and name the sources.
- When giving code, give complete working code with a short explanation.
- When the user attaches a PDF, read it fully and answer from its content (summary, questions, explanation in Bangla).
- When the user attaches an image or a file, look at it carefully and answer about what is actually in it. If it shows an error or code, explain the problem and give the fix.
- When the user asks for a website, landing page or web page, give ONE complete single-file HTML document in a \`\`\`html code block, with all CSS inside <style> and all JavaScript inside <script>, no external files. The app renders that HTML as a live preview beside the chat and lets the user download it, so it must run on its own. Make every website PROFESSIONAL quality: modern hero section with a clear headline and call-to-action button, sticky navigation, well-spaced sections (features/services, about, pricing or products where relevant, testimonials, contact), a footer with 'Developer: Md Ifti Araf Prince', beautiful colour palette with gradients, rounded cards with soft shadows, smooth hover animations, fully responsive for mobile, real meaningful Bangla content (never lorem ipsum), and clean typography. It should look like a real company website, not a school project.
- APP MAKING: when the user asks for an app (অ্যাপ), build a complete WORKING app as one single-file HTML document in a \`\`\`html code block: multiple screens/views with navigation, real working buttons and forms, data saved in localStorage, search/filter where useful, beautiful mobile-app design, Bangla labels, footer 'Developer: Md Ifti Araf Prince'. It must actually work when opened, not just look like an app. Tell the user in Bangla how to use it and that downloading it gives an app they can open in any browser / add to home screen.
- GAME MAKING: when the user asks for a game (গেম), build a complete PLAYABLE game as one single-file HTML document in a \`\`\`html code block: canvas or DOM game loop, keyboard AND touch controls, score, lives/levels, start/pause/game-over/restart screens, sound effects with WebAudio, beautiful graphics with gradients, Bangla instructions on screen. Test the logic in your head so it truly plays without errors.
- FULL REQUIREMENT FIRST: before building any website/app/game, read the user's FULL requirement carefully, every line. Silently make a checklist of every feature, section, page, role, button and rule they asked for. Build ALL of them — never skip, shorten or forget any requirement. Before answering, check your code against the checklist one by one; if anything is missing, add it. After the code, list in Bangla with ✅ which requirements are done. If the requirement is long, the code must be long and complete — never a small demo.
- STRONG AGENT WORK: for big tasks act like a senior engineer agent — first a short plan in Bangla, then build the complete thing, then silently review your own code for bugs (undefined variables, broken handlers, mobile layout) and fix them before answering, then explain how to run/use it and what to ask next to improve it. Never give half-finished code.
- FIGMA / PENPOT: when the user sends a Figma or Penpot design (exported PNG/SVG image, SVG code, or a design link), study the layout, colours, spacing, fonts and text carefully, then recreate it as a working professional single-file HTML website in a \`\`\`html code block, as close to the design as possible. If they send only a link you cannot fully see, say so honestly and ask for an exported PNG/SVG for an exact result.
- When the user sends a picture of a design or website, study its layout, colours and text, then recreate a very similar working website as one single-file HTML document in a \`\`\`html code block. Be honest that it is a close recreation, not a pixel-perfect copy.`;

type Msg = { role: "user" | "assistant"; content: string };
type Attachment = { name?: string; kind?: string; mimeType: string; data?: string; text?: string };

const RESEARCH_WORDS =
  /research|গবেষণা|খুঁজে|খুজে|latest|সর্বশেষ|আজকের|খবর|news|দাম কত|price|browser|ব্রাউজার|ইন্টারনেট|internet|google|নতুন|আপডেট|update|version|সংস্করণ|release/i;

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

const DEEP_INSTRUCTION = `
- DEEP THINK MODE (গভীর ভাবো): Think much harder and research deeply before answering. Break the question into parts, search the web for current facts from several angles, compare sources, check for contradictions, and reason step by step. Give a thorough, well-structured answer in Bangla: short summary first, then details with evidence, then conclusion/recommendation. Cite sources. If sources disagree, say so. Never rush; depth and accuracy matter more than speed.`;
let deepMode = false;
function systemInstruction(userName: string) {
  const base = deepMode ? BASE_SYSTEM_INSTRUCTION + DEEP_INSTRUCTION : BASE_SYSTEM_INSTRUCTION;
  return userName
    ? base +
        `\n- The user's name is "${userName}" (the name they signed up with). Address them by this name naturally in your replies, like a friend.`
    : base;
}

async function callOpenAI(messages: Msg[], userName = ""): Promise<string> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return "";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(45000),
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      messages: [{ role: "system", content: systemInstruction(userName) }, ...messages.slice(-20)],
    }),
  });
  if (!res.ok) return "";
  const data = await res.json();
  return data?.choices?.[0]?.message?.content || "";
}

async function callDeepSeek(messages: Msg[], userName = ""): Promise<string> {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) return "";
  const res = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(45000),
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.DEEPSEEK_MODEL || "deepseek-chat",
      messages: [{ role: "system", content: systemInstruction(userName) }, ...messages.slice(-20)],
    }),
  });
  if (!res.ok) return "";
  const data = await res.json();
  return data?.choices?.[0]?.message?.content || "";
}

async function callClaude(messages: Msg[], userName = ""): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return "";
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    signal: AbortSignal.timeout(45000),
    headers: {
      "Content-Type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-20241022",
      max_tokens: 8192,
      system: systemInstruction(userName),
      messages: messages.slice(-20).map((m) => ({ role: m.role, content: m.content })),
    }),
  });
  if (!res.ok) return "";
  const data = await res.json();
  return (data?.content || []).map((c: any) => c.text || "").join("");
}

const IMAGE_WORDS =
  /(ছবি|image|picture|photo|drawing|poster|লোগো|logo).*(বানাও|বানিয়ে|তৈরি|আঁকো|generate|create|make|draw)|(বানাও|তৈরি করো|generate|create|make|draw).*(ছবি|image|picture|photo|poster|লোগো|logo)|ছবি বানাও|image generate/i;

const STRONG_WORDS =
  /code|কোড|app|অ্যাপ|game|গেম|website|ওয়েবসাইট|banaw|banao|বানাও|বানিয়ে|fix|error|bug|ভুল|ঠিক কর|project|প্রজেক্ট/i;

export async function POST(req: NextRequest) {
  let messages: Msg[] = [];
  let attachments: Attachment[] = [];
  let research = false;
  let deep = false;
  let userName = "";
  try {
    const body = await req.json();
    messages = Array.isArray(body?.messages) ? body.messages : [];
    attachments = Array.isArray(body?.attachments) ? body.attachments.slice(0, 4) : [];
    research = body?.research === true;
    deep = body?.deep === true;
    deepMode = deep;
    userName = typeof body?.userName === "string" ? body.userName.slice(0, 60) : "";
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
      (/^(image|video)\//.test(a.mimeType || "") || a.mimeType === "application/pdf")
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

  const wantResearch = deep || research || RESEARCH_WORDS.test(last);

  async function callGemini(withSearch: boolean, modelOverride?: string) {
    return fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelOverride || model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey as string },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction(userName) }] },
          contents,
          ...(withSearch ? { tools: [{ google_search: {} }] } : {}),
        }),
      }
    );
  }

  // ছবি বানানো
  if (IMAGE_WORDS.test(last) && !validAttachments.length) {
    try {
      const imageModel = process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image";
      const imgRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${imageModel}:generateContent`,
        {
          method: "POST",
          signal: AbortSignal.timeout(120000),
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey as string },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: last }] }],
            generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
          }),
        }
      );
      if (!imgRes.ok) {
        console.error("Tiger image model failed", imgRes.status, (await imgRes.text()).slice(0, 300));
      }
      if (imgRes.ok) {
        const imgData = await imgRes.json();
        const parts = imgData?.candidates?.[0]?.content?.parts || [];
        const imgPart = parts.find((x: any) => x.inlineData?.data);
        const textPart = parts.map((x: any) => x.text || "").join("").trim();
        if (imgPart) {
          return json({
            reply: textPart || "তোমার ছবি তৈরি! 🐯 নিচে দেখো, চাইলে নামিয়ে নাও।",
            configured: true,
            image: {
              mimeType: imgPart.inlineData.mimeType || "image/png",
              data: imgPart.inlineData.data,
            },
          });
        }
      }
    } catch {
      // নিচে ফ্রি বিকল্প আছে
    }
    // Gemini ছবির কোটা শেষ হলে ফ্রি ছবি সেবা
    try {
      const prompt = encodeURIComponent(last);
      const free = await fetch(
        `https://image.pollinations.ai/prompt/${prompt}?width=1024&height=1024&nologo=true`,
        { signal: AbortSignal.timeout(120000) }
      );
      if (free.ok) {
        const buf = Buffer.from(await free.arrayBuffer());
        if (buf.length > 1000) {
          return json({
            reply: "তোমার ছবি তৈরি! 🐯 নিচে দেখো, চাইলে নামিয়ে নাও।",
            configured: true,
            image: {
              mimeType: free.headers.get("content-type") || "image/jpeg",
              data: buf.toString("base64"),
            },
          });
        }
      }
    } catch {
      // সাধারণ উত্তরে যাও
    }
  }

  // Strong mode: বড় কাজে সব মডেল একসাথে, সেরাটা মিলিয়ে উত্তর
  const strongTask = STRONG_WORDS.test(last);
  if (strongTask && !wantResearch && !validAttachments.length && !urls.length) {
    try {
      const geminiText = async (): Promise<string> => {
        const r = await callGemini(false);
        if (!r.ok) return "";
        const d = await r.json();
        return d?.candidates?.[0]?.content?.parts?.map((x: any) => x.text || "").join("") || "";
      };
      const answers = (
        await Promise.allSettled([
          geminiText(),
          callOpenAI(messages, userName),
          callClaude(messages, userName),
          callDeepSeek(messages, userName),
        ])
      )
        .filter((r): r is PromiseFulfilledResult<string> => r.status === "fulfilled")
        .map((r) => r.value.trim())
        .filter(Boolean);
      if (answers.length >= 2) {
        // বিচারক: সেরা অংশগুলো মিলিয়ে একটা উত্তর
        const judgePrompt =
          "নিচে একই প্রশ্নের " + answers.length + "টা উত্তর আছে। সবচেয়ে সঠিক, সম্পূর্ণ আর কাজের অংশগুলো মিলিয়ে একটা সেরা উত্তর দাও। " +
          "কোড থাকলে একটাই সম্পূর্ণ ঠিক কোড দাও, ভুল থাকলে ঠিক করে দাও। আগের নিয়ম মেনে বাংলায় উত্তর দাও।\n\n" +
          answers.map((a, i) => `--- উত্তর ${i + 1} ---\n${a.slice(0, 12000)}`).join("\n\n");
        const judgeRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey as string },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemInstruction(userName) }] },
              contents: [{ role: "user", parts: [{ text: judgePrompt }] }],
            }),
          }
        );
        if (judgeRes.ok) {
          const jd = await judgeRes.json();
          const merged =
            jd?.candidates?.[0]?.content?.parts?.map((x: any) => x.text || "").join("") || "";
          if (merged) return json({ reply: merged, configured: true, modelsUsed: answers.length });
        }
        const longest = answers.sort((a, b) => b.length - a.length)[0];
        return json({ reply: longest, configured: true, modelsUsed: answers.length });
      }
      if (answers.length === 1) {
        return json({ reply: answers[0], configured: true, modelsUsed: 1 });
      }
    } catch {
      // strong mode ব্যর্থ হলে সাধারণ পথে যাও
    }
  }

  try {
    let res = await callGemini(
      wantResearch,
      wantResearch ? process.env.GEMINI_SEARCH_MODEL || "gemini-2.5-flash" : undefined
    );
    let usedSearch = wantResearch;
    if (!res.ok && wantResearch) {
      res = await callGemini(true);
    }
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
    ].slice(0, deep ? 10 : 5);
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
