import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import { AppQueryProvider } from "@/lib/query/provider";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin", "latin-ext"],
  variable: "--font-display",
  display: "swap",
});

const sans = Source_Sans_3({
  subsets: ["latin", "latin-ext", "cyrillic"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Booking Platform",
  description:
    "Industry-agnostic booking SaaS — platform, company, and client surfaces.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale} className={`${display.variable} ${sans.variable}`}>
      <body
        style={
          {
            ["--bp-font-display" as string]:
              "var(--font-display), Georgia, serif",
            ["--bp-font-sans" as string]:
              'var(--font-sans), "Segoe UI", sans-serif',
          } as React.CSSProperties
        }
      >
        <NextIntlClientProvider locale={locale} messages={messages}>
          <AppQueryProvider>{children}</AppQueryProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
