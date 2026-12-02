import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ControlMap",
  description: "Cybersecurity Compliance Platform",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
