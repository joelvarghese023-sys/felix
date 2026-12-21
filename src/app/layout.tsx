import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Cormorant_Garamond, Manrope, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider, type ThemeMode } from "@/components/providers/theme-provider";
import { ToastProvider } from "@/components/ui/toast";
import { PlayerProvider } from "@/components/audio/player-context";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { GlobalPlayerBar } from "@/components/audio/global-player-bar";
import { PwaRegister } from "@/components/layout/pwa-register";
import { getSiteShellData } from "@/lib/data/public";
import { getCurrentUserWithRole } from "@/lib/auth/guards";
import { getPublicEnv } from "@/lib/env";

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const sans = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSiteShellData();
  const { appUrl } = getPublicEnv();
  return {
    metadataBase: new URL(appUrl),
    title: {
      default: settings.seo_title,
      template: `%s | ${settings.wordmark_text}`,
    },
    description: settings.seo_description,
    manifest: "/manifest.webmanifest",
    openGraph: {
      type: "website",
      siteName: settings.wordmark_text,
      title: settings.seo_title,
      description: settings.seo_description,
      ...(settings.og_image_url ? { images: [{ url: settings.og_image_url }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: settings.seo_title,
      description: settings.seo_description,
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: settings.wordmark_text,
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0A0A0A" },
    { media: "(prefers-color-scheme: light)", color: "#F7F5EF" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [cookieStore, shellData, auth] = await Promise.all([
    cookies(),
    getSiteShellData(),
    getCurrentUserWithRole(),
  ]);

  const savedTheme = cookieStore.get("musicbyfelix-theme")?.value;
  const initialTheme: ThemeMode = savedTheme === "light" ? "light" : "dark";

  return (
    <html
      lang="en"
      className={`${serif.variable} ${sans.variable} ${mono.variable} ${initialTheme === "dark" ? "dark" : ""}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <ThemeProvider initialTheme={initialTheme}>
          <ToastProvider>
            <PlayerProvider>
              <PwaRegister />
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[90] focus:rounded-full focus:bg-[#D4AF37] focus:px-5 focus:py-2.5 focus:text-xs focus:font-semibold focus:uppercase focus:tracking-[0.14em] focus:text-[#0A0A0A]"
              >
                Skip to main content
              </a>
              <Navbar
                wordmark={shellData.settings.wordmark_text}
                logoUrl={shellData.settings.logo_url}
                userRole={auth?.role ?? null}
              />
              <main id="main-content" className="flex-1">
                {children}
              </main>
              <Footer settings={shellData.settings} socialLinks={shellData.socialLinks} />
              <GlobalPlayerBar />
            </PlayerProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
