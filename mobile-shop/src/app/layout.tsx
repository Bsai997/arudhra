import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import "./brand.css";
import "./product-card.css";
import { StorefrontFooter } from "@/components/storefront-footer";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Arudra Mobiles",
  description: "Discover and shop the latest mobile phones.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <div className="customer-page-content">{children}</div>
        <StorefrontFooter />
      </body>
    </html>
  );
}
