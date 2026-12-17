"use client";

import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import {
  Plus, Search, Moon, Sun, Send, Image as ImageIcon, Camera, Video, Paperclip,
  Code2, Bug, BookOpen, Zap, Sparkles, Play, X, Menu, Mic, Volume2, VolumeX, Square, Eye, ExternalLink, Download, Globe,
} from "lucide-react";

type Msg = { role: "user" | "assistant"; content: string; image?: string };
type Chat = { id: string; title: string; messages: Msg[]; updated: number };
type Attachment = {
  name: string;
  kind: "image" | "text" | "video" | "pdf";
  mimeType: string;
  data?: string; // base64, images only
  text?: string; // text/code files only
};

const TEXT_EXT = /\.(txt|md|js|jsx|ts|tsx|py|json|html|css|java|c|cpp|php|sql|csv|xml|yml|yaml|svg)$/i;

const HISTORY = [
  { group: "Today", items: ["E-commerce API banaw", "React bug fix koro", "Portfolio website Next.js e"] },
  { group: "Yesterday", items: ["Recursion shohoj kore bujhaw", "SQL query likho", "Landing page UI design"] },
];

const SUGGESTIONS = [
  { icon: Code2, label: "ওয়েবসাইট বানাও" },
  { icon: Bug, label: "আমার কোডের ভুল ঠিক করো" },
  { icon: BookOpen, label: "কোড বুঝিয়ে দাও" },
  { icon: Zap, label: "লগইনসহ এপিআই বানাও" },
];

const SAMPLE_CODE = `// Tiger AI code panel
export default function TigerAI() {
  return (
    <main>
      <h1>Tiger AI</h1>
      <p>Made in Bangladesh 🇧🇩</p>
      {/* Code likhbe, review korbe,
          vul hole thik korbe */}
    </main>
  );
}`;

function extractCode(messages: Msg[]): { lang: string; code: string } | null {
  const last = [...messages].reverse().find((m) => m.role === "assistant");
  if (!last) return null;
  const blocks = [...last.content.matchAll(/```(\w*)\n([\s\S]*?)```/g)];
  if (!blocks.length) return null;
  const best = blocks.sort((a, b) => b[2].length - a[2].length)[0];
  return { lang: best[1].toLowerCase(), code: best[2].trim() };
}


