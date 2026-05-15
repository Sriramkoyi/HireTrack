import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Interview Scheduling Platform",
  description: "Structured interview scheduling and feedback workflow"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
