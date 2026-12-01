import type { Metadata, Viewport } from "next";
import { Bayon, Hanken_Grotesk } from "next/font/google";
import SmoothScroll from "@/components/providers/SmoothScroll";
import "./globals.css";

const bayon = Bayon({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bayon",
  display: "swap",
});

const hanken = Hanken_Grotesk({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-hanken",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Green Day Spa | Day spa in Chennai and Puducherry",
  description:
    "Ayurvedic and international massage therapies at Green Day Spa's branches in Egmore, Mylapore, Kilpauk and Puducherry. Open 10:00 am to 9:30 pm, every day.",
  icons: { icon: "/favicon.ico" },
};

export const viewport: Viewport = {
  themeColor: "#f1efe4",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${bayon.variable} ${hanken.variable}`}>
      <body>
        <a href="#main" className="skip-link ui">
          Skip to content
        </a>
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