function AdBanner({ slot }: { slot?: string }) {
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  useEffect(() => {
    if (!client) return;
    if (!document.querySelector('script[src*="adsbygoogle"]')) {
      const script = document.createElement("script");
      script.async = true;
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
      script.crossOrigin = "anonymous";
      document.head.appendChild(script);
    }
    try {
      ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
    } catch {}
  }, [client]);
  // AdSense অনুমোদন পেলে NEXT_PUBLIC_ADSENSE_CLIENT বসালেই বিজ্ঞাপন দেখাবে; এখন লুকানো
  if (!client) return null;
  return (
    <div className="mx-auto my-4 w-full max-w-3xl overflow-hidden rounded-3xl">
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={client}
        data-ad-slot={slot || process.env.NEXT_PUBLIC_ADSENSE_SLOT || ""}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}

export default function Home() {
  const { data: session } = authClient.useSession();
  const router = useRouter();
  const [dark, setDark] = useState(false);
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [showHistory, setShowHistory] = useState(false);
  const loadedRef = useRef(false);
  const messages = chats.find((c) => c.id === activeId)?.messages || [];
  function setMessages(next: Msg[]) {
    setChats((prev) => {
      const title = next.find((m) => m.role === "user")?.content.slice(0, 42) || "নতুন কথা";
      if (!prev.some((c) => c.id === activeId)) {
        const id = activeId || String(Date.now());
        if (!activeId) setTimeout(() => setActiveId(id), 0);
        return [{ id, title, messages: next, updated: Date.now() }, ...prev];
      }
      return prev
        .map((c) => (c.id === activeId ? { ...c, title, messages: next, updated: Date.now() } : c))
        .sort((a, b) => b.updated - a.updated);
    });
  }
  function newChat() { stopSpeaking(); setActiveId(String(Date.now())); setShowHistory(false); }
  function openChat(id: string) { stopSpeaking(); setActiveId(id); setShowHistory(false); }
  function deleteChat(id: string) {
    setChats((prev) => prev.filter((c) => c.id !== id));
    if (id === activeId) setActiveId(String(Date.now()));
  }
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState<Attachment[]>([]);
  const [fileError, setFileError] = useState("");
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceReply, setVoiceReply] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [panelTab, setPanelTab] = useState<"preview" | "code">("preview");
  const [research, setResearch] = useState(false);
  const [deep, setDeep] = useState(false);
  const [liveCall, setLiveCall] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showDeploy, setShowDeploy] = useState(false);
  const [deployName, setDeployName] = useState("tiger-ai-site");
  const [deployTokens, setDeployTokens] = useState({ github: "", vercel: "", netlify: "" });
  const [deployMsg, setDeployMsg] = useState("");
  const [deploying, setDeploying] = useState("");
  const [showKeys, setShowKeys] = useState(false);
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const [newKey, setNewKey] = useState("");
  const [keyName, setKeyName] = useState("আমার অ্যাপ");
  const [envVars, setEnvVars] = useState<{ key: string; value: string }[]>([]);
  const [showTools, setShowTools] = useState(false);
  const [showIdeas, setShowIdeas] = useState(false);
  const [showAppHelp, setShowAppHelp] = useState(false);
  const [showConnect, setShowConnect] = useState(false);
  const [showSecurity, setShowSecurity] = useState(false);
  const [email2Step, setEmail2Step] = useState(false);
  const [secPassword, setSecPassword] = useState("");
  const [totpUri, setTotpUri] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [secMsg, setSecMsg] = useState("");
  const [connectMsg, setConnectMsg] = useState<Record<string, string>>({});
  const [connectTokens, setConnectTokens] = useState<Record<string, string>>({});
  const [customName, setCustomName] = useState("");
  const [customUrl, setCustomUrl] = useState("");
  const [customKey, setCustomKey] = useState("");
  const [customMsg, setCustomMsg] = useState("");
  const [customList, setCustomList] = useState<any[]>(() => {
    try { return JSON.parse(localStorage.getItem("tiger-custom-connectors") || "[]"); } catch { return []; }
  });
  function saveCustom() {
    if (!customName.trim() || !customUrl.trim()) { setCustomMsg("নাম আর API ঠিকানা দাও"); return; }
    const next = [...customList, { name: customName.trim(), url: customUrl.trim(), key: customKey.trim() }];
    setCustomList(next);
    localStorage.setItem("tiger-custom-connectors", JSON.stringify(next));
    setCustomName(""); setCustomUrl(""); setCustomKey("");
    setCustomMsg("✅ যুক্ত হয়ে গেছে!");
  }
  function removeCustom(i: number) {
    const next = customList.filter((_, j) => j !== i);
    setCustomList(next);
    localStorage.setItem("tiger-custom-connectors", JSON.stringify(next));
  }
  async function connectService(service: string) {
    const token = (connectTokens[service] || "").trim();
    if (!token) { setConnectMsg({ ...connectMsg, [service]: "আগে চাবি বসাও" }); return; }
    setConnectMsg({ ...connectMsg, [service]: "যাচাই করছি…" });
    try {
      const res = await fetch("/api/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service, token }),
      });
      const data = await res.json();
      if (data.ok) {
        localStorage.setItem(`tiger-token-${service}`, token);
        setDeployTokens((prev: any) => ({ ...prev, [service]: token }));
        setConnectMsg({ ...connectMsg, [service]: "✅ যুক্ত হয়ে গেছে!" });
      } else {
        setConnectMsg({ ...connectMsg, [service]: data.error || "হয়নি" });
      }
    } catch {
      setConnectMsg({ ...connectMsg, [service]: "যোগাযোগে সমস্যা" });
    }
  }
  async function downloadApp() {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
    } else {
      setShowAppHelp(true);
    }
  }
  const liveCallRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const voiceReplyRef = useRef(false);

  const userId = session?.user?.id;
  useEffect(() => {
    // লগ আউট থাকলে আগের কথা দেখাবে না; প্রত্যেকের কথা আলাদা
    if (!userId) {
      setChats([]);
      setActiveId(String(Date.now()));
      loadedRef.current = false;
      return;
    }
    try {
      const key = `tiger-chats-${userId}`;
      let raw = localStorage.getItem(key);
      if (!raw) {
        // পুরোনো হিসাবের কথা প্রথম ব্যবহারকারীর নামে সরিয়ে দাও
        raw = localStorage.getItem("tiger-chats");
        if (raw) localStorage.removeItem("tiger-chats");
      }
      const savedChats = JSON.parse(raw || "[]");
      if (Array.isArray(savedChats) && savedChats.length) {
        setChats(savedChats);
        setActiveId(savedChats[0].id);
      } else {
        setChats([]);
        setActiveId(String(Date.now()));
      }
      // হিসাবের সঙ্গে জমা কথা আনো
      fetch("/api/history")
        .then((r) => r.json())
        .then((data) => {
          const cloud = Array.isArray(data.chats) ? data.chats : [];
          if (cloud.length) {
            setChats((prev) => {
              const merged = [...cloud];
              for (const c of prev) if (!merged.some((x: any) => x.id === c.id)) merged.push(c);
              return merged.sort((a: any, b: any) => b.updated - a.updated);
            });
            setActiveId((prev) => prev || cloud[0].id);
          }
        })
        .catch(() => {});
    } catch {
      setChats([]);
      setActiveId(String(Date.now()));
    }
    loadedRef.current = true;
  }, [userId]);

  useEffect(() => {
    setDeployTokens({
      github: localStorage.getItem("tiger-token-github") || "",
      vercel: localStorage.getItem("tiger-token-vercel") || "",
      netlify: localStorage.getItem("tiger-token-netlify") || "",
    });
    const saved = localStorage.getItem("tiger-theme");
    const isDark = saved === "dark";
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
    if ("speechSynthesis" in window) window.speechSynthesis.getVoices();
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const onInstall = (e: Event) => { e.preventDefault(); setInstallPrompt(e); };
    window.addEventListener("beforeinstallprompt", onInstall);
    return () => window.removeEventListener("beforeinstallprompt", onInstall);
  }, []);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);
  useEffect(() => {
    if (loadedRef.current && userId && chats.length) {
      const t = setTimeout(() => {
        fetch("/api/history", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chats }),
        }).catch(() => {});
      }, 800);
      localStorage.setItem(
        `tiger-chats-${userId}`,
        JSON.stringify(
          chats.slice(0, 50).map((c) => ({
            ...c,
            messages: c.messages.map((m) => ({ role: m.role, content: m.content })),
          }))
        )
      );
      return () => clearTimeout(t);
    }
  }, [chats, userId]);

  async function handleSignOut() {
    setChats([]);
    setActiveId(String(Date.now()));
    setShowMenu(false);
    setShowHistory(false);
    await authClient.signOut();
  }

  function toggleDark() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("tiger-theme", next ? "dark" : "light");
  }

  function speak(text: string, onDone?: () => void) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    // ইংরেজি নাম/শব্দ বাংলা উচ্চারণে বদলে দাও, যাতে কণ্ঠ ঠিকমতো বলে
    const clean = text
      .replace(/```[\s\S]*?```/g, " কোডটা পর্দায় দেখো। ")
      .replace(/Md\.? Ifti Araf Prince/gi, "মোহাম্মদ ইফতি আরাফ প্রিন্স")
      .replace(/Ifti Araf Prince/gi, "ইফতি আরাফ প্রিন্স")
      .replace(/Tiger AI/gi, "টাইগার এআই")
      .replace(/Made in Bangladesh/gi, "মেড ইন বাংলাদেশ")
      .replace(/Developer/gi, "ডেভেলপার")
      .replace(/website/gi, "ওয়েবসাইট")
      .replace(/download/gi, "ডাউনলোড")
      .replace(/\bAI\b/g, "এআই")
      .replace(/[#*_`>]/g, "")
      .replace(/https?:\/\/\S+/g, " লিংকটা পর্দায় দেখো ")
      .trim();
    if (!clean) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const voices = synth.getVoices();
    const banglaVoice =
      voices.find((v) => v.lang.toLowerCase() === "bn-bd") ||
      voices.find((v) => v.lang.toLowerCase().startsWith("bn") && /google/i.test(v.name)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith("bn"));
    // বাক্য ভাগ করে বললে শুনতে স্বাভাবিক লাগে
    const sentences = clean.slice(0, 1600).match(/[^।.!?\n]+[।.!?]?/g) || [clean];
    setSpeaking(true);
    sentences.forEach((sentence, i) => {
      const utter = new SpeechSynthesisUtterance(sentence.trim());
      utter.lang = "bn-BD";
      if (banglaVoice) utter.voice = banglaVoice;
      utter.rate = 0.92;
      utter.pitch = 1.05;
      if (i === sentences.length - 1) {
        utter.onend = () => { setSpeaking(false); onDone?.(); };
        utter.onerror = () => { setSpeaking(false); onDone?.(); };
      }
      synth.speak(utter);
    });
  }

  function stopSpeaking() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }

  function toggleVoiceReply() {
    const next = !voiceReply;
    setVoiceReply(next);
    voiceReplyRef.current = next;
    if (!next) stopSpeaking();
  }

  function startLiveListening() {
    if (!liveCallRef.current) return;
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceError("এই ব্রাউজারে কণ্ঠ শোনা যাচ্ছে না। Chrome বা Edge ব্রাউজারে খুলে চেষ্টা করো।");
      setLiveCall(false);
      liveCallRef.current = false;
      return;
    }
    const recognition = new Recognition();
    recognitionRef.current = recognition;
    recognition.lang = "bn-BD";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event: any) => {
      let transcript = "";
      let isFinal = false;
      for (const result of Array.from(event.results) as any[]) {
        transcript += result[0].transcript;
        if (result.isFinal) isFinal = true;
      }
      setInput(transcript);
      if (isFinal && transcript.trim()) send(transcript.trim());
    };
    recognition.onerror = (event: any) => {
      setListening(false);
      if (event.error === "not-allowed") {
        setVoiceError("মাইক্রোফোনের অনুমতি দাও, তারপর আবার চেষ্টা করো।");
        setLiveCall(false);
        liveCallRef.current = false;
      } else if (liveCallRef.current) {
        setTimeout(startLiveListening, 800);
      }
    };
    recognition.onend = () => setListening(false);
    setListening(true);
    try { recognition.start(); } catch { setListening(false); }
  }

  function startLiveCall() {
    if (!session?.user) {
      router.push("/login");
      return;
    }
    setVoiceError("");
    setLiveCall(true);
    liveCallRef.current = true;
    setVoiceReply(true);
    voiceReplyRef.current = true;
    speak(`আসসালামু আলাইকুম ${session?.user?.name || "বন্ধু"}, আমি টাইগার এআই। বলো, কী সাহায্য করতে পারি?`, startLiveListening);
  }

  function endLiveCall() {
    setLiveCall(false);
    liveCallRef.current = false;
    recognitionRef.current?.stop();
    setListening(false);
    stopSpeaking();
  }

  function toggleListening() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceError("এই ব্রাউজারে কণ্ঠ শোনা যাচ্ছে না। Chrome বা Edge ব্রাউজারে খুলে চেষ্টা করো।");
      return;
    }
    setVoiceError("");
    stopSpeaking();
    const recognition = new Recognition();
    recognition.lang = "bn-BD";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event: any) => {
      let transcript = "";
      let isFinal = false;
      for (const result of Array.from(event.results) as any[]) {
        transcript += result[0].transcript;
        if (result.isFinal) isFinal = true;
      }
      setInput(transcript);
      if (isFinal && transcript.trim()) {
        setVoiceReply(true);
        voiceReplyRef.current = true;
        send(transcript.trim());
      }
    };
    recognition.onerror = (event: any) => {
      setListening(false);
      setVoiceError(
        event.error === "not-allowed"
          ? "মাইক্রোফোনের অনুমতি দাও, তারপর আবার চেষ্টা করো।"
          : "কথা শুনতে পারিনি, আবার চেষ্টা করো।"
      );
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }

  async function send(text?: string) {
    if (!session?.user) {
      router.push("/login");
      return;
    }
    const typed = (text ?? input).trim();
    const attachments = text ? [] : files;
    if ((!typed && attachments.length === 0) || loading) return;
    const content = typed || "এই ছবি/ফাইলটা ভালো করে দেখে বাংলায় বুঝিয়ে বলো।";
    const shown = attachments.length
      ? `${content}\n📎 ${attachments.map((a) => a.name).join(", ")}`
      : content;
    const next: Msg[] = [...messages, { role: "user", content: shown }];
    setMessages(next);
    setInput("");
    setFiles([]);
    setFileError("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, { role: "user", content }],
          attachments,
          research,
          deep,
          userName: session?.user?.name || "",
        }),
      });
      const data = await res.json();
      const reply = data.reply || data.error || "কিছু একটা ভুল হয়েছে, আবার চেষ্টা করো।";
      setMessages([
        ...next,
        {
          role: "assistant",
          content: reply,
          image: data.image?.data
            ? `data:${data.image.mimeType || "image/png"};base64,${data.image.data}`
            : undefined,
        },
      ]);
      if (liveCallRef.current) speak(reply, startLiveListening);
      else if (voiceReplyRef.current) speak(reply);
    } catch {
      const reply = "যোগাযোগে সমস্যা হয়েছে, আবার চেষ্টা করো।";
      setMessages([...next, { role: "assistant", content: reply }]);
      if (voiceReplyRef.current) speak(reply);
    } finally {
      setLoading(false);
    }
  }

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    setFileError("");
    const added: Attachment[] = [];
    for (const f of picked) {
      if (files.length + added.length >= 4) {
        setFileError("একবারে সর্বোচ্চ ৪টা ফাইল দেওয়া যাবে।");
        break;
      }
      if (f.type.startsWith("image/")) {
        if (f.size > 4 * 1024 * 1024) {
          setFileError(`"${f.name}" ছবিটা বেশি বড় — ৪ MB-এর নিচের ছবি দাও।`);
          continue;
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(f);
        }).catch(() => "");
        if (dataUrl) {
          added.push({ name: f.name, kind: "image", mimeType: f.type, data: dataUrl.split(",")[1] });
        }
      } else if (f.type.startsWith("video/")) {
        if (f.size > 10 * 1024 * 1024) {
          setFileError(`"${f.name}" ভিডিওটা বেশি বড় — ১০ MB-এর নিচের ছোট ভিডিও দাও।`);
          continue;
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(f);
        }).catch(() => "");
        if (dataUrl) {
          added.push({ name: f.name, kind: "video", mimeType: f.type, data: dataUrl.split(",")[1] });
        }
      } else if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) {
        if (f.size > 10 * 1024 * 1024) {
          setFileError(`"${f.name}" PDFটা বেশি বড় — ১০ MB-এর নিচের PDF দাও।`);
          continue;
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(f);
        }).catch(() => "");
        if (dataUrl) {
          added.push({ name: f.name, kind: "pdf", mimeType: "application/pdf", data: dataUrl.split(",")[1] });
        }
      } else if (f.type.startsWith("text/") || TEXT_EXT.test(f.name)) {
        if (f.size > 512 * 1024) {
          setFileError(`"${f.name}" ফাইলটা বেশি বড় — ছোট কোড/লেখার ফাইল দাও।`);
          continue;
        }
        const text = (await f.text().catch(() => "")).slice(0, 30000);
        if (text) added.push({ name: f.name, kind: "text", mimeType: f.type || "text/plain", text });
      } else {
        setFileError(
          /\.(fig|penpot)$/i.test(f.name)
            ? "Figma/Penpot থেকে ছবি (PNG) বা SVG বের করে দাও, তাহলে ডিজাইন দেখে ওয়েবসাইট বানিয়ে দেব। অথবা ডিজাইনের লিংকটা পাঠাও।"
            : "এই ফাইলটা এখনো পড়তে পারি না — ছবি, ছোট ভিডিও, কোড, SVG বা লেখার ফাইল দাও।"
        );
      }
    }
    if (added.length) setFiles((prev) => [...prev, ...added].slice(0, 4));
  }

  const latestCode = extractCode(messages);
  const isHtml = !!latestCode && (latestCode.lang === "html" || /<!doctype html|<html[\s>]/i.test(latestCode.code));
  const previewHtml = isHtml ? latestCode!.code : "";
  const shownCode = latestCode ? latestCode.code : SAMPLE_CODE;

  function downloadCode() {
    if (!latestCode) return;
    const ext = isHtml ? "html" : latestCode.lang || "txt";
    const url = URL.createObjectURL(new Blob([latestCode.code], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = isHtml ? "tiger-ai-website.html" : `tiger-ai-code.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function deploySite(action: "github" | "vercel" | "netlify") {
    if (!isHtml) return;
    const token = deployTokens[action].trim();
    if (!token) {
      setDeployMsg("আগে ওই সেবার চাবিটা বসাও। চাবি শুধু তোমার ফোনেই থাকবে।");
      return;
    }
    try { localStorage.setItem(`tiger-token-${action}`, token); } catch {}
    setDeploying(action);
    setDeployMsg("তুলছি, একটু দাঁড়াও…");
    try {
      const res = await fetch("/api/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          token,
          name: deployName,
          html: (() => {
            const vars = envVars.filter((v) => v.key.trim());
            if (!vars.length) return previewHtml;
            const script = `<script>window.ENV=${JSON.stringify(Object.fromEntries(vars.map((v) => [v.key.trim(), v.value])))};<\/script>`;
            return previewHtml.includes("</head>")
              ? previewHtml.replace("</head>", `${script}</head>`)
              : script + previewHtml;
          })(),
        }),
      });
      const data = await res.json();
      setDeployMsg(data.error || `${data.message} ${data.url || ""}`);
    } catch {
      setDeployMsg("যোগাযোগে সমস্যা, আবার চেষ্টা করো।");
    } finally {
      setDeploying("");
    }
  }

  async function loadKeys() {
    const res = await fetch("/api/keys");
    const data = await res.json().catch(() => ({}));
    setApiKeys(data.keys || []);
  }
  async function createKey() {
    const res = await fetch("/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: keyName }),
    });
    const data = await res.json().catch(() => ({}));
    if (data.key) setNewKey(data.key);
    loadKeys();
  }
  async function deleteKey(id: string) {
    await fetch(`/api/keys?id=${id}`, { method: "DELETE" });
    loadKeys();
  }
  function openKeys() {
    if (!session?.user) {
      router.push("/login");
      return;
    }
    setShowKeys(true);
    setNewKey("");
    loadKeys();
  }

  function openPreviewBig() {
    const url = URL.createObjectURL(new Blob([previewHtml], { type: "text/html" }));
    window.open(url, "_blank");
  }

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-orange-100 bg-white/70 p-4 dark:border-orange-900/40 dark:bg-[#1c1207] lg:flex">
        <button onClick={newChat} className="btn-neon flex items-center justify-center gap-2 rounded-full px-4 py-2.5 font-semibold text-white">
          <Plus size={18} /> নতুন কথা
        </button>
        <div className="mt-4 flex items-center gap-2 rounded-full border border-orange-100 px-3 py-2 text-sm text-slate-500 dark:border-orange-900/40">
          <Search size={16} /> Search chats…
        </div>
        <p className="mt-6 text-xs font-bold uppercase tracking-wider text-slate-400">আগের কথা</p>
        {chats.length === 0 && <p className="mt-2 text-sm text-slate-400">এখনো কোনো কথা জমেনি</p>}
        {chats.map((c) => (
          <div key={c.id} className="mt-1 flex items-center gap-1">
            <button onClick={() => openChat(c.id)} className={`btn-ghost-neon block min-w-0 flex-1 truncate rounded-xl border px-3 py-2 text-left text-sm ${c.id === activeId ? "border-orange-300 bg-orange-50 font-semibold dark:border-orange-800 dark:bg-orange-950/40" : "border-transparent"}`}>{c.title}</button>
            <button onClick={() => deleteChat(c.id)} aria-label="মুছে ফেলো" className="rounded-full p-1.5 text-slate-400 hover:text-red-500"><X size={14} /></button>
          </div>
        ))}
        <div className="mt-auto rounded-2xl bg-orange-50 p-4 dark:bg-orange-950/40">
          <p className="flex items-center gap-2 font-bold"><Sparkles size={16} className="text-neon-600" /> Tiger AI Pro</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Unlimited code, faster answer.</p>
          <button className="btn-neon mt-3 w-full rounded-full px-4 py-2 font-semibold text-white">Upgrade</button>
        </div>
        <p className="mt-4 text-center text-xs font-semibold text-slate-500">🇧🇩 Made for Bangladesh<br />Developer: Md Ifti Araf Prince</p>
      </aside>

      {/* Center */}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-2 px-3 py-3 sm:px-5 sm:py-4">
          <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-lg font-extrabold sm:gap-2 sm:text-xl">
            <span className="text-2xl">🐯</span> Tiger <span className="neon-text">AI</span>
          </div>
          <nav className="hidden gap-6 text-sm font-medium md:flex">
            <span className="text-neon-600">Home</span><span>Features</span><span>Docs</span><span>Pricing</span>
          </nav>
          <div className="flex items-center gap-2">
            {session?.user ? (
              <span className="flex items-center gap-2">
                <span className="hidden max-w-[8rem] truncate text-sm font-semibold sm:block">{session.user.name}</span>
                <button onClick={() => handleSignOut()} className="btn-ghost-neon hidden whitespace-nowrap rounded-full border border-orange-200 px-3 py-2 text-sm font-semibold dark:border-orange-800 sm:block">বের হও</button>
              </span>
            ) : (
              <a href="/login" className="btn-neon whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold text-white">ঢোকো</a>
            )}
            <button onClick={() => setShowHistory(true)} className="btn-ghost-neon hidden rounded-full border border-orange-200 px-3 py-2 text-sm font-semibold dark:border-orange-800 sm:block lg:hidden">আগের কথা</button>
            <button onClick={downloadApp} className="btn-neon whitespace-nowrap rounded-full px-3 py-2 text-sm font-bold text-white">
              📱 <span className="hidden min-[420px]:inline">অ্যাপ নামাও</span><span className="min-[420px]:hidden">অ্যাপ</span>
            </button>
            <button onClick={toggleDark} aria-label="Dark mode toggle" className="btn-ghost-neon hidden rounded-full border border-orange-200 p-2.5 dark:border-orange-800 sm:block">
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button onClick={() => setShowMenu(!showMenu)} aria-label="মেনু" className="btn-ghost-neon rounded-full border border-orange-200 p-2.5 dark:border-orange-800 lg:hidden">
              {showMenu ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </header>
        {showMenu && (
          <div className="mx-5 mb-2 space-y-1 rounded-3xl border border-orange-100 bg-white p-3 shadow-lg dark:border-orange-900/40 dark:bg-[#1c1207] lg:hidden">
            <button onClick={() => { setShowMenu(false); startLiveCall(); }} className="block w-full rounded-2xl px-4 py-3 text-left font-semibold hover:bg-orange-50 dark:hover:bg-orange-950/40">🐯📞 লাইভ কথা বলো</button>
            <button onClick={() => { setShowMenu(false); setShowConnect(true); }} className="block w-full rounded-2xl px-4 py-3 text-left font-semibold hover:bg-orange-50 dark:hover:bg-orange-950/40">🔌 সেবা যুক্ত করো</button>
            <button onClick={() => { setShowMenu(false); setEmail2Step(localStorage.getItem("tiger-2step-email") === "on"); setShowSecurity(true); }} className="block w-full rounded-2xl px-4 py-3 text-left font-semibold hover:bg-orange-50 dark:hover:bg-orange-950/40">🔐 নিরাপত্তা (দুই ধাপ)</button>
            <button onClick={() => { setShowMenu(false); openKeys(); }} className="block w-full rounded-2xl px-4 py-3 text-left font-semibold hover:bg-orange-50 dark:hover:bg-orange-950/40">🔑 API চাবি</button>
            <button onClick={() => { setShowMenu(false); setShowHistory(true); }} className="block w-full rounded-2xl px-4 py-3 text-left font-semibold hover:bg-orange-50 dark:hover:bg-orange-950/40">🗂️ আগের কথা</button>
            {installPrompt && (
              <button onClick={async () => { setShowMenu(false); installPrompt.prompt(); await installPrompt.userChoice; setInstallPrompt(null); }} className="block w-full rounded-2xl px-4 py-3 text-left font-semibold hover:bg-orange-50 dark:hover:bg-orange-950/40">📱 অ্যাপ বসাও</button>
            )}
            <button onClick={() => { toggleDark(); }} className="block w-full rounded-2xl px-4 py-3 text-left font-semibold hover:bg-orange-50 dark:hover:bg-orange-950/40">{dark ? "☀️ আলো করো" : "🌙 অন্ধকার করো"}</button>
            {session?.user ? (
              <button onClick={() => { setShowMenu(false); handleSignOut(); }} className="block w-full rounded-2xl px-4 py-3 text-left font-semibold hover:bg-orange-50 dark:hover:bg-orange-950/40">🚪 বের হও ({session.user.name})</button>
            ) : (
              <a href="/login" className="block rounded-2xl px-4 py-3 font-semibold hover:bg-orange-50 dark:hover:bg-orange-950/40">🔑 ঢোকো / হিসাব খোলো</a>
            )}
          </div>
        )}

        <div className="px-5"><AdBanner /></div>
        <section className="px-5 text-center">
          <span className="inline-block rounded-full border border-orange-200 bg-white px-4 py-1.5 text-sm font-semibold text-neon-700 dark:border-orange-800 dark:bg-[#241708] dark:text-neon-400">
            ✨ সব কাজের জন্য একটাই এআই — কোড • কথা • তৈরি
          </span>
          <h1 className="mt-4 text-6xl font-black tracking-tight md:text-7xl">
            Tiger <span className="neon-text">AI</span>{" "}
            <span className={loading ? "tiger-work" : "tiger-hop"}>🐯</span>
          </h1>
          <h2 className="mt-2 text-4xl font-black md:text-5xl">
            Made in <span className="neon-text">Bangladesh</span> 🇧🇩
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-500 dark:text-slate-400">
            তোমার এআই কোডিং সহকারী — কোড লিখবে, দেখবে, ভুল হলে ঠিক করবে। বাংলা বা ইংরেজি, যেটা বলো।
          </p>
          <p className="mt-2 text-sm font-bold text-neon-700 dark:text-neon-400">
            Developer: Md Ifti Araf Prince
          </p>
        </section>

        {/* Chat */}
        <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 pb-6 pt-6">
          <div className="flex-1 space-y-4 overflow-y-auto rounded-3xl border border-orange-100 bg-white p-5 shadow-neon/10 dark:border-orange-900/40 dark:bg-[#1a1206]">
            {messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
                <span className="text-4xl">🐯</span>
                <p className="mt-2 font-semibold">টাইগার এআইকে কিছু বলো</p>
                <p className="text-sm">যেমন: “একটা লগইন পাতা বানাও” বা “আমার কোডের ভুল ঠিক করো”</p>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div className={
                  m.role === "user"
                    ? "max-w-[85%] whitespace-pre-wrap rounded-3xl rounded-br-md bg-orange-100 px-4 py-3 dark:bg-orange-900/50"
                    : "max-w-[85%] whitespace-pre-wrap rounded-3xl rounded-bl-md border border-orange-100 px-4 py-3 dark:border-orange-900/40"
                }>
                  {m.role === "assistant" && (
                    <p className="mb-1 flex items-center gap-2 text-xs font-bold text-neon-600">
                      🐯 Tiger AI
                      <button onClick={() => (speaking ? stopSpeaking() : speak(m.content))} aria-label="উত্তর শোনো" className="btn-ghost-neon rounded-full border border-orange-200 p-1 dark:border-orange-800">
                        {speaking ? <Square size={12} /> : <Volume2 size={12} />}
                      </button>
                    </p>
                  )}
                  {m.content}
                  {m.image && (
                    <span className="mt-3 block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.image} alt="Tiger AI বানানো ছবি" className="w-full rounded-2xl" />
                      <a href={m.image} download="tiger-ai-image.png" className="btn-neon mt-2 inline-block rounded-full px-4 py-2 text-sm font-semibold text-white">
                        ছবিটা নামিয়ে নাও
                      </a>
                    </span>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-end gap-3">
                <span className="flex flex-col items-center">
                  <span className="tiger-work text-5xl">🐯</span>
                  <span className="tiger-shadow mt-1 h-2 w-10 rounded-full bg-orange-900/40" />
                </span>
                <span className="tiger-bubble rounded-3xl rounded-bl-md bg-orange-100 px-4 py-2 font-bold text-orange-700 dark:bg-orange-950/60 dark:text-orange-300">
                  {/website|ওয়েবসাইট|app|অ্যাপ|game|গেম|code|কোড|banaw|বানাও|fix|ঠিক কর|design|ডিজাইন|image|ছবি/i.test(messages[messages.length - 1]?.content || "")
                    ? "কাজ করতেছি…"
                    : "ভাবছি…"}
                </span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {latestCode && (
            <div className="mt-4 overflow-hidden rounded-[2rem] border border-orange-200/70 bg-white/80 shadow-[0_20px_60px_-20px_rgba(234,88,12,0.35)] backdrop-blur-xl dark:border-orange-800/60 dark:bg-[#1a1206]/85">
              <div className="flex flex-wrap items-center gap-2 border-b border-orange-100 px-4 py-3 dark:border-orange-900/40">
                <span className="flex items-center gap-1.5 font-bold"><Eye size={16} className="text-neon-600" /> লাইভ দেখো — অ্যাপ / গেম / ওয়েবসাইট</span>
                <div className="ml-auto flex flex-wrap justify-end gap-1.5">
                  <button onClick={() => setPanelTab("preview")} className={panelTab === "preview" ? "btn-neon rounded-full whitespace-nowrap px-2.5 py-1.5 text-xs font-semibold text-white" : "btn-ghost-neon rounded-full border border-orange-200 whitespace-nowrap px-2.5 py-1.5 text-xs font-medium dark:border-orange-800"}>দেখো</button>
                  <button onClick={() => setPanelTab("code")} className={panelTab === "code" ? "btn-neon rounded-full whitespace-nowrap px-2.5 py-1.5 text-xs font-semibold text-white" : "btn-ghost-neon rounded-full border border-orange-200 whitespace-nowrap px-2.5 py-1.5 text-xs font-medium dark:border-orange-800"}>কোড</button>
                  <button onClick={downloadCode} className="btn-neon flex items-center gap-1 rounded-full whitespace-nowrap px-2.5 py-1.5 text-xs font-semibold text-white">
                    <Download size={14} /> নামিয়ে নাও
                  </button>
                  {isHtml && (
                    <button onClick={() => setShowDeploy(!showDeploy)} className="btn-neon flex items-center gap-1 rounded-full whitespace-nowrap px-2.5 py-1.5 text-xs font-semibold text-white">
                      🐯🚀 লাইভ করো
                    </button>
                  )}
                  {isHtml && (
                    <button onClick={openPreviewBig} className="btn-ghost-neon flex items-center gap-1 rounded-full border border-orange-200 whitespace-nowrap px-2.5 py-1.5 text-xs font-medium dark:border-orange-800">
                      <ExternalLink size={14} /> বড় করে দেখো
                    </button>
                  )}
                </div>
              </div>
              {showDeploy && isHtml && (
                <div className="space-y-3 border-b border-orange-100 px-4 py-4 dark:border-orange-900/40">
                  <p className="font-bold">🚀 ওয়েবসাইটটা লাইভ করো</p>
                  <input value={deployName} onChange={(e) => setDeployName(e.target.value)} placeholder="ওয়েবসাইটের নাম (ইংরেজিতে)" className="w-full rounded-2xl border border-orange-200 bg-white px-4 py-2.5 outline-none focus:border-orange-400 dark:border-orange-800 dark:bg-[#1a1206]" />
                  {(
                    [
                      ["github", "GitHub চাবি", "GitHub-এ তোলো", "https://github.com/settings/tokens/new"],
                      ["vercel", "Vercel চাবি", "Vercel-এ লাইভ করো", "https://vercel.com/account/settings/tokens"],
                      ["netlify", "Netlify চাবি", "Netlify-তে লাইভ করো", "https://app.netlify.com/user/applications"],
                    ] as const
                  ).map(([key, label, btn, link]) => (
                    <div key={key} className="flex flex-wrap items-center gap-2">
                      <input
                        type="password"
                        value={deployTokens[key]}
                        onChange={(e) => setDeployTokens({ ...deployTokens, [key]: e.target.value })}
                        placeholder={label}
                        className="min-w-40 flex-1 rounded-2xl border border-orange-200 bg-white px-4 py-2.5 outline-none focus:border-orange-400 dark:border-orange-800 dark:bg-[#1a1206]"
                      />
                      <button onClick={() => deploySite(key)} disabled={!!deploying} className="btn-neon rounded-full px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                        {deploying === key ? "তুলছি…" : btn}
                      </button>
                      <a href={link} target="_blank" rel="noreferrer" className="text-sm font-semibold text-neon-700 underline dark:text-neon-400">চাবি বানাও</a>
                    </div>
                  ))}
                  <div className="rounded-2xl border border-orange-100 p-3 dark:border-orange-900/40">
                    <p className="font-bold">🔑 নিজের Key ও Value যোগ করো</p>
                    <p className="mt-1 text-xs text-slate-500">যেকোনো অ্যাপ/ওয়েবসাইটের API key এখানে বসালে লাইভ ওয়েবসাইটে <span className="font-mono">window.ENV.KEY</span> হিসেবে পাওয়া যাবে। সাবধান: এটা সবার চোখে পড়তে পারে, গোপন চাবি বসিও না।</p>
                    {envVars.map((v, i) => (
                      <div key={i} className="mt-2 flex gap-2">
                        <input value={v.key} onChange={(e) => setEnvVars(envVars.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))} placeholder="KEY যেমন API_KEY" className="min-w-0 flex-1 rounded-2xl border border-orange-200 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-orange-400 dark:border-orange-800 dark:bg-[#1a1206]" />
                        <input value={v.value} onChange={(e) => setEnvVars(envVars.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} placeholder="Value" className="min-w-0 flex-1 rounded-2xl border border-orange-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-400 dark:border-orange-800 dark:bg-[#1a1206]" />
                        <button onClick={() => setEnvVars(envVars.filter((_, j) => j !== i))} className="rounded-full bg-red-50 px-3 text-sm font-semibold text-red-600 dark:bg-red-950/40">মুছো</button>
                      </div>
                    ))}
                    <button onClick={() => setEnvVars([...envVars, { key: "", value: "" }])} className="btn-ghost-neon mt-2 rounded-full border border-orange-200 px-4 py-2 text-sm font-semibold dark:border-orange-800">＋ Key যোগ করো</button>
                  </div>
                  <p className="text-xs text-slate-500">চাবি শুধু তোমার এই ফোন/ব্রাউজারেই জমা থাকবে, কারো কাছে যাবে না।</p>
                  {deployMsg && <p className="rounded-2xl bg-orange-50 px-4 py-3 text-sm font-medium dark:bg-orange-950/40">{deployMsg}</p>}
                </div>
              )}
              {panelTab === "preview" ? (
                isHtml ? (
                  <iframe title="ওয়েবসাইটের ঝলক" sandbox="allow-scripts" srcDoc={previewHtml} className="h-[26rem] w-full bg-white" />
                ) : (
                  <p className="p-5 text-sm text-slate-500 dark:text-slate-400">এই কোডটা ওয়েবসাইটের না, তাই ঝলক দেখানো যাচ্ছে না। ওয়েবসাইট বানাতে বললেই এখানে দেখতে পাবে কেমন হয়েছে।</p>
                )
              ) : (
                <pre className="max-h-[26rem] overflow-auto bg-[#1f1405] p-4 text-sm leading-6 text-orange-100">{shownCode}</pre>
              )}
            </div>
          )}

          {files.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {files.map((f, i) => (
                <span key={i} className="flex items-center gap-1.5 rounded-full bg-orange-100 py-1 pl-1 pr-3 text-xs font-semibold dark:bg-orange-900/50">
                  {f.kind === "image" && f.data ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`data:${f.mimeType};base64,${f.data}`} alt="" className="h-6 w-6 rounded-full object-cover" />
                  ) : (
                    <Paperclip size={12} className="ml-1.5" />
                  )}
                  {f.name}
                  <button onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label="ফাইল বাদ দাও"><X size={12} /></button>
                </span>
              ))}
            </div>
          )}

          <div className="mt-4 rounded-[2rem] border border-orange-200/70 bg-white/80 p-3 shadow-[0_20px_60px_-20px_rgba(234,88,12,0.35)] backdrop-blur-xl dark:border-orange-800/60 dark:bg-[#1a1206]/85">
            <textarea
              value={input}
              onFocus={() => { if (!session?.user) router.push("/login"); }}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              rows={2}
              placeholder="টাইগার এআইকে বলো… কোড বানাও, ভুল ঠিক করো, বুঝিয়ে দাও"
              className="w-full resize-none bg-transparent px-2 py-1 outline-none"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => setShowTools(!showTools)} title="সব সুবিধা" className={showTools ? "btn-neon flex h-10 w-10 items-center justify-center rounded-full text-xl font-bold text-white" : "btn-ghost-neon flex h-10 w-10 items-center justify-center rounded-full border border-orange-200 text-xl font-bold dark:border-orange-800"}>
                {showTools ? "×" : "＋"}
              </button>
              {showTools && (<>
              <label title="ক্যামেরা দিয়ে ছবি তোলো" className="btn-ghost-neon flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-orange-200 text-lg dark:border-orange-800">
                <Camera size={18} />
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={onFiles} />
              </label>
              <label title="ছবি দাও" className="btn-ghost-neon flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-orange-200 text-lg dark:border-orange-800">
                <ImageIcon size={18} />
                <input type="file" accept="image/*" multiple className="hidden" onChange={onFiles} />
              </label>
              <label title="ভিডিও দাও" className="btn-ghost-neon flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-orange-200 text-lg dark:border-orange-800">
                <Video size={18} />
                <input type="file" accept="video/*" multiple className="hidden" onChange={onFiles} />
              </label>
              <label title="ফাইল বা PDF দাও" className="btn-ghost-neon flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-orange-200 text-lg dark:border-orange-800">
                <Paperclip size={18} />
                <input type="file" multiple className="hidden" onChange={onFiles} />
              </label>
              <label title="Figma / Penpot ডিজাইন দাও" className="btn-ghost-neon flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-orange-200 text-lg dark:border-orange-800">
                🎨
                <input type="file" accept="image/*,.svg,.json,.fig,.penpot,.pdf" multiple className="hidden" onChange={onFiles} />
              </label>
              <button
                onClick={startLiveCall}
                title="লাইভ কথা বলো" className="btn-neon flex h-10 w-10 items-center justify-center rounded-full text-base font-bold text-white"
              >
                📞
              </button>
              <button
                onClick={toggleListening}
                className={listening ? "btn-neon flex h-10 w-10 animate-pulse items-center justify-center rounded-full text-white" : "btn-ghost-neon flex h-10 w-10 items-center justify-center rounded-full border border-orange-200 dark:border-orange-800"}
                aria-label="কথা বলো"
              >
                <Mic size={18} />
              </button>
              <button
                onClick={toggleVoiceReply}
                title="কণ্ঠে উত্তর চালু/বন্ধ"
                className="btn-ghost-neon flex h-10 w-10 items-center justify-center rounded-full border border-orange-200 dark:border-orange-800"
                aria-label="কণ্ঠে উত্তর"
              >
                {voiceReply ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>
              <button
                onClick={() => setDeep(!deep)}
                title="গভীর ভাবো — বেশি গবেষণা করে উত্তর"
                className={deep ? "btn-neon flex h-10 items-center justify-center gap-1 rounded-full px-3 text-sm font-bold text-white" : "btn-ghost-neon flex h-10 items-center justify-center gap-1 rounded-full border border-orange-200 px-3 text-sm font-bold dark:border-orange-800"}
                aria-label="গভীর ভাবো"
              >
                🧠 গভীর
              </button>
              <button
                onClick={() => setResearch(!research)}
                className={research ? "btn-neon flex h-10 w-10 items-center justify-center rounded-full text-white" : "btn-ghost-neon flex h-10 w-10 items-center justify-center rounded-full border border-orange-200 dark:border-orange-800"}
                aria-label="ব্রাউজার গবেষণা"
              >
                <Globe size={18} />
              </button>
              {speaking && (
                <button onClick={stopSpeaking} className="btn-ghost-neon flex items-center gap-1.5 rounded-full border border-orange-200 px-3 py-1.5 text-sm font-medium dark:border-orange-800" aria-label="বলা থামাও">
                  <Square size={14} /> বলা থামাও
                </button>
              )}
              </>)}
              <button onClick={() => send()} disabled={loading} className="btn-neon ml-auto rounded-full p-3 text-white disabled:opacity-50" aria-label="Send">
                <span className="relative"><Send size={18} /><span className="absolute -right-2 -top-2 text-[10px]">🐯</span></span>
              </button>
            </div>
            {voiceError && <p className="px-2 pt-2 text-sm font-medium text-red-500">{voiceError}</p>}
            {fileError && <p className="px-2 pt-2 text-sm font-medium text-red-500">{fileError}</p>}
          </div>

          <div className="mt-4 flex flex-col items-center gap-2">
            <button onClick={() => setShowIdeas(!showIdeas)} className="btn-neon flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white">
              🐯✨ কী বানাতে চাও? {showIdeas ? "▲" : "▼"}
            </button>
            {showIdeas && (
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <button key={s.label} onClick={() => { setShowIdeas(false); send(s.label); }} className="btn-ghost-neon flex items-center gap-2 rounded-full border border-orange-200 bg-white px-4 py-2 text-sm font-medium dark:border-orange-800 dark:bg-[#1a1206]">
                    <s.icon size={16} className="text-neon-600" /> {s.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      {showAppHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" onClick={() => setShowAppHelp(false)}>
          <div className="w-full max-w-md rounded-3xl bg-white p-6 text-center dark:bg-[#1c1207]" onClick={(e) => e.stopPropagation()}>
            <p className="text-6xl">🐯</p>
            <h2 className="mt-2 text-xl font-black">Tiger AI অ্যাপ নামাও</h2>
            <p className="mt-3 text-left leading-7 text-slate-600 dark:text-slate-300">
              ১. ব্রাউজারের উপরে ডানদিকে <b>⋮ মেনু</b> চাপ দাও<br />
              ২. <b>Install app</b> বা <b>Add to Home screen</b> চাপ দাও<br />
              ৩. <b>Install / Add</b> চাপ দিলেই ফোনে Tiger AI অ্যাপ বসে যাবে
            </p>
            <button onClick={() => setShowAppHelp(false)} className="btn-neon mt-5 rounded-full px-6 py-2.5 font-bold text-white">বুঝেছি</button>
          </div>
        </div>
      )}
      {showConnect && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" onClick={() => setShowConnect(false)}>
          <div className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-3xl bg-white p-6 dark:bg-[#1c1207]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black">🔌 সেবা যুক্ত করো</h2>
              <button onClick={() => setShowConnect(false)} aria-label="বন্ধ করো"><X size={20} /></button>
            </div>
            <p className="mt-2 text-sm text-slate-500">GitHub, Vercel-এর মতো সেবা যুক্ত করলে Tiger AI তোমার হয়ে ওয়েবসাইট তুলতে ও লাইভ করতে পারবে। চাবি শুধু তোমার ফোনেই থাকবে।</p>
            <div className="mt-4 space-y-3">
              {(
                [
                  ["github", "🐙 GitHub", "https://github.com/settings/tokens/new"],
                  ["vercel", "▲ Vercel", "https://vercel.com/account/settings/tokens"],
                  ["netlify", "◆ Netlify", "https://app.netlify.com/user/applications"],
                  ["render", "🎨 Render", "https://dashboard.render.com/u/settings#api-keys"],
                  ["stripe", "💳 Stripe", "https://dashboard.stripe.com/apikeys"],
                  ["supabase", "⚡ Supabase", "https://supabase.com/dashboard/account/tokens"],
                  ["gmail", "✉️ Gmail", "https://console.cloud.google.com/apis/credentials"],
                  ["drive", "📁 Google Drive", "https://console.cloud.google.com/apis/credentials"],
                  ["calendar", "📅 Google Calendar", "https://console.cloud.google.com/apis/credentials"],
                  ["facebook", "📘 Facebook", "https://developers.facebook.com/apps"],
                  ["instagram", "📸 Instagram", "https://developers.facebook.com/apps"],
                  ["spotify", "🎵 Spotify", "https://developer.spotify.com/dashboard"],
                  ["dropbox", "📦 Dropbox", "https://www.dropbox.com/developers/apps"],
                  ["canva", "🎨 Canva", "https://www.canva.com/developers/integrations"],
                  ["zoom", "📹 Zoom", "https://marketplace.zoom.us/develop/create"],
                ] as const
              ).map(([key, label, link]) => (
                <div key={key} className="rounded-2xl border border-orange-100 p-3 dark:border-orange-900/40">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{label}</span>
                    <a href={link} target="_blank" rel="noreferrer" className="text-sm font-semibold text-neon-700 underline dark:text-neon-400">চাবি বানাও</a>
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input type="password" value={connectTokens[key] || ""} onChange={(e) => setConnectTokens({ ...connectTokens, [key]: e.target.value })} placeholder="চাবি বসাও" className="min-w-0 flex-1 rounded-2xl border border-orange-200 px-3 py-2 text-sm outline-none focus:border-orange-400 dark:border-orange-800 dark:bg-[#1a1206]" />
                    <button onClick={() => connectService(key)} className="btn-neon rounded-full px-4 py-2 text-sm font-semibold text-white">যুক্ত করো</button>
                  </div>
                  {connectMsg[key] && <p className="mt-1 text-sm font-medium">{connectMsg[key]}</p>}
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-2xl border border-dashed border-orange-300 p-4 dark:border-orange-800">
              <p className="font-bold">🔌 নিজের সেবা যুক্ত করো (Custom)</p>
              <p className="mt-1 text-sm text-slate-500">যেকোনো অ্যাপ/ওয়েবসাইটের API ঠিকানা আর চাবি বসালে Tiger AI সেটা ব্যবহার করতে পারবে।</p>
              <input value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="সেবার নাম, যেমন আমার দোকান" className="mt-3 w-full rounded-2xl border border-orange-200 px-3 py-2 text-sm outline-none focus:border-orange-400 dark:border-orange-800 dark:bg-[#1a1206]" />
              <input value={customUrl} onChange={(e) => setCustomUrl(e.target.value)} placeholder="API ঠিকানা https://…" className="mt-2 w-full rounded-2xl border border-orange-200 px-3 py-2 text-sm outline-none focus:border-orange-400 dark:border-orange-800 dark:bg-[#1a1206]" />
              <input type="password" value={customKey} onChange={(e) => setCustomKey(e.target.value)} placeholder="API চাবি" className="mt-2 w-full rounded-2xl border border-orange-200 px-3 py-2 text-sm outline-none focus:border-orange-400 dark:border-orange-800 dark:bg-[#1a1206]" />
              <button onClick={saveCustom} className="btn-neon mt-3 rounded-full px-5 py-2 text-sm font-bold text-white">যুক্ত করো</button>
              {customMsg && <p className="mt-2 text-sm font-medium">{customMsg}</p>}
              {customList.map((c: any, i: number) => (
                <div key={i} className="mt-2 flex items-center gap-2 rounded-2xl bg-orange-50 px-3 py-2 text-sm dark:bg-orange-950/40">
                  <span className="min-w-0 flex-1 truncate font-semibold">✅ {c.name}</span>
                  <button onClick={() => removeCustom(i)} className="font-semibold text-red-500">মুছো</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {showKeys && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" onClick={() => setShowKeys(false)}>
          <div className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-3xl bg-white p-6 dark:bg-[#1c1207]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black">🔑 Tiger AI API চাবি</h2>
              <button onClick={() => setShowKeys(false)} aria-label="বন্ধ করো"><X size={20} /></button>
            </div>
            <p className="mt-2 text-sm text-slate-500">নিজের অ্যাপ, ওয়েবসাইট বা VS Code-এ Tiger AI লাগাতে এই চাবি ব্যবহার করো।</p>
            <div className="mt-4 flex gap-2">
              <input value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="চাবির নাম" className="min-w-0 flex-1 rounded-2xl border border-orange-200 px-4 py-2.5 outline-none focus:border-orange-400 dark:border-orange-800 dark:bg-[#1a1206]" />
              <button onClick={createKey} className="btn-neon rounded-full px-4 py-2.5 text-sm font-semibold text-white">চাবি বানাও</button>
            </div>
            {newKey && (
              <div className="mt-3 rounded-2xl bg-green-50 p-4 dark:bg-green-950/40">
                <p className="text-sm font-bold text-green-700 dark:text-green-300">তোমার নতুন চাবি — এখনই কপি করে রাখো, আর দেখানো হবে না:</p>
                <p className="mt-1 break-all font-mono text-sm">{newKey}</p>
              </div>
            )}
            <div className="mt-4 space-y-2">
              {apiKeys.map((k) => (
                <div key={k.id} className="flex items-center gap-2 rounded-2xl border border-orange-100 px-4 py-3 dark:border-orange-900/40">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{k.name}</span>
                    <span className="block font-mono text-xs text-slate-500">{k.prefix}…</span>
                  </span>
                  <button onClick={() => deleteKey(k.id)} className="rounded-full bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-600 dark:bg-red-950/40">মুছো</button>
                </div>
              ))}
              {!apiKeys.length && <p className="text-sm text-slate-500">এখনো কোনো চাবি বানাওনি।</p>}
            </div>
            <pre className="mt-4 overflow-auto rounded-2xl bg-[#1f1405] p-4 text-xs leading-5 text-orange-100">{`fetch("https://tiger-ai-nhr7.onrender.com/api/v1/chat", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": "Bearer tiger_তোমার_চাবি"
  },
  body: JSON.stringify({ message: "একটা ওয়েবসাইট বানাও" })
})`}</pre>
          </div>
        </div>
      )}
      {liveCall && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-orange-500 via-orange-400 to-yellow-400 px-6 text-center text-white">
          <p className="animate-bounce text-8xl">🐯</p>
          <h2 className="mt-4 text-3xl font-black">Tiger AI</h2>
          <p className="mt-1 font-semibold">লাইভ কথা হচ্ছে…</p>
          <p className="mt-6 min-h-8 text-xl font-bold">
            {listening ? "🎙️ শুনছি, বলো…" : loading ? "🤔 ভাবছি…" : speaking ? "🔊 বলছি…" : "একটু দাঁড়াও…"}
          </p>
          {input && <p className="mt-3 max-w-md rounded-3xl bg-white/20 px-5 py-3 font-medium">{input}</p>}
          <button onClick={endLiveCall} className="mt-10 rounded-full bg-red-600 px-8 py-4 text-lg font-black shadow-xl">
            📵 কথা শেষ করো
          </button>
        </div>
      )}
      
      {showSecurity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowSecurity(false)}>
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl dark:bg-[#1c1207]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black">🔐 নিরাপত্তা</h2>
              <button onClick={() => setShowSecurity(false)} className="rounded-full border border-orange-200 px-3 py-1 font-bold dark:border-orange-800">✕</button>
            </div>
            <div className="mt-4 rounded-2xl border border-orange-100 p-4 dark:border-orange-900/40">
              <p className="font-bold">✉️ ইমেইল কোডে দুই ধাপ</p>
              <p className="mt-1 text-sm text-slate-500">চালু থাকলে গোপন শব্দের পর ইমেইলের কোডও বসাতে হবে। নিজের ইচ্ছায় চালু/বন্ধ করো।</p>
              <button onClick={() => { const v = !email2Step; setEmail2Step(v); localStorage.setItem("tiger-2step-email", v ? "on" : "off"); setSecMsg(v ? "✅ ইমেইল দুই ধাপ চালু হলো" : "ইমেইল দুই ধাপ বন্ধ হলো"); }} className="btn-neon mt-3 rounded-full px-4 py-2 font-bold text-white">
                {email2Step ? "বন্ধ করো" : "চালু করো"}
              </button>
              <span className="ml-2 font-bold">{email2Step ? "🟢 চালু" : "⚪ বন্ধ"}</span>
            </div>
            <div className="mt-4 rounded-2xl border border-orange-100 p-4 dark:border-orange-900/40">
              <p className="font-bold">📱 Google Authenticator অ্যাপ</p>
              <p className="mt-1 text-sm text-slate-500">গোপন শব্দ বসিয়ে চালু করো, তারপর QR ছবিটা Authenticator অ্যাপে স্ক্যান করো।</p>
              <input type="password" value={secPassword} onChange={(e) => setSecPassword(e.target.value)} placeholder="তোমার গোপন শব্দ" className="mt-2 w-full rounded-2xl border border-orange-200 px-3 py-2 text-sm outline-none focus:border-orange-400 dark:border-orange-800 dark:bg-[#1a1206]" />
              <div className="mt-2 flex gap-2">
                <button onClick={async () => { const { data, error } = await (authClient.twoFactor as any).enable({ password: secPassword }); if (error) setSecMsg(error.message || "চালু করা যায়নি"); else { setTotpUri(data.totpURI); setSecMsg("QR স্ক্যান করে অ্যাপের কোডটা বসাও"); } }} className="btn-neon rounded-full px-4 py-2 font-bold text-white">চালু করো</button>
                <button onClick={async () => { const { error } = await (authClient.twoFactor as any).disable({ password: secPassword }); setSecMsg(error ? (error.message || "বন্ধ করা যায়নি") : "Authenticator বন্ধ হলো"); setTotpUri(""); }} className="rounded-full border border-orange-200 px-4 py-2 font-bold dark:border-orange-800">বন্ধ করো</button>
              </div>
              {totpUri && (
                <div className="mt-3 text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(totpUri)}`} alt="Authenticator QR" className="mx-auto rounded-2xl" />
                  <p className="mt-2 text-xs text-slate-500">QR স্ক্যান না হলে এই গোপন কোডটা Authenticator অ্যাপে হাতে বসাও:</p>
                  <p className="mt-1 break-all rounded-2xl bg-orange-50 px-3 py-2 font-mono text-sm font-bold dark:bg-orange-950/40">{(totpUri.match(/secret=([^&]+)/) || [])[1] || ""}</p>
                  <button onClick={() => { navigator.clipboard?.writeText((totpUri.match(/secret=([^&]+)/) || [])[1] || ""); setSecMsg("✅ গোপন কোড কপি হয়েছে"); }} className="mt-2 rounded-full border border-orange-200 px-4 py-1.5 text-sm font-bold dark:border-orange-800">কোড কপি করো</button>
                  <input value={totpCode} onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="অ্যাপের ৬ সংখ্যার কোড" className="mt-3 w-full rounded-2xl border border-orange-200 px-3 py-2 text-center text-lg font-black tracking-[0.3em] outline-none focus:border-orange-400 dark:border-orange-800 dark:bg-[#1a1206]" />
                  <button onClick={async () => { const { error } = await (authClient.twoFactor as any).verifyTotp({ code: totpCode }); setSecMsg(error ? (error.message || "কোড মেলেনি") : "✅ Authenticator চালু হয়ে গেছে"); if (!error) setTotpUri(""); }} className="btn-neon mt-2 rounded-full px-4 py-2 font-bold text-white">কোড মিলিয়ে চালু করো</button>
                </div>
              )}
            </div>
            <div className="mt-4 rounded-2xl border border-orange-100 p-4 dark:border-orange-900/40">
              <p className="font-bold">👁️ মুখ / আঙুলের ছাপ (Passkey)</p>
              <p className="mt-1 text-sm text-slate-500">ফোনের মুখ চেনা বা আঙুলের ছাপ দিয়ে ঢুকতে পারবে। এই ফোনেই চালু করতে হবে।</p>
              <button onClick={async () => { const { error } = await (authClient.passkey as any).addPasskey({ name: "Tiger AI" }); if (!error) localStorage.setItem("tiger-passkey-on", "on"); setSecMsg(error ? (error.message || "চালু করা যায়নি — ফোনে মুখ/আঙুলের লক চালু আছে তো?") : "✅ মুখ/আঙুল দিয়ে ঢোকা চালু হয়ে গেছে"); }} className="btn-neon mt-3 rounded-full px-4 py-2 font-bold text-white">
                মুখ / আঙুল চালু করো
              </button>
            </div>
            {secMsg && <p className="mt-3 rounded-2xl bg-orange-50 px-4 py-3 text-sm font-semibold dark:bg-orange-950/40">{secMsg}</p>}
          </div>
        </div>
      )}
