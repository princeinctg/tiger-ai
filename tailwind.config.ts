import type { Config } from "tailwindcss";
export default {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: { colors: { neon: { 400:"#c084fc",500:"#a855f7",600:"#9333ea",700:"#7c3aed" } },
    boxShadow: { neon: "0 0 24px rgba(168,85,247,.45)" } } },
  plugins: [],
} satisfies Config;
