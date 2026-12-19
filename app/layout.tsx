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

export const metadata: Metadata = {
  title: "yapform: forms that text you",
  description:
    "Someone fills in your form, you get a Telegram message. That's the whole thing.",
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
