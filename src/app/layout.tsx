import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tiger AI — Made in Bangladesh",
  description: "Tiger AI: Bangladeshi AI coding assistant. Code, review, fix — in Bangla or English.",
  manifest: "/manifest.json",
  icons: { icon: "/icon.svg", apple: "/icon-192.png" },
  appleWebApp: { capable: true, title: "Tiger AI", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#7c3aed" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-[#faf8ff] text-slate-900 antialiased dark:bg-[#0d0a1a] dark:text-slate-100">
        {children}
      </body>
    </html>
  );
}
