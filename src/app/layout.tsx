import type { Metadata } from "next";
import { Manrope, Geist_Mono } from "next/font/google";
import { cache, Suspense } from "react";
import { Icon } from "@/components/icon";
import { FlairProvider } from "@/components/flair-provider";
import { AccountMenu, Sidebar } from "@/components/sidebar";
import { PageMotion, PortalFeedback } from "@/components/portal-feedback";
import { getSessionFromCookie } from "@/lib/session";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-portal-sans",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
});
const account = cache(getSessionFromCookie);

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
});

export const metadata: Metadata = {
  title: { default: "UFE · ISM Portal", template: "%s · UFE ISM" },
  description: "СЭЗИС-ийн Мэдээллийн системийн менежментийн тэнхимийн хичээл, багш, ур чадвартай оюутнуудын мэдээлэл.",
};

async function AccountSidebar() {
  return <Sidebar user={await account()} />;
}

async function HeaderAccount() {
  return <AccountMenu user={await account()} />;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="mn"
      className={`${manrope.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="portal-shell font-sans">
        <FlairProvider>
        <a className="portal-skip" href="#content">Үндсэн хэсэг рүү</a>
        <Suspense fallback={<Sidebar user={null} />}>
          <AccountSidebar />
        </Suspense>
        <div className="portal-workspace">
          <header className="portal-topbar">
            <span><Icon name="grid" /> СЭЗИС <span aria-hidden="true">/</span> <strong>Оюутны портал</strong></span>
            <div className="portal-top-actions">
              <a href="https://infosys.ufe.edu.mn/" target="_blank" rel="noreferrer">InfoSys <Icon name="external" /></a>
              <Suspense fallback={<span className="portal-account-placeholder" />}><HeaderAccount /></Suspense>
            </div>
          </header>
          <main id="content" className="portal-content"><PageMotion>{children}</PageMotion></main>
          <PortalFeedback />
        </div>
        </FlairProvider>
      </body>
    </html>
  );
}
