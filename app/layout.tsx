import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Customer Return Portal Demo",
  description: "Demo customer return portal for testing",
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
