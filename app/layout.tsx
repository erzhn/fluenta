import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin", "cyrillic"],
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700"],
});

const TITLE = "Fluenta: английский с AI-репетитором";
const DESCRIPTION = "Уроки английского от A1 до C1, разговоры с AI-репетитором, словарь с повторениями и тренажёр произношения. Бесплатно.";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://fluenta.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: { default: TITLE, template: "%s | Fluenta" },
  description: DESCRIPTION,
  keywords: ["английский онлайн", "учить английский", "AI репетитор английского", "IELTS подготовка", "fluenta"],
  icons: { icon: "/logo-icon.svg" },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Fluenta" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/", siteName: "Fluenta", locale: "ru_RU", type: "website" },
  twitter: { card: "summary", title: TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: "#6366F1",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // Класс темы ставит ThemeProvider до первой отрисовки.
    <html lang="ru" className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider>{children}</ThemeProvider>
        {process.env.NODE_ENV === "production" && (
          <Script id="register-sw" strategy="afterInteractive">
            {`if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('[sw]', e))`}
          </Script>
        )}
      </body>
    </html>
  );
}
