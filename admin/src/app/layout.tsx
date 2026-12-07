import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Arudra Mobiles Admin",
  description: "Manage Arudra Mobiles promotions and catalog.",
  icons: {
    icon: "/promotions/favicon.ico",
    shortcut: "/promotions/favicon.ico",
    apple: "/promotions/logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
