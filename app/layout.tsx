import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HeaderScan — grade any site's HTTP security headers",
  description:
    "Scan any website's HTTP response headers and grade them A–F against OWASP best practices, with the exact fix for every gap.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-200 antialiased">{children}</body>
    </html>
  );
}
