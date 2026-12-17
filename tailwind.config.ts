import type { Config } from "tailwindcss";
export default {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: { colors: { neon: { 400:"#fbbf24",500:"#f59e0b",600:"#ea580c",700:"#c2410c" } },
    boxShadow: { neon: "0 0 24px rgba(249,115,22,.45)" } } },
  plugins: [],
} satisfies Config;