</main>

      {showHistory && (
        <div className="fixed inset-0 z-50 bg-black/40 lg:hidden" onClick={() => setShowHistory(false)}>
          <div className="h-full w-72 overflow-y-auto bg-white p-4 dark:bg-[#1c1207]" onClick={(e) => e.stopPropagation()}>
            <button onClick={newChat} className="btn-neon flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 font-semibold text-white"><Plus size={18} /> নতুন কথা</button>
            <p className="mt-5 text-xs font-bold uppercase tracking-wider text-slate-400">আগের কথা</p>
            {chats.length === 0 && <p className="mt-2 text-sm text-slate-400">এখনো কোনো কথা জমেনি</p>}
            {chats.map((c) => (
              <div key={c.id} className="mt-1 flex items-center gap-1">
                <button onClick={() => openChat(c.id)} className={`btn-ghost-neon block min-w-0 flex-1 truncate rounded-xl border px-3 py-2 text-left text-sm ${c.id === activeId ? "border-orange-300 bg-orange-50 font-semibold dark:border-orange-800 dark:bg-orange-950/40" : "border-transparent"}`}>{c.title}</button>
                <button onClick={() => deleteChat(c.id)} aria-label="মুছে ফেলো" className="rounded-full p-1.5 text-slate-400 hover:text-red-500"><X size={14} /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Right code panel */}
      <aside className="hidden w-[26rem] shrink-0 flex-col p-5 xl:flex">
        <div className="overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-lg dark:border-orange-900/40 dark:bg-[#1c1207]">
          <div className="flex items-center gap-2 border-b border-orange-100 px-4 py-3 dark:border-orange-900/40">
            <span className="h-3 w-3 rounded-full bg-red-400" />
            <span className="h-3 w-3 rounded-full bg-yellow-400" />
            <span className="h-3 w-3 rounded-full bg-green-400" />
            <span className="ml-2 text-sm font-semibold">tiger-ai.tsx</span>
            <button className="btn-neon ml-auto flex items-center gap-1 rounded-full whitespace-nowrap px-2.5 py-1.5 text-xs font-semibold text-white">
              <Play size={14} /> Run
            </button>
          </div>
          <pre className="max-h-[34rem] overflow-auto bg-[#1f1405] p-4 text-sm leading-6 text-orange-100">{shownCode}</pre>
          <div className="p-4 text-sm">
            <p className="font-bold">🐯 Tiger AI</p>
            <p className="mt-1 text-slate-500 dark:text-slate-400">
              Code ekhane dekhabe, review ar fix shoho. API key bosale real code ashbe.
            </p>
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-slate-400">Secure &amp; Private • Made for Bangladesh 🇧🇩<br />Developer: Md Ifti Araf Prince</p>
      </aside>
    </div>
  );
}
