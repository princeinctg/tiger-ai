import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

// নানা সেবা যুক্ত করা — চাবি যাচাই করে দেখা। চাবি সার্ভারে জমা থাকে না।
const CHECKS: Record<string, { url: string; headers: (t: string) => Record<string, string> }> = {
  github: {
    url: "https://api.github.com/user",
    headers: (t) => ({ Authorization: `Bearer ${t}`, Accept: "application/vnd.github+json" }),
  },
  vercel: {
    url: "https://api.vercel.com/v2/user",
    headers: (t) => ({ Authorization: `Bearer ${t}` }),
  },
  netlify: {
    url: "https://api.netlify.com/api/v1/user",
    headers: (t) => ({ Authorization: `Bearer ${t}` }),
  },
  render: {
    url: "https://api.render.com/v1/owners?limit=1",
    headers: (t) => ({ Authorization: `Bearer ${t}`, Accept: "application/json" }),
  },
  stripe: {
    url: "https://api.stripe.com/v1/balance",
    headers: (t) => ({ Authorization: `Bearer ${t}` }),
  },
  supabase: {
    url: "https://api.supabase.com/v1/projects",
    headers: (t) => ({ Authorization: `Bearer ${t}` }),
  },
  cloudinary: {
    url: "https://api.cloudinary.com/v1_1/demo/ping",
    headers: () => ({}),
  },
};

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "ভুল অনুরোধ" }, { status: 400 });
  }
  const service = String(body?.service || "");
  const token = String(body?.token || "").trim();
  const check = CHECKS[service];
  if (!check || !token)
    return NextResponse.json({ error: "সেবা আর চাবি দাও" }, { status: 400 });
  try {
    const res = await fetch(check.url, { headers: check.headers(token) });
    if (!res.ok)
      return NextResponse.json(
        { error: `চাবিটা মেলেনি (${res.status})` },
        { status: 401 }
      );
    return NextResponse.json({ ok: true, message: "যুক্ত হয়ে গেছে!" });
  } catch {
    return NextResponse.json({ error: "যোগাযোগে সমস্যা" }, { status: 502 });
  }
}
