import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { Icon } from "@/components/icon";
import { Sidebar } from "@/components/sidebar";
import { getSessionFromCookie } from "@/lib/session";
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
  title: { default: "UFE · ISM Portal", template: "%s · UFE ISM" },
  description: "СЭЗИС-ийн Мэдээллийн системийн менежментийн тэнхимийн хичээл, багш, ур чадвартай оюутнуудын мэдээлэл.",
};

async function AccountSidebar() {
  return <Sidebar user={await getSessionFromCookie()} />;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="mn"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="portal-shell font-sans">
        <a className="portal-skip" href="#content">Үндсэн хэсэг рүү</a>
        <Suspense fallback={<Sidebar user={null} />}>
          <AccountSidebar />
        </Suspense>
        <div className="portal-workspace">
          <header className="portal-topbar">
            <span><Icon name="grid" /> СЭЗИС <span aria-hidden="true">/</span> <strong>Оюутны портал</strong></span>
            <a href="https://infosys.ufe.edu.mn/" target="_blank" rel="noreferrer">InfoSys <Icon name="external" /></a>
          </header>
          <main id="content" className="portal-content">{children}</main>
        </div>
      </body>
    </html>
  );
}
