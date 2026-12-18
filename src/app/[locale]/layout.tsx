import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JetBrains_Mono, Schibsted_Grotesk } from "next/font/google";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import "../globals.css";
import Analytics from "@/components/Analytics";
import MetaPixel from "@/components/MetaPixel";
import { ConsentProvider } from "@/components/cookies/ConsentContext";
import { CartProvider } from "@/lib/cart/CartContext";
import CookieBanner from "@/components/cookies/CookieBanner";
import CookiePreferencesModal from "@/components/cookies/CookiePreferencesModal";
import RefTracker from "@/components/cookies/RefTracker";
import PageViewTracker from "@/components/PageViewTracker";
import { routing } from "@/i18n/routing";
import { SITE_URL } from "@/i18n/metadata";

// One family for headings and body text; latin-ext covers pl/cs/sk.
const schibsted = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "700", "800", "900"],
});

// Only for the small labels in capitals ("01 / BUILD AT HOME", "FREE PDF").
const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin", "latin-ext"],
  weight: ["500", "700"],
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const description = t("siteDescription");
  const ogImage = "/images/workshop/hero-panelsaw-centered.jpg";

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: "TallWoodMaker",
      template: "%s · TallWoodMaker",
    },
    description,
    openGraph: {
      type: "website",
      siteName: "TallWoodMaker",
      title: "TallWoodMaker",
      description,
      locale,
      images: [{ url: ogImage }],
    },
    twitter: {
      card: "summary_large_image",
      title: "TallWoodMaker",
      description,
      images: [ogImage],
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  // What the browser gets is readable in every page's source, so texts
  // only the server renders stay out of it: all emails (email.*) and the
  // pre-sale offer (ai.presale.*). A Client Component can't use those keys.
  const { email: _email, ...messages } = await getMessages();
  void _email;
  if (messages.ai) {
    const { presale: _presale, ...ai } = messages.ai;
    void _presale;
    messages.ai = ai;
  }

  return (
    <html lang={locale} className={`${schibsted.variable} ${jetbrains.variable}`}>
      <body className="flex min-h-screen flex-col bg-cream font-sans text-ink antialiased">
        <NextIntlClientProvider messages={messages}>
          <ConsentProvider>
            <CartProvider>
              <Analytics />
              <MetaPixel />
              <RefTracker />
              <PageViewTracker />
              {children}
              <CookieBanner />
              <CookiePreferencesModal />
            </CartProvider>
          </ConsentProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
