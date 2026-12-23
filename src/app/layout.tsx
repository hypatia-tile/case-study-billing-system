import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Billing and Collection",
  description: "Recurring billing and simulated payment collection",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
