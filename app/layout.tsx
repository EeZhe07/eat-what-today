import type { Metadata, Viewport } from "next";
import { Gabarito, Ma_Shan_Zheng, Nanum_Pen_Script } from "next/font/google";
import type { ReactNode } from "react";
import { LangSync } from "@/components/LangSync";
import { STRINGS } from "@/lib/strings";
import "./globals.css";

const gabarito = Gabarito({ subsets: ["latin"], variable: "--font-gabarito" });
const nanum = Nanum_Pen_Script({ subsets: ["latin"], weight: "400", variable: "--font-nanum" });
// Chinese handwriting. Comes in many small pieces, and a phone only fetches the ones it needs.
const maShan = Ma_Shan_Zheng({ weight: "400", preload: false, variable: "--font-ma-shan" });

export const metadata: Metadata = {
  title: STRINGS.en.name,
  description: "Can't decide what to eat? Answer a few taps, or let us pick one dish and one shop.",
  // The name under the icon on an iPhone's home screen. The full name doesn't fit.
  appleWebApp: { title: "Eat what" },
};

export const viewport: Viewport = { themeColor: "#e3eae6", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${gabarito.variable} ${nanum.variable} ${maShan.variable}`}>
      <body>
        <LangSync />
        <div className="mx-auto flex min-h-dvh w-full max-w-[460px] flex-col">{children}</div>
      </body>
    </html>
  );
}
