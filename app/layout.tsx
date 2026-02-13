import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Scope Guard - Stop losing money to scope creep",
  description: "Free scope creep tracker for freelancers. Track project changes, calculate costs, and export professional change orders.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
