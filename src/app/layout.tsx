import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lingkod — Worship Song Library",
  description: "A searchable, read-only catalog of worship songs.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
