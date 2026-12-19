import type { Metadata, Viewport } from "next";
import { Bagel_Fat_One, Onest } from "next/font/google";
import "./globals.css";

const display = Bagel_Fat_One({
  variable: "--font-bagel",
  weight: "400",
  subsets: ["latin"],
});

const body = Onest({
  variable: "--font-onest",
  subsets: ["latin"],
});

const siteUrl = "https://form-submit-telegram-update.vercel.app";
const title = "yapform: forms that text you";
const description =
  "Someone fills in your form, you get a Telegram message. That's the whole thing.";

export const metadata: Metadata = {
  // The GitHub Pages copy serves its own share image, so it needs its own origin.
  metadataBase: new URL(process.env.PAGES_ORIGIN || siteUrl),
  title,
  description,
  // Absolute, so the GitHub Pages copy also points to the main site.
  alternates: { canonical: siteUrl },
  openGraph: {
    type: "website",
    siteName: "yapform",
    locale: "en_US",
    url: siteUrl,
    title,
    description,
  },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = {
  themeColor: "#ffc9e3",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
