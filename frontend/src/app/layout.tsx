import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Hackathon Starter | Premium Tech Stack",
  description: "A high-performance, premium starter kit for hackathons using Next.js, Express, Prisma, and Supabase.",
};

import GlobalProvider from "@/providers/global-provider";
import { Navbar } from "@/components/Navbar";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <GlobalProvider>
          <Navbar />
          <main className="flex-1 pt-16">
           {children}
          </main>
        </GlobalProvider>
      </body>
    </html>
  );
}
