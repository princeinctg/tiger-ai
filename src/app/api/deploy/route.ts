import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";

export const runtime = "nodejs";

// ব্যবহারকারীর নিজের চাবি দিয়ে GitHub / Vercel / Netlify-তে তোলা।
// চাবি সার্ভারে জমা থাকে না, শুধু এই অনুরোধেই ব্যবহার হয়।
export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "ভুল অনুরোধ" }, { status: 400 });
  }
  const action = String(body?.action || "");
  const token = String(body?.token || "").trim();
  const name =
    String(body?.name || "tiger-ai-site")
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 50) || "tiger-ai-site";
  const html = String(body?.html || "");
  if (!token) return NextResponse.json({ error: "চাবি দাও আগে" }, { status: 400 });
  if (!html || html.length > 2000000)
    return NextResponse.json({ error: "ওয়েবসাইটের কোড পাওয়া যায়নি" }, { status: 400 });

  try {
    if (action === "github") return await github(token, name, html);
    if (action === "vercel") return await vercel(token, name, html);
    if (action === "netlify") return await netlify(token, name, html);
    return NextResponse.json({ error: "অজানা কাজ" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "যোগাযোগে সমস্যা, আবার চেষ্টা করো" }, { status: 502 });
  }
}

async function github(token: string, name: string, html: string) {
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json",
  };
  const meRes = await fetch("https://api.github.com/user", { headers });
  if (!meRes.ok)
    return NextResponse.json({ error: "GitHub চাবিটা ঠিক হয়নি" }, { status: 401 });
  const me = await meRes.json();
  const owner = me.login;

  // রিপো বানাও (আগে থাকলে সেটাই ব্যবহার হবে)
  await fetch("https://api.github.com/user/repos", {
    method: "POST",
    headers,
    body: JSON.stringify({
      name,
      description: "Tiger AI দিয়ে বানানো — Made in Bangladesh",
      auto_init: true,
    }),
  });

  async function putFile(path: string, content: string) {
    const url = `https://api.github.com/repos/${owner}/${name}/contents/${path}`;
    const existing = await fetch(url, { headers });
    const sha = existing.ok ? (await existing.json()).sha : undefined;
    const res = await fetch(url, {
      method: "PUT",
      headers,
      body: JSON.stringify({
        message: "Tiger AI: website update",
        content: Buffer.from(content, "utf8").toString("base64"),
        ...(sha ? { sha } : {}),
      }),
    });
    return res.ok;
  }

  const ok = await putFile("index.html", html);
  if (!ok)
    return NextResponse.json(
      { error: "GitHub-এ তোলা যায়নি — চাবিতে repo অনুমতি আছে কিনা দেখো" },
      { status: 502 }
    );
  await putFile(
    "README.md",
    `# ${name}\n\nTiger AI দিয়ে বানানো ওয়েবসাইট।\n\nMade in Bangladesh 🇧🇩\nDeveloper: Md Ifti Araf Prince\n`
  );
  return NextResponse.json({
    ok: true,
    url: `https://github.com/${owner}/${name}`,
    message: "GitHub-এ উঠে গেছে!",
  });
}

async function vercel(token: string, name: string, html: string) {
  const res = await fetch("https://api.vercel.com/v13/deployments", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      name,
      files: [{ file: "index.html", data: html }],
      projectSettings: { framework: null },
      target: "production",
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    return NextResponse.json(
      { error: `Vercel-এ তোলা যায়নি (${res.status}) — চাবিটা মিলিয়ে দেখো` },
      { status: 502 }
    );
  const url = data.alias?.[0] || data.url;
  return NextResponse.json({
    ok: true,
    url: url ? `https://${url}` : "",
    message: "Vercel-এ লাইভ হচ্ছে! একটু পরে লিংকটা খুলবে।",
  });
}

async function netlify(token: string, name: string, html: string) {
  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
  const siteRes = await fetch("https://api.netlify.com/api/v1/sites", {
    method: "POST",
    headers,
    body: JSON.stringify({ name: `${name}-${Math.random().toString(36).slice(2, 7)}` }),
  });
  const site = await siteRes.json().catch(() => ({}));
  if (!siteRes.ok || !site.id)
    return NextResponse.json(
      { error: `Netlify-তে তোলা যায়নি (${siteRes.status}) — চাবিটা মিলিয়ে দেখো` },
      { status: 502 }
    );
  const sha1 = createHash("sha1").update(html).digest("hex");
  const deployRes = await fetch(`https://api.netlify.com/api/v1/sites/${site.id}/deploys`, {
    method: "POST",
    headers,
    body: JSON.stringify({ files: { "/index.html": sha1 } }),
  });
  const deploy = await deployRes.json().catch(() => ({}));
  if (!deployRes.ok || !deploy.id)
    return NextResponse.json({ error: "Netlify deploy শুরু হয়নি" }, { status: 502 });
  const upload = await fetch(
    `https://api.netlify.com/api/v1/deploys/${deploy.id}/files/index.html`,
    {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/octet-stream" },
      body: html,
    }
  );
  if (!upload.ok)
    return NextResponse.json({ error: "Netlify-তে ফাইল ওঠেনি" }, { status: 502 });
  return NextResponse.json({
    ok: true,
    url: site.ssl_url || site.url || "",
    message: "Netlify-তে লাইভ হচ্ছে! একটু পরে লিংকটা খুলবে।",
  });
}
