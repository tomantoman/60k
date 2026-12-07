import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Sidebar } from "@/components/sidebar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
});

export const metadata: Metadata = {
  title: { default: "UFE · ISM", template: "%s · UFE ISM" },
  description: "СЭЗИС-ийн Мэдээллийн системийн менежментийн тэнхимийн (ISMD) хичээл, багш, менторуудын нэгдсэн мэдээлэл.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="mn"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans lg:flex-row">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="hidden items-center justify-between border-b border-black/10 bg-surface px-8 py-3 text-xs text-zinc-500 lg:flex dark:border-white/10">
            <span>Санхүү Эдийн Засгийн Их Сургууль · Мэдээллийн системийн менежментийн тэнхим (ISMD)</span>
            <span className="rounded bg-ufe-yellow/20 px-2 py-0.5 font-semibold text-ufe-blue-deep dark:text-ufe-yellow">
              Зөвхөн ISMD
            </span>
          </header>
          <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
