import { Geist_Mono, Outfit } from "next/font/google";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Provider } from "@/components/provider";
import "./global.css";

const sans = Outfit({ subsets: ["latin"], variable: "--font-outfit" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: { default: "PaisaKit", template: "%s | PaisaKit" },
  description: "Open-source TypeScript SDK for Pakistani wallet and bank payments.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col font-(family-name:--font-outfit)">
        <Provider>{children}</Provider>
      </body>
    </html>
  );
}
