import type { Metadata } from "next";
import { Libre_Franklin } from "next/font/google";
import "./globals.css";
import { TopNav } from "@/components/TopNav";

const libreFranklin = Libre_Franklin({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-libre-franklin",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Civic Virtues in Action — Educator Library",
  description:
    "Short clips from real local government meetings, tagged with civic virtues and founding principles from the Bill of Rights Institute.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={libreFranklin.variable}>
      <body className="min-h-screen bg-bri-bg text-bri-ink font-sans">
        <TopNav />
        <main>{children}</main>
      </body>
    </html>
  );
}
