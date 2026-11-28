import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Manrope } from "next/font/google";
import { AppProvider } from "@/components/providers/app-provider";
import { getCurrentUser } from "@/lib/auth/session";
import { dirOf } from "@/i18n/config";
import { I18nProvider } from "@/i18n/client";
import { getI18n, getLocale } from "@/i18n/server";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arabic",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: { default: t("meta.title"), template: "%s · Souqly" }, description: t("meta.description") };
}

export const viewport: Viewport = {
  themeColor: "#0b0b0d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, locale] = await Promise.all([getCurrentUser().catch(() => null), getLocale()]);
  return (
    <html lang={locale} dir={dirOf(locale)} className={`${manrope.variable} ${plexArabic.variable}`}>
      <body className="min-h-dvh font-sans">
        <I18nProvider locale={locale}>
          <AppProvider user={user}>{children}</AppProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
