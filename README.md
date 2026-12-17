# Tiger AI 🐯 — Made in Bangladesh 🇧🇩

Bangladeshi AI coding assistant: code likhbe, review korbe, vul hole thik korbe.
Default e Bangla bolbe, user onno language e bolle sei language e answer dibe.
Model switch system nai — vitore merged AI, best answer age.

## Run (local)

```bash
cd ~/workspace/tiger-ai
npm install
cp .env.example .env.local   # GEMINI_API_KEY bosao (.env.local e, chat e kokhono na)
npm run dev                  # http://localhost:3000
```

API key na thakle chat honest vabe bolbe key configure kora nai — fake answer dibe na.

## Stack

Next.js 14 + TypeScript + Tailwind CSS. Light mode default, dark-mode toggle ache.
Purple neon design, button gradient hover e dan theke bam e sweep kore.

## Roadmap

1. **Web app (MVP, ekhon)** — chat, code panel, image/video/file upload UI, Gemini backend.
2. **Merged models** — Muse + ChatGPT + DeepSeek + Gemini: sob model ke question pathiye
   best answer age dekhano. Er jonno prottek provider er API key lagbe
   (`OPENAI_API_KEY`, `DEEPSEEK_API_KEY`, `ANTHROPIC_API_KEY` — .env.example e placeholder ache).
   API te taka lage, tai sotti unlimited free hbe na; free tier diye shuru.
3. **Mobile app** — PWA age, pore Capacitor/Expo.
4. **Chrome extension** — jekono page theke Tiger AI ke jiggesh kora.
5. **VS Code extension** — editor er vitore code likha/review/fix.
6. **Payment** — SSLCommerz diye bKash, Nagad, Rocket, Upay, card, bank ek API te
   (merchant account + business kagoj lagbe). Free version age, payment pore.

## Security

- API key shudhu `.env.local` / server env e. Git e commit na, chat e paste na.
- `.env*.local` gitignore kora ache.
